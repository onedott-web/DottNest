import { mkdir, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const debugUrl = process.env.DOTTNEST_CDP_URL || "http://127.0.0.1:9223";
const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const samplePath = process.env.DOTTNEST_SMOKE_SVG ||
  fileURLToPath(new URL("../src/features/import/fixtures/viewbox-compound.svg", import.meta.url));
const downloadDirectory = process.env.DOTTNEST_DOWNLOAD_DIR || join(projectRoot, ".next", "phase2-browser-smoke", "downloads");
await mkdir(downloadDirectory, { recursive: true });

const targets = await fetch(`${debugUrl}/json`).then((response) => response.json());
const page = targets.find((target) => target.type === "page" && target.url.includes("/workspace"));
if (!page?.webSocketDebuggerUrl) throw new Error("Open /workspace in the Chrome DevTools session first.");

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let nextId = 0;
const pending = new Map();
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (!message.id || !pending.has(message.id)) return;
  const { resolve, reject } = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) reject(new Error(message.error.message));
  else resolve(message.result);
});

function command(method, params = {}) {
  const id = ++nextId;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function evaluate(expression) {
  const result = await command("Runtime.evaluate", { expression, awaitPromise: true,
    returnByValue: true, userGesture: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
try {
  await command("Page.enable");
  await command("Runtime.enable");
  await command("DOM.enable");
  const viewportWidth = Number(process.env.DOTTNEST_VIEWPORT_WIDTH || 1440);
  const viewportHeight = Number(process.env.DOTTNEST_VIEWPORT_HEIGHT || 950);
  await command("Emulation.setDeviceMetricsOverride", { width: viewportWidth, height: viewportHeight,
    deviceScaleFactor: 1, mobile: viewportWidth <= 760 });
  let initialBody = "";
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await wait(200);
    initialBody = await evaluate("document.body.innerText");
    if (initialBody.includes("Your parts will appear here")) break;
  }
  if (!initialBody.includes("Your parts will appear here")) {
    throw new Error("Could not reset the smoke test workspace to a clean project.");
  }
  let input;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const document = await command("DOM.getDocument");
    input = await command("DOM.querySelector", { nodeId: document.root.nodeId,
      selector: 'input[type="file"]' });
    if (input.nodeId) break;
    await wait(200);
  }
  if (!input.nodeId) throw new Error("File picker input was not rendered.");
  if (process.env.DOTTNEST_DEBUG_LAYOUT) {
    console.log(await evaluate(`JSON.stringify({innerWidth,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,workspace:document.querySelector('.phase2-workspace').getBoundingClientRect().width,inspector:document.querySelector('.phase2-inspector').getBoundingClientRect().width,field:document.querySelector('.phase2-field').getBoundingClientRect().width,input:document.querySelector('.phase2-input-wrap').getBoundingClientRect().toJSON()})`));
  }
  await command("DOM.setFileInputFiles", { nodeId: input.nodeId, files: [samplePath] });

  let body = "";
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await wait(200);
    body = await evaluate("document.body.innerText");
    if (body.includes("Panel A") && body.includes("Panel B")) break;
  }
  if (!body.includes("Panel A") || !body.includes("Panel B")) {
    const status = await evaluate("document.querySelector('.phase2-status-message')?.textContent");
    throw new Error(`SVG import did not produce both expected parts. Status: ${status}. Page text: ${body.slice(-500)}`);
  }

  await evaluate(`[...document.querySelectorAll('button')].find((button) => button.textContent.includes('Start nesting')).click()`);
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await wait(200);
    body = await evaluate("document.body.innerText");
    if (body.includes("2 placed") || body.includes("Validation failed")) break;
  }
  const validationLabel = await evaluate("document.querySelector('.phase2-validation')?.textContent");
  if (!body.includes("2 placed") || !validationLabel?.includes("Validated polygon layout")) {
    throw new Error(`Two-piece nest did not validate (label: ${validationLabel}). Page text: ${body.slice(-700)}`);
  }
  await evaluate("for (let count = 0; count < 4; count += 1) document.querySelector('[aria-label=\"Zoom in\"]').click()");
  if (!(await evaluate("document.body.innerText.includes('1600%')"))) throw new Error("Canvas zoom controls did not update the preview scale.");
  const overflow = await evaluate("({width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth})");
  if (overflow.scroll > overflow.width) throw new Error(`Page overflows horizontally (${overflow.scroll}px content, ${overflow.width}px viewport).`);
  await command("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloadDirectory });
  await evaluate("[...document.querySelectorAll('button')].find((button) => button.textContent.includes('Export SVG')).click()");
  let downloads = [];
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await wait(200);
    downloads = await readdir(downloadDirectory);
    if (downloads.includes("dott-nest-layout.svg")) break;
  }
  if (!downloads.includes("dott-nest-layout.svg")) throw new Error("Validated SVG export did not download.");
  const exported = await readFile(`${downloadDirectory}/dott-nest-layout.svg`, "utf8");
  if (!exported.includes('width="1220mm"') || (exported.match(/<path\b/g) || []).length !== 2 ||
      (exported.match(/\bM(?=[-+\d.])/g) || []).length !== 3) {
    throw new Error("Exported SVG dimensions, path count, or preserved hole contour do not match the validated layout.");
  }

  console.log("PASS: multi-contour SVG import, individual parts, polygon nesting, validation, and SVG export.");
} finally {
  socket.close();
}
