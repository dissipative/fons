import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { html } from "./build.js";
import { valid } from "./engine.js";
const page = html(true);
let running = false;
export const server = createServer((req, res) => {
  const fail = (/** @type {number} */ code, /** @type {string} */ text) => {
    res.writeHead(code, { "Content-Type": "text/plain;charset=utf-8" });
    res.end(text);
  };
  if (req.method !== "GET") return fail(405, "GET only");
  let url;
  try {
    url = new URL(req.url ?? "", "http://localhost");
  } catch {
    return fail(400, "Bad URL");
  }
  if (url.pathname === "/") {
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    });
    return res.end(page);
  }
  if (url.pathname !== "/render") return fail(404, "Not found");
  const args = Object.fromEntries(url.searchParams);
  const { id, palette } = args;
  const o = {
    id,
    palette,
    w: Number(args.w),
    h: Number(args.h),
    seed: Number(args.seed),
  };
  if (!valid(o) || !args.seed) return fail(400, "Invalid parameters");
  if (running)
    return fail(429, "The server is busy. Try again in a few seconds.");
  running = true;
  const child = spawn(
    process.execPath,
    [fileURLToPath(new URL("./worker.js", import.meta.url)), JSON.stringify(o)],
    { stdio: ["ignore", "pipe", "inherit"], timeout: 90000 },
  );
  res.on("close", () => {
    if (!res.writableEnded) child.kill();
  });
  /** @type {Buffer[]} */
  const chunks = [];
  child.stdout.on("data", (b) => chunks.push(b));
  child.once("error", (err) => console.error(err));
  child.once("close", (code) => {
    running = false;
    if (res.destroyed) return;
    if (code !== 0 || !chunks.length) return fail(500, "Render failed");
    res.writeHead(200, {
      "Content-Type": "image/png",
      "Content-Disposition":
        'attachment; filename="Fons-' +
        id +
        "-" +
        palette +
        "-" +
        o.seed +
        "-" +
        o.w +
        "x" +
        o.h +
        '.png"',
    });
    for (const chunk of chunks) res.write(chunk);
    res.end();
  });
});
if (process.argv[1] === fileURLToPath(import.meta.url))
  server.listen(
    Number(process.env.PORT || 8787),
    process.env.HOST || "127.0.0.1",
    () => console.log("Fons Studio", server.address()),
  );
