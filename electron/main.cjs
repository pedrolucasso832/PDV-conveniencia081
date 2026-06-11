const { app, BrowserWindow, ipcMain } = require("electron");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

let mainWindow;
let database;
let databasePath;
let deviceId;

function nowIso() {
  return new Date().toISOString();
}

function openDatabase() {
  if (database) {
    return database;
  }

  const userDataPath = app.getPath("userData");
  fs.mkdirSync(userDataPath, { recursive: true });
  databasePath = path.join(userDataPath, "fdv-081.sqlite");
  database = new DatabaseSync(databasePath);
  database.exec("PRAGMA journal_mode = WAL");
  database.exec("PRAGMA foreign_keys = ON");
  database.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      device_id TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_queue (
      id TEXT PRIMARY KEY,
      entity TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      operation TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sync_queue_status ON sync_queue(status, created_at);
  `);

  deviceId = readMeta("device_id");
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    writeMeta("device_id", deviceId);
  }

  return database;
}

function readMeta(key) {
  const row = database.prepare("SELECT value FROM meta WHERE key = ?").get(key);
  return row?.value ?? "";
}

function writeMeta(key, value) {
  database.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)").run(key, value);
}

function withSqliteMeta(state) {
  return {
    ...state,
    meta: {
      ...(state.meta ?? {}),
      schemaVersion: 1,
      deviceId,
      persistenceMode: "sqlite",
      lastSavedAt: state.meta?.lastSavedAt ?? nowIso(),
    },
    syncQueue: state.syncQueue ?? [],
  };
}

function insertSyncQueueEntries(state) {
  const entries = Array.isArray(state.syncQueue) ? state.syncQueue.slice(0, 500) : [];
  const statement = database.prepare(`
    INSERT OR IGNORE INTO sync_queue (
      id,
      entity,
      entity_id,
      operation,
      payload,
      created_at,
      status
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const entry of entries) {
    statement.run(
      entry.id,
      entry.entity,
      entry.entityId ?? "app_state",
      entry.operation ?? "snapshot",
      entry.payload ?? "{}",
      entry.createdAt ?? nowIso(),
      entry.status ?? "pending",
    );
  }
}

function saveState(state) {
  openDatabase();
  const prepared = withSqliteMeta(state);
  const updatedAt = prepared.meta.lastSavedAt ?? nowIso();

  database.exec("BEGIN IMMEDIATE");
  try {
    database
      .prepare(
        `
          INSERT OR REPLACE INTO app_state (
            id,
            payload,
            updated_at,
            device_id,
            schema_version
          ) VALUES (1, ?, ?, ?, ?)
        `,
      )
      .run(JSON.stringify(prepared), updatedAt, deviceId, prepared.meta.schemaVersion);

    insertSyncQueueEntries(prepared);
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }

  return prepared;
}

function loadState(seedState) {
  openDatabase();
  const row = database.prepare("SELECT payload FROM app_state WHERE id = 1").get();

  if (!row?.payload) {
    return saveState({
      ...seedState,
      meta: {
        ...(seedState.meta ?? {}),
        deviceId,
        persistenceMode: "sqlite",
        lastSavedAt: nowIso(),
      },
      syncQueue: seedState.syncQueue ?? [],
    });
  }

  try {
    return withSqliteMeta(JSON.parse(row.payload));
  } catch {
    return saveState(seedState);
  }
}

function resetState(seedState) {
  openDatabase();
  database.exec("BEGIN IMMEDIATE");
  try {
    database.prepare("DELETE FROM sync_queue").run();
    database.prepare("DELETE FROM app_state WHERE id = 1").run();
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }

  return saveState({
    ...seedState,
    meta: {
      ...(seedState.meta ?? {}),
      deviceId,
      persistenceMode: "sqlite",
      lastSavedAt: nowIso(),
    },
    syncQueue: [],
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1120,
    minHeight: 720,
    title: "FDV Conveniencia 081",
    backgroundColor: "#f7f4ef",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;

  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }
}

app.whenReady().then(() => {
  openDatabase();

  ipcMain.handle("fdv:get-app-paths", () => ({
    userData: app.getPath("userData"),
    documents: app.getPath("documents"),
    database: databasePath,
  }));

  ipcMain.handle("fdv:storage-load", (_event, seedState) => ({
    state: loadState(seedState),
    dbPath: databasePath,
    deviceId,
    mode: "sqlite",
  }));

  ipcMain.handle("fdv:storage-save", (_event, state) => saveState(state));

  ipcMain.handle("fdv:storage-reset", (_event, seedState) => ({
    state: resetState(seedState),
    dbPath: databasePath,
    deviceId,
    mode: "sqlite",
  }));

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  database?.close();
  database = undefined;
});
