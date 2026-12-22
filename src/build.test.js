import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
import { test } from "vitest";
import { html } from "./build.js";

test.each([true, false])("page with server=%s is self-contained", (server) => {
  const page = html(server);
  const script = page.match(/<script type="module">([\s\S]*)<\/script>/)?.[1];
  assert.ok(script);
  // Script accepts no import or export, so leftovers and name clashes throw.
  assert.doesNotThrow(() => new Script(script));
  assert.ok(script.includes(`const server = ${server};`));
  assert.doesNotMatch(page, /\/\*(APP|SERVER|WORKER|KERNEL)\*\//);
  const worker = script.match(/^const workerSource =\s*(".*");$/m)?.[1];
  assert.ok(worker);
  assert.doesNotThrow(() => new Script(JSON.parse(worker)));
});

test("the build needs no packages, and the page has no external address", () => {
  const folder = mkdtempSync(join(tmpdir(), "fons-"));
  try {
    // The publish job has no npm ci, so the copy has no node_modules.
    cpSync(fileURLToPath(new URL(".", import.meta.url)), join(folder, "src"), {
      recursive: true,
    });
    cpSync("package.json", join(folder, "package.json"));
    execFileSync(process.execPath, ["src/build.js"], { cwd: folder });
    const page = readFileSync(join(folder, "dist/index.html"), "utf8");
    assert.equal(page, html());
    assert.doesNotMatch(page, /https?:\/\//);
  } finally {
    rmSync(folder, { recursive: true });
  }
});
