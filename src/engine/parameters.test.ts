import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import {
  checkOptions,
  computeJob,
  defaultOptions,
  formatQuery,
  loadKernel,
  modelIds,
  models,
  normalValue,
  parseQuery,
  pngFileName,
  splitIntoJobs,
  type RenderOptions,
} from "./index.ts";

const kernel = loadKernel(
  readFileSync(new URL("./kernel.wasm", import.meta.url)),
);
const SEEDS = [42, 7, 123456];

test("each model has one or two parameters with good limits and names", () => {
  const otherNames = new URLSearchParams(
    formatQuery({
      ...defaultOptions,
      hue: 1,
      hueRange: 1,
      saturation: 1,
      zoom: 50,
      lineWeight: 50,
      glow: 50,
    }),
  );
  assert.equal(otherNames.size, 11);
  for (const id of modelIds) {
    const { parameters } = models[id];
    assert.ok(parameters.length === 1 || parameters.length === 2, id);
    const names = new Set(parameters.map(({ name }) => name));
    assert.equal(names.size, parameters.length, id);
    for (const parameter of parameters) {
      const { name, min, max, step } = parameter;
      assert.ok(!otherNames.has(name), `${id}, ${name}`);
      for (const value of [
        max,
        ...SEEDS.map((seed) => normalValue(parameter, seed)),
      ]) {
        const isGood = value >= min && value <= max;
        assert.ok(isGood && (value - min) % step === 0, `${id}, ${name}`);
      }
    }
  }
});

test.each([
  { id: "bathymetry", parameters: { contours: 4, folds: 0 } },
  { id: "bathymetry", parameters: { contours: 50, folds: 400 } },
  { id: "clifford", parameters: { shape: 12 } },
  { id: "gray", parameters: { feed: 260, growth: 10 } },
  { id: "gray", parameters: { feed: 470, growth: 10 } },
  { id: "gray", parameters: { growth: 130 } },
] as Pick<RenderOptions, "id" | "parameters">[])(
  "the kernel and TypeScript give the same levels: $id, $parameters",
  (settings) => {
    const size = { width: 481, height: 271 };
    const options = { ...defaultOptions, ...size, ...settings };
    const [job] = splitIntoJobs(options, 1);
    const levels = computeJob(options, job);
    const kernelLevels = computeJob(options, job, kernel);
    assert.ok(new Set(levels).size > 20, "The levels are different");
    // `deepEqual` can use all the memory to describe a difference.
    const isSame = Buffer.from(kernelLevels.buffer).equals(
      Buffer.from(levels.buffer),
    );
    assert.ok(isSame);
  },
);

const TREFOIL = "id=trefoil&palette=dark&seed=7&w=1920&h=1080";

test("a query and a file name have the parameters that are not normal", () => {
  const options = parseQuery(`${TREFOIL}&zoom=150&tube=60&loops=5`);
  assert.ok(options);
  assert.deepEqual(options.parameters, { loops: 5, tube: 60 });
  assert.equal(formatQuery(options), `${TREFOIL}&loops=5&tube=60&zoom=150`);
  assert.equal(
    pngFileName(options),
    "Fons-trefoil-dark-loops5-tube60-zoom150-7-1920x1080.png",
  );
  const normal = parseQuery(`${TREFOIL}&loops=3&tube=100`);
  assert.deepEqual(normal, parseQuery(TREFOIL));
});

test("a query keeps a value that is normal only for this seed", () => {
  const query = "id=resonance&palette=dark&seed=42&w=1920&h=1080";
  const [rays] = models.resonance.parameters;
  assert.equal(normalValue(rays, 42), 12);
  const options = parseQuery(`${query}&rays=12`);
  assert.deepEqual(options?.parameters, { rays: 12 });
});

test("the parameters of another model have no effect", () => {
  assert.deepEqual(parseQuery(`${TREFOIL}&lobes=5`), parseQuery(TREFOIL));
  const options = { ...defaultOptions, parameters: { lobes: 5, lines: 40 } };
  assert.deepEqual(checkOptions(options)?.parameters, { lines: 40 });
});

test.each(["loops=1", "loops=8", "loops=2.5", "loops=", "loops=x", "tube=61"])(
  "rejects the parameter '%s'",
  (parameter) => {
    assert.equal(parseQuery(`${TREFOIL}&${parameter}`), undefined);
  },
);
