const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("fdvDesktop", {
  getAppPaths: () => ipcRenderer.invoke("fdv:get-app-paths"),
  loadState: (seedState) => ipcRenderer.invoke("fdv:storage-load", seedState),
  saveState: (state) => ipcRenderer.invoke("fdv:storage-save", state),
  resetState: (seedState) => ipcRenderer.invoke("fdv:storage-reset", seedState),
});
