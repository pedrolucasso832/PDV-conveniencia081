import { spawn } from "node:child_process";
import { createReadStream, existsSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(root, "dist");
const appPort = 4176;
const debugPort = 9224;
const chrome = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const screenshotPath = path.join(root, "fdv-dashboard-check.png");

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${appPort}`);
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

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function retry(task, attempts = 60) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      await wait(250);
    }
  }
  throw lastError;
}

function connectCdp(wsUrl, onEvent = () => {}) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    let counter = 0;
    const pending = new Map();

    socket.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          counter += 1;
          const id = counter;
          socket.send(JSON.stringify({ id, method, params }));
          return new Promise((innerResolve, innerReject) => {
            pending.set(id, { resolve: innerResolve, reject: innerReject });
          });
        },
        close() {
          socket.close();
        },
      });
    });

    socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (!message.id) {
        onEvent(message);
        return;
      }
      if (!message.id || !pending.has(message.id)) {
        return;
      }
      const handlers = pending.get(message.id);
      pending.delete(message.id);

      if (message.error) {
        handlers.reject(new Error(message.error.message));
      } else {
        handlers.resolve(message.result);
      }
    });

    socket.addEventListener("error", reject);
  });
}

await new Promise((resolve) => server.listen(appPort, "127.0.0.1", resolve));

const chromeProcess = spawn(
  chrome,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${debugPort}`,
    "--remote-allow-origins=*",
    "--window-size=1440,1000",
    `--user-data-dir=${path.join(root, ".chrome-profile-verify")}`,
    `http://127.0.0.1:${appPort}`,
  ],
  { stdio: "ignore" },
);

try {
  const appUrl = `http://127.0.0.1:${appPort}`;
  const tab = await retry(async () => {
    const response = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
    if (!response.ok) {
      throw new Error("Chrome DevTools indisponivel");
    }
    const list = await response.json();
    const page = list.find((item) => item.url?.startsWith(appUrl));
    if (!page?.webSocketDebuggerUrl) {
      throw new Error("Aba inicial indisponivel");
    }
    return page;
  });

  const cdp = await connectCdp(tab.webSocketDebuggerUrl);
  const runtimeMessages = [];
  cdp.close();

  const inspectedCdp = await connectCdp(tab.webSocketDebuggerUrl, (message) => {
    if (message.method === "Runtime.exceptionThrown") {
      const details = message.params.exceptionDetails;
      runtimeMessages.push(
        details?.exception?.description ??
          details?.exception?.value ??
          details?.text ??
          "Runtime exception",
      );
    }

    if (message.method === "Runtime.consoleAPICalled") {
      runtimeMessages.push(
        message.params.args?.map((arg) => arg.value ?? arg.description ?? "").join(" ") ?? "Console message",
      );
    }
  });
  await inspectedCdp.send("Page.enable");
  await inspectedCdp.send("Runtime.enable");
  await inspectedCdp.send("Runtime.evaluate", {
    expression: "localStorage.clear()",
  });
  await inspectedCdp.send("Page.reload", { ignoreCache: true });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression: "Boolean(document.querySelector('.login-panel'))",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error(`Login ainda nao renderizado. ${runtimeMessages.join(" | ")}`);
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression: "document.querySelector('.login-form').requestSubmit()",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression: "document.body.innerText.includes('Dashboard') && document.body.innerText.includes('Vendas hoje')",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error("Dashboard ainda nao renderizado");
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression: "Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'Caixa')?.click()",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression: "document.body.innerText.includes('Abertura') && document.body.innerText.includes('Abrir caixa')",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error("Caixa ainda nao renderizado");
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression:
      "Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Abrir caixa') && !button.disabled)?.click()",
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression: "Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'PDV')?.click()",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression:
        "document.body.innerText.includes('Venda no caixa') && document.body.innerText.includes('F10') && document.body.innerText.includes('Finalizar venda')",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error("PDV ainda nao renderizado");
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression: "document.querySelector('.pick-item')?.click()",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression: "Boolean(document.querySelector('.qty-input')) && document.body.innerText.includes('Carrinho')",
      returnByValue: true,
    });
    if (!result.result.value) {
      const body = await inspectedCdp.send("Runtime.evaluate", {
        expression: "document.body.innerText.slice(0, 1000)",
        returnByValue: true,
      });
      throw new Error(`Item nao entrou no carrinho. Tela: ${body.result.value}`);
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression: "Array.from(document.querySelectorAll('button')).find((button) => button.textContent.includes('Finalizar venda'))?.click()",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression:
        "document.body.innerText.includes('Escolha o pagamento') && document.body.innerText.includes('Enter') && document.body.innerText.includes('F4')",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error("Modal de pagamento ainda nao renderizado");
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression: "Array.from(document.querySelectorAll('button')).find((button) => button.title === 'Fechar')?.click()",
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression: "Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'Financeiro')?.click()",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression:
        "document.body.innerText.includes('Nova conta') && document.body.innerText.includes('Parcelas') && document.body.innerText.includes('Lancar direto como paga')",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error("Financeiro ainda nao renderizado");
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression: "Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'Vendas')?.click()",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression:
        "document.body.innerText.includes('Filtrar vendas') && document.body.innerText.includes('Produtos vendidos por dia') && Boolean(document.querySelector('[data-bind=\"salesFilters.date\"]'))",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error("Filtros de vendas ainda nao renderizados");
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression: "Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'Sair')?.click()",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression: "Boolean(document.querySelector('.login-form'))",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error("Login nao voltou apos sair do admin");
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression:
      "document.querySelector('[name=\"username\"]').value = 'caixa'; document.querySelector('[name=\"username\"]').dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[name=\"password\"]').value = 'caixa081'; document.querySelector('[name=\"password\"]').dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.login-form').requestSubmit();",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression: "document.body.innerText.includes('Venda no caixa') && document.body.innerText.includes('Operador Caixa')",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error("Login do caixa nao renderizou o PDV");
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression: "Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'Sair')?.click()",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression: "Boolean(document.querySelector('.login-form'))",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error("Login nao voltou apos sair do caixa");
    }
  });

  await inspectedCdp.send("Runtime.evaluate", {
    expression:
      "document.querySelector('[name=\"username\"]').value = 'admin'; document.querySelector('[name=\"username\"]').dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[name=\"password\"]').value = 'admin081'; document.querySelector('[name=\"password\"]').dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.login-form').requestSubmit();",
  });

  await retry(async () => {
    const result = await inspectedCdp.send("Runtime.evaluate", {
      expression: "document.body.innerText.includes('Dashboard') && document.body.innerText.includes('Administrador')",
      returnByValue: true,
    });
    if (!result.result.value) {
      throw new Error("Admin nao conseguiu entrar apos sair do caixa");
    }
  });

  const overflow = await inspectedCdp.send("Runtime.evaluate", {
    expression:
      "({ innerWidth: window.innerWidth, docWidth: document.documentElement.scrollWidth, bodyWidth: document.body.scrollWidth, overflowX: getComputedStyle(document.body).overflowX })",
    returnByValue: true,
  });
  const overflowValue = overflow.result.value;
  if (overflowValue.overflowX !== "hidden" && overflowValue.docWidth > overflowValue.innerWidth + 1) {
    throw new Error(`Overflow horizontal detectado: ${JSON.stringify(overflowValue)}`);
  }

  const screenshot = await inspectedCdp.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(screenshotPath, Buffer.from(screenshot.data, "base64"));
  console.log(`Verificacao OK: ${screenshotPath}`);
  await inspectedCdp.send("Browser.close");
  inspectedCdp.close();
} finally {
  chromeProcess.kill();
  server.close();
}
