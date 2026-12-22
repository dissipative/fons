import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (/** @type {string} */ file) =>
  readFileSync(new URL(file, import.meta.url), "utf8");

const withoutImports = (/** @type {string} */ text) =>
  text.replace(/^import .*\n/gm, "");

/**
 * @param {string} text
 * @param {string} marker
 * @param {string} value
 */
function fill(text, marker, value) {
  if (!text.includes(marker)) throw new Error(`Marker not found: ${marker}`);
  return text.replace(marker, () => value);
}

/**
 * Puts the engine and the UI into one HTML page with no external files.
 * @param {boolean} server Render the final PNG on the server.
 */
export function html(server = false) {
  const engine = read("engine.js").replace(/^export /gm, "");
  const worker = engine + "\n" + withoutImports(read("browser-worker.js"));
  const kernel = readFileSync(new URL("kernel.wasm", import.meta.url));
  let app = withoutImports(read("app.js"));
  app = fill(app, "/*SERVER*/ false", String(server));
  app = fill(app, '/*WORKER*/ ""', JSON.stringify(worker));
  app = fill(app, '/*KERNEL*/ ""', JSON.stringify(kernel.toString("base64")));
  return fill(read("page.html"), "/*APP*/", engine + "\n" + app);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync("dist", { recursive: true });
  writeFileSync("dist/index.html", html());
  console.log("Created dist/index.html");
}
