import { spawn } from "node:child_process";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(root, "dist");
const port = 4175;
const output = path.resolve(root, process.argv[2] ?? "fdv-check.png");
const chrome = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${port}`);
  const requested = path.normalize(path.join(dist, decodeURIComponent(url.pathname)));
  const target = requested.startsWith(dist) && existsSync(requested) && statSync(requested).isFile()
    ? requested
    : path.join(dist, "index.html");
  const ext = path.extname(target);

  response.writeHead(200, {
    "Content-Type": mimeTypes[ext] ?? "application/octet-stream",
    "Cache-Control": "no-store",
  });
  createReadStream(target).pipe(response);
});

function runChrome() {
  return new Promise((resolve, reject) => {
    const chromeProcess = spawn(
      chrome,
      [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--run-all-compositor-stages-before-draw",
        "--window-size=1440,1000",
        `--user-data-dir=${path.join(root, ".chrome-profile")}`,
        "--virtual-time-budget=2500",
        `--screenshot=${output}`,
        `http://127.0.0.1:${port}`,
      ],
      { stdio: "inherit" },
    );

    chromeProcess.on("error", reject);
    chromeProcess.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Chrome terminou com codigo ${code}`));
      }
    });
  });
}

await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));

try {
  await runChrome();
} finally {
  server.close();
}
