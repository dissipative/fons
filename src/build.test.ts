import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Script } from "node:vm";
import { build } from "vite";
import { afterAll, beforeAll, test } from "vitest";
import { readPage } from "./server/page.ts";

let folder: string;
let page: string;

beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), "fons-"));
  await build({ logLevel: "error", build: { outDir: folder } });
  page = readFileSync(join(folder, "index.html"), "utf8");
});

afterAll(() => rmSync(folder, { recursive: true }));

test("the build gives one file that loads no other file", () => {
  assert.deepEqual(readdirSync(folder), ["index.html"]);
  assert.doesNotMatch(page, /<script[^>]*\ssrc=|<link\b/);
  // Names of XML formats look like addresses, but the browser does not open them.
  const addresses = page.match(/https?:\/\/[^\s"'`]*/g) ?? [];
  const external = addresses.filter(
    (address) => !address.startsWith("http://www.w3.org/"),
  );
  assert.deepEqual(external, []);
});

test("the script of the page has no import and contains the kernel", () => {
  const script = page.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  // Script accepts no import or export, so leftovers throw.
  assert.doesNotThrow(() => new Script(script));
  assert.match(script, /data:application\/wasm;base64,/);
});

test("the page contains the license of Preact", () => {
  assert.match(page, /Copyright \(c\) 2015-present Jason Miller/);
});

test("the server changes the page to server mode", () => {
  const mark = /<meta name="renderer" content="(\w+)"/;
  assert.equal(page.match(mark)?.[1], "browser");
  const served = readPage(pathToFileURL(join(folder, "index.html")));
  assert.equal(served.match(mark)?.[1], "server");
});
