import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const electronCommand = path.join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "electron.cmd" : "electron",
);

const vite = spawn(npmCommand, ["run", "dev"], {
  cwd: root,
  stdio: "inherit",
  shell: false,
});

let electron;

async function waitForVite() {
  const url = "http://127.0.0.1:5173";

  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      await wait(250);
    }
  }

  throw new Error("Vite nao iniciou em http://127.0.0.1:5173");
}

try {
  await waitForVite();

  electron = spawn(electronCommand, ["."], {
    cwd: root,
    stdio: "inherit",
    shell: false,
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: "http://127.0.0.1:5173",
    },
  });

  electron.on("exit", (code) => {
    vite.kill();
    process.exit(code ?? 0);
  });
} catch (error) {
  vite.kill();
  console.error(error);
  process.exit(1);
}

process.on("SIGINT", () => {
  electron?.kill();
  vite.kill();
  process.exit(0);
});
