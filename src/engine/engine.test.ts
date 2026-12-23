import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { test } from "vitest";
import {
  checkOptions,
  defaultOptions,
  draw,
  formatQuery,
  loadKernel,
  modelIds,
  palettes,
  parseQuery,
  pngFileName,
  type RenderOptions,
} from "./index.ts";

const kernel = loadKernel(
  readFileSync(new URL("./kernel.wasm", import.meta.url)),
);

function render(
  changes: Partial<RenderOptions>,
  width: number,
  height: number,
) {
  const canvas = createCanvas(width, height);
  draw(canvas, { ...defaultOptions, ...changes }, { kernel });
  return canvas.getContext("2d").getImageData(0, 0, width, height).data;
}

test("accepts only supported options", () => {
  assert.deepEqual(checkOptions(defaultOptions), defaultOptions);
  for (const changes of [
    { seed: 1.5 },
    { seed: 1000000 },
    { seed: NaN },
    { width: -1 },
    { id: "constructor" },
    { id: "x" },
    { palette: "bad" },
    { width: 7680, height: 7680 },
    { width: 4000, height: 320 },
    { hue: -1 },
    { hue: 360 },
    { hue: 1.5 },
    { hue: NaN },
    { hueRange: 361 },
    { saturation: 101 },
    { zoom: 49 },
    { zoom: 301 },
    { lineWeight: 24 },
    { lineWeight: 401 },
    { glow: -1 },
    { glow: 201 },
    { rotation: -181 },
    { rotation: 181 },
    { rotation: 0.5 },
    { lineWeight: 100.5 },
  ]) {
    const options = { ...defaultOptions, ...changes };
    assert.equal(checkOptions(options), undefined, JSON.stringify(changes));
  }
});

test("accepts the limits of each adjustment", () => {
  for (const [name, min, max] of [
    ["hue", 0, 359],
    ["hueRange", 0, 360],
    ["saturation", 0, 100],
    ["glow", 0, 200],
    ["zoom", 50, 300],
    ["lineWeight", 25, 400],
    ["rotation", -180, 180],
  ] as const) {
    for (const value of [min, max]) {
      const checked = checkOptions({ ...defaultOptions, [name]: value });
      assert.equal(checked?.[name], value, `${name}: ${value}`);
    }
  }
});

test("a query keeps its format, so old links open the same image", () => {
  const query = "id=julia&palette=mono&seed=0&w=1320&h=2868";
  const options: RenderOptions = {
    id: "julia",
    palette: "mono",
    seed: 0,
    width: 1320,
    height: 2868,
  };
  assert.deepEqual(parseQuery(query), options);
  assert.equal(formatQuery(options), query);
  assert.equal(pngFileName(options), "Fons-julia-mono-0-1320x2868.png");
});

test("a query and a file name have the settings in percent, except 100", () => {
  const query = "id=hopf&palette=light&seed=7&w=1920&h=1080";
  const settings = "glow=0&zoom=300&weight=25";
  const changed = parseQuery(`${query}&${settings}`);
  assert.ok(changed);
  const { glow, zoom, lineWeight } = changed;
  assert.deepEqual([glow, zoom, lineWeight], [0, 300, 25]);
  assert.equal(formatQuery(changed), `${query}&${settings}`);
  assert.equal(
    pngFileName(changed),
    "Fons-hopf-light-glow0-zoom300-weight25-7-1920x1080.png",
  );
  const normal = parseQuery(`${query}&glow=100&zoom=100&weight=100`);
  assert.deepEqual(normal, parseQuery(query));
});

test("a query and a file name have the rotation, except 0", () => {
  const query = "id=hopf&palette=light&seed=7&w=1920&h=1080";
  const turned = parseQuery(`${query}&rotation=-90`);
  assert.equal(turned?.rotation, -90);
  assert.equal(formatQuery(turned), `${query}&rotation=-90`);
  assert.equal(
    pngFileName(turned),
    "Fons-hopf-light-rotation-90-7-1920x1080.png",
  );
  for (const zero of ["0", "-0"])
    assert.deepEqual(
      parseQuery(`${query}&rotation=${zero}`),
      parseQuery(query),
    );
});

test("a query and a file name have only the color settings that are set", () => {
  const query = "id=julia&palette=dark&seed=7&w=1920&h=1080";
  const options: RenderOptions = {
    id: "julia",
    palette: "dark",
    seed: 7,
    width: 1920,
    height: 1080,
    hue: 0,
    saturation: 80,
  };
  const colorQuery = `${query}&hue=0&saturation=80`;
  assert.equal(formatQuery(options), colorQuery);
  assert.deepEqual(parseQuery(colorQuery), options);
  assert.equal(
    pngFileName(options),
    "Fons-julia-dark-hue0-saturation80-7-1920x1080.png",
  );
  assert.equal(parseQuery(`${query}&range=360`)?.hueRange, 360);
  const removed = { ...options, hue: undefined, saturation: undefined };
  assert.equal(formatQuery(removed), query);
});

test("the last value of a repeated parameter counts", () => {
  const query = "id=julia&palette=mono&seed=1&w=1320&h=2868&seed=2";
  assert.equal(parseQuery(query)?.seed, 2);
});

test.each([
  "",
  "id=julia&palette=mono&w=1320&h=2868",
  "id=julia&palette=mono&seed=&w=1320&h=2868",
  "id=julia&palette=mono&seed=x&w=1320&h=2868",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&hue=",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&hue=360",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&range=x",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&saturation=-1",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&zoom=",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&zoom=301",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&weight=x",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&glow=",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&glow=201",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&rotation=",
  "id=julia&palette=mono&seed=1&w=1320&h=2868&rotation=181",
])("rejects the query '%s'", (query) => {
  assert.equal(parseQuery(query), undefined);
});

test.each(modelIds)("%s draws an image with contrast in each palette", (id) => {
  for (const palette of palettes) {
    const pixels = render({ id, palette }, 480, 270);
    let brightest = 0;
    let darkest = 255;
    for (let i = 0; i < pixels.length; i += 4) {
      const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
      brightest = Math.max(brightest, brightness);
      darkest = Math.min(darkest, brightness);
    }
    assert.ok(brightest - darkest > 30, palette);
  }
});

test.each(modelIds)("%s has no color in mono", (id) => {
  const image = render({ id, palette: "mono" }, 400, 700);
  for (let i = 0; i < image.length; i += 4) {
    const isGray = image[i] === image[i + 1] && image[i] === image[i + 2];
    if (!isGray) assert.fail(`pixel ${i / 4}`);
  }
});

test("a seed always gives the same image", () => {
  const phase = (seed: number) => render({ seed }, 400, 700);
  // `deepEqual` can use all the memory to describe the difference of two images.
  assert.ok(Buffer.from(phase(12)).equals(Buffer.from(phase(12))));
  assert.notDeepEqual(phase(12), phase(13));
});

test("each palette gives a different image", () => {
  const images = palettes.map((palette) => render({ palette }, 400, 700));
  for (const [i, image] of images.entries()) {
    for (const other of images.slice(i + 1)) assert.notDeepEqual(image, other);
  }
});

test("a portrait image is the landscape image, turned by 90 degrees", () => {
  const [long, short] = [480, 320];
  const landscape = render({ id: "clifford" }, long, short);
  const portrait = render({ id: "clifford" }, short, long);
  for (let row = 0; row < short; row++) {
    for (let column = 0; column < long; column++) {
      const from = 4 * (row * long + column);
      const to = 4 * (column * short + short - 1 - row);
      const isSame = [0, 1, 2].every(
        (c) => landscape[from + c] === portrait[to + c],
      );
      if (!isSame) assert.fail(`row ${row}, column ${column}`);
    }
  }
});
