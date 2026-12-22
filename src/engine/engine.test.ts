import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { test } from "vitest";
import {
  checkOptions,
  defaultOptions,
  draw,
  formatQuery,
  modelIds,
  palettes,
  parseQuery,
  pngFileName,
  type RenderOptions,
} from "./index.ts";

function render(
  changes: Partial<RenderOptions>,
  width: number,
  height: number,
) {
  const canvas = createCanvas(width, height);
  draw(canvas, { ...defaultOptions, ...changes });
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
  ]) {
    const options = { ...defaultOptions, ...changes };
    assert.equal(checkOptions(options), undefined, JSON.stringify(changes));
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

test("the last value of a repeated parameter counts", () => {
  const query = "id=julia&palette=mono&seed=1&w=1320&h=2868&seed=2";
  assert.equal(parseQuery(query)?.seed, 2);
});

test.each([
  "",
  "id=julia&palette=mono&w=1320&h=2868",
  "id=julia&palette=mono&seed=&w=1320&h=2868",
  "id=julia&palette=mono&seed=x&w=1320&h=2868",
])("rejects the query '%s'", (query) => {
  assert.equal(parseQuery(query), undefined);
});

test.each(modelIds)("%s draws an image with contrast", (id) => {
  const pixels = render({ id }, 480, 270);
  let brightest = 0;
  let darkest = 255;
  for (let i = 0; i < pixels.length; i += 4) {
    const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
    brightest = Math.max(brightest, brightness);
    darkest = Math.min(darkest, brightness);
  }
  assert.ok(brightest - darkest > 30);
});

test("mono has no color, and a seed always gives the same image", () => {
  const mono = (seed: number) => render({ seed, palette: "mono" }, 400, 700);
  const image = mono(12);
  for (let i = 0; i < image.length; i += 4) {
    const isGray = image[i] === image[i + 1] && image[i] === image[i + 2];
    if (!isGray) assert.fail(`pixel ${i / 4}`);
  }
  assert.deepEqual(image, mono(12));
  assert.notDeepEqual(image, mono(13));
  for (const palette of palettes.filter((name) => name !== "mono")) {
    assert.notDeepEqual(image, render({ seed: 12, palette }, 400, 700));
  }
});
