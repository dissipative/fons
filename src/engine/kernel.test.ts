import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCanvas } from "@napi-rs/canvas";
import { test } from "vitest";
import {
  computeJob,
  draw,
  loadKernel,
  modelIds,
  splitIntoJobs,
  type FinishedWork,
  type ModelId,
  type RenderOptions,
} from "./index.ts";

const bytes = readFileSync(new URL("./kernel.wasm", import.meta.url));
const kernel = loadKernel(bytes);
const parallelIds: ModelId[] = ["clifford", "bathymetry", "julia"];
const sizes = [
  { width: 481, height: 271 },
  { width: 320, height: 700 },
];

function render(options: RenderOptions, work?: FinishedWork) {
  const { width, height } = options;
  const canvas = createCanvas(width, height);
  draw(canvas, options, work);
  const image = canvas.getContext("2d").getImageData(0, 0, width, height);
  return Buffer.from(image.data);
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
  const size = { width: 480, height: 270 };
  const withJobs = modelIds.filter(
    (id) => splitIntoJobs({ id, ...size }, 4).length > 0,
  );
  assert.deepEqual(withJobs, parallelIds);
  const jobs = splitIntoJobs({ id: "julia", width: 700, height: 320 }, 6);
  assert.equal(jobs.length, 6);
  assert.equal(jobs[0].from, 0);
  assert.equal(jobs[5].to, 320);
  for (let i = 1; i < 6; i++) assert.equal(jobs[i].from, jobs[i - 1].to);
});

test("a model without jobs gives a clear error", () => {
  const options: RenderOptions = {
    id: "phase",
    palette: "dark",
    seed: 1,
    width: 480,
    height: 270,
  };
  assert.throws(
    () => computeJob(options, { from: 0, to: 1 }),
    /The model phase has no jobs/,
  );
});

test.each(parallelIds)(
  "%s: the kernel and the number of jobs do not change a pixel",
  (id) => {
    for (const size of sizes) {
      for (const seed of [0, 42, 999999]) {
        const options: RenderOptions = { id, palette: "color", seed, ...size };
        const expected = render(options);
        assert.ok(expected.equals(render(options, { kernel })), "kernel");
        for (const threads of [2, 6]) {
          for (const engine of [kernel, undefined]) {
            const parts = splitIntoJobs(options, threads).map((job) =>
              computeJob(options, job, engine),
            );
            const name = `${threads} jobs, ${engine ? "kernel" : "TypeScript"}`;
            assert.ok(expected.equals(render(options, { parts })), name);
          }
        }
      }
    }
  },
);
