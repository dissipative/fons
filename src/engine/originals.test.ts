import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { createCanvas, loadImage, type Canvas } from "@napi-rs/canvas";
import { test } from "vitest";
import { defaultOptions, draw, loadKernel, type ModelId } from "./index.ts";

const kernel = loadKernel(
  readFileSync(new URL("./kernel.wasm", import.meta.url)),
);
const originalIds: ModelId[] = [
  "phase",
  "trefoil",
  "bathymetry",
  "clifford",
  "julia",
  "bipolar",
  "vogel",
  "gray",
];

const WIDTH = 320;
const HEIGHT = 180;
/** In levels of 255. The film grain and the small size give a difference of 1 to 2. */
const MAX_DIFFERENCE = 3;

function pixelsOf(canvas: Canvas) {
  return canvas.getContext("2d").getImageData(0, 0, WIDTH, HEIGHT).data;
}

/** Renders at 1280 x 720 and makes the image smaller, so thin lines count. */
function renderSmall(id: ModelId, seed: number) {
  let canvas = createCanvas(4 * WIDTH, 4 * HEIGHT);
  draw(canvas, { ...defaultOptions, id, seed }, { kernel });
  for (const factor of [2, 1]) {
    const half = createCanvas(factor * WIDTH, factor * HEIGHT);
    half.getContext("2d").drawImage(canvas, 0, 0, half.width, half.height);
    canvas = half;
  }
  return pixelsOf(canvas);
}

async function readOriginal(id: ModelId) {
  const file = new URL(`./originals/${id}.png`, import.meta.url);
  const canvas = createCanvas(WIDTH, HEIGHT);
  const image = await loadImage(fileURLToPath(file));
  canvas.getContext("2d").drawImage(image, 0, 0);
  return pixelsOf(canvas);
}

/** The root mean square difference of two images. */
function difference(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  const sum = a.reduce((total, value, i) => total + (value - b[i]) ** 2, 0);
  return Math.sqrt(sum / a.length);
}

test.each(originalIds)(
  "%s: the default options give the original image, and other seeds do not",
  async (id) => {
    const original = await readOriginal(id);
    const byDefault = difference(
      renderSmall(id, defaultOptions.seed),
      original,
    );
    assert.ok(byDefault < MAX_DIFFERENCE, `difference ${byDefault}`);
    const byOtherSeed = difference(renderSmall(id, 7), original);
    assert.ok(byOtherSeed > MAX_DIFFERENCE, `difference ${byOtherSeed}`);
  },
);
