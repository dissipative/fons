import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { RenderOptions } from "../engine/index.ts";

const RENDER_TIMEOUT_MS = 90_000;
const renderProcess = fileURLToPath(
  new URL("./render-process.ts", import.meta.url),
);

/** Renders in a separate process, so the server can answer other requests. */
export async function renderPng(
  options: RenderOptions,
  signal: AbortSignal,
): Promise<Buffer> {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [renderProcess, JSON.stringify(options)],
    {
      encoding: "buffer",
      maxBuffer: Infinity,
      timeout: RENDER_TIMEOUT_MS,
      signal,
    },
  );
  return stdout;
}
