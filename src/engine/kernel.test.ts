import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCanvas } from "@napi-rs/canvas";
import { test } from "vitest";
import {
  computeJob,
  defaultOptions,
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
const parallelIds: ModelId[] = ["clifford", "bathymetry", "julia", "gray"];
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

function assertSameLevels(options: RenderOptions) {
  const [job] = splitIntoJobs(options, 1);
  const levels = computeJob(options, job);
  assert.ok(new Set(levels).size > 100, "The levels are different");
  const kernelLevels = computeJob(options, job, kernel);
  // `deepEqual` can use all the memory to describe the difference of two images.
  assert.ok(
    Buffer.from(kernelLevels.buffer).equals(Buffer.from(levels.buffer)),
  );
}

test.each<ModelId>(["bathymetry", "clifford"])(
  "%s: the kernel and TypeScript give the same levels",
  (id) => {
    for (const size of sizes) {
      for (const seed of [0, 42, 999999]) {
        assertSameLevels({ ...defaultOptions, id, seed, ...size });
      }
    }
  },
);

test("bathymetry: the kernel and TypeScript have the same line weight", () => {
  for (const lineWeight of [25, 100, 400]) {
    for (const zoom of [50, 300]) {
      const id = "bathymetry";
      const settings = { id, lineWeight, zoom } as const;
      assertSameLevels({ ...defaultOptions, ...settings, ...sizes[0] });
    }
  }
});

test.each<ModelId>(["bathymetry", "clifford"])(
  "%s: the kernel and TypeScript turn the drawing in the same way",
  (id) => {
    for (const rotation of [30, 90, -135])
      for (const size of sizes)
        assertSameLevels({ ...defaultOptions, id, rotation, ...size });
  },
);

test("clifford: a zoom gives more orbits, and the jobs do not change a pixel", () => {
  const options: RenderOptions = {
    ...defaultOptions,
    id: "clifford",
    zoom: 170,
    ...sizes[0],
  };
  const jobs = splitIntoJobs(options, 4);
  assert.equal(jobs.at(-1)?.to, 9);
  const parts = jobs.map((job) => computeJob(options, job, kernel));
  assert.ok(render(options, { parts }).equals(render(options, { kernel })));
});

test("gray: the kernel and TypeScript give the same levels", () => {
  assertSameLevels({ ...defaultOptions, id: "gray", seed: 7, ...sizes[0] });
});

test("gray: the pattern has a left margin on a MacBook screen", () => {
  const size = { width: 768, height: 496 };
  const options: RenderOptions = { ...defaultOptions, id: "gray", ...size };
  const [job] = splitIntoJobs(options, 1);
  const levels = computeJob(options, job, kernel);
  for (let row = 0; row < size.height; row++) {
    assert.equal(levels[row * size.width + 10], 0, `row ${row}`);
  }
});

test.each(parallelIds)(
  "%s: the kernel and the number of jobs do not change a pixel",
  (id) => {
    // `gray` runs its slow reaction again in each job, so it has fewer cases.
    const isSlow = id === "gray";
    const engines = isSlow ? [kernel] : [kernel, undefined];
    const seeds = isSlow ? [7] : [0, 42, 999999];
    const threadCounts = isSlow ? [1, 3] : [1, 2, 6];
    for (const size of sizes) {
      for (const seed of seeds) {
        const options: RenderOptions = { id, palette: "color", seed, ...size };
        const expected = render(options, { kernel });
        for (const engine of engines) {
          for (const threads of threadCounts) {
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
