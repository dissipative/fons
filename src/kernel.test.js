import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCanvas } from "@napi-rs/canvas";
import { test } from "vitest";
import { compute, draw, loadKernel, models, split } from "./engine.js";

const bytes = readFileSync(new URL("./kernel.wasm", import.meta.url));
const kernel = loadKernel(bytes);
const parallel = ["bathymetry", "clifford", "julia"];
const sizes = [
  { w: 481, h: 271 },
  { w: 320, h: 700 },
];

/**
 * @param {import("./engine.js").Options} o
 * @param {Parameters<typeof draw>[2]} [work]
 */
function pixels(o, work) {
  const canvas = createCanvas(o.w, o.h);
  draw(canvas, o, work);
  return Buffer.from(canvas.getContext("2d").getImageData(0, 0, o.w, o.h).data);
}

test("kernel.wasm is the compiled form of assembly/kernel.ts", () => {
  const folder = mkdtempSync(join(tmpdir(), "fons-"));
  try {
    const file = join(folder, "kernel.wasm");
    const compiler = "node_modules/assemblyscript/bin/asc.js";
    execFileSync(process.execPath, [compiler, "--outFile", file]);
    assert.ok(bytes.equals(readFileSync(file)), "Run npm run build:kernel");
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test("without WebAssembly SIMD there is no kernel", () => {
  assert.ok(kernel);
  assert.equal(loadKernel(new Uint8Array([0, 1, 2, 3])), undefined);
});

test("only the parallel models have jobs, and the jobs cover all rows", () => {
  const withJobs = Object.keys(models).filter(
    (id) => split({ id, w: 480, h: 270 }, 4).length,
  );
  assert.deepEqual(withJobs.sort(), parallel);
  const jobs = split({ id: "julia", w: 700, h: 320 }, 6);
  assert.equal(jobs.length, 6);
  assert.equal(jobs[0].from, 0);
  assert.equal(jobs[5].to, 320);
  for (let i = 1; i < 6; i++) assert.equal(jobs[i].from, jobs[i - 1].to);
});

for (const id of parallel) {
  test(`${id}: the kernel and the number of jobs do not change a pixel`, () => {
    for (const { w, h } of sizes) {
      for (const seed of [0, 42, 999999]) {
        const o = { id, palette: "color", seed, w, h };
        const expected = pixels(o);
        assert.ok(expected.equals(pixels(o, { kernel })), "kernel");
        for (const threads of [2, 6]) {
          for (const engine of [kernel, undefined]) {
            const parts = split(o, threads).map((job) =>
              compute(o, job, engine),
            );
            const name = `${threads} jobs, ${engine ? "kernel" : "JavaScript"}`;
            assert.ok(expected.equals(pixels(o, { parts })), name);
          }
        }
      }
    }
  });
}
