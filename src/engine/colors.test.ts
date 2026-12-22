import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { test } from "vitest";
import {
  automaticColors,
  createColors,
  defaultOptions,
  draw,
  loadKernel,
  modelIds,
  models,
  type ModelId,
  type Palette,
  type RenderOptions,
} from "./index.ts";
import type { Rgb } from "./colors.ts";

const kernel = loadKernel(
  readFileSync(new URL("./kernel.wasm", import.meta.url)),
);
/** The models with the fixed colors of an original image. */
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

function render(options: Partial<RenderOptions>) {
  const [width, height] = [320, 180];
  const canvas = createCanvas(width, height);
  draw(canvas, { ...defaultOptions, ...options }, { kernel });
  const image = canvas.getContext("2d").getImageData(0, 0, width, height);
  return Buffer.from(image.data);
}

/**
 * The mean hue of the shape, in degrees. The shape is the 5 percent of the pixels
 * with the most contrast. The dark background of some originals has its own hue.
 */
function hueOfShape(image: Buffer, palette: Palette) {
  const pixels = Array.from({ length: image.length / 4 }, (_, i) => {
    const [red, green, blue] = image.subarray(4 * i, 4 * i + 3);
    return { red, green, blue, brightness: red + green + blue };
  });
  pixels.sort((a, b) => b.brightness - a.brightness);
  if (palette === "light") pixels.reverse();
  let [x, y] = [0, 0];
  for (const { red, green, blue } of pixels.slice(0, pixels.length / 20)) {
    x += red - (green + blue) / 2;
    y += (Math.sqrt(3) / 2) * (green - blue);
  }
  return (Math.atan2(y, x) * 180) / Math.PI;
}

test.each(modelIds)("%s gets the main color of the user", (id) => {
  for (const [palette, turn] of [
    ["dark", 180],
    ["light", 90],
  ] as const) {
    const hue = (models[id].hue + turn) % 360;
    const difference = hueOfShape(render({ id, palette, hue }), palette) - hue;
    const distance = Math.abs(((difference + 900) % 360) - 180);
    assert.ok(distance < 35, `${palette}: ${distance} degrees away`);
  }
});

test.each(modelIds)("%s has no color with a saturation of 0", (id) => {
  for (const palette of ["dark", "light", "color"] as const) {
    const image = render({ id, palette, saturation: 0 });
    for (let i = 0; i < image.length; i += 4) {
      const isGray = image[i] === image[i + 1] && image[i] === image[i + 2];
      if (!isGray) assert.fail(`${palette}, pixel ${i / 4}`);
    }
  }
});

test.each(originalIds)(
  "%s keeps its original colors with the automatic values",
  (id) => {
    const { hue } = models[id];
    const original = render({ id });
    const same = render({ id, hue, ...automaticColors("dark") });
    // `deepEqual` can use all the memory to describe the difference of two images.
    assert.ok(same.equals(original), "A pixel is different");
    const wide = render({ id, hueRange: 200 });
    assert.ok(!wide.equals(original), "The range has no effect");
  },
);

test("without color settings, an original color stays the same object", () => {
  // The options of a render also have a size, which is not a color setting.
  const options = { ...defaultOptions, hue: undefined };
  const { adjust } = createColors("dark", 100, options);
  const color: Rgb = [201.54, 58.3, 300];
  assert.equal(adjust(color), color);
});

test("a seed does not move the hue of the user", () => {
  const color = (hue: number | undefined, seedTurn: number) =>
    createColors("dark", 100, { hue }, seedTurn).rgb(0.5, 0.5);
  assert.notDeepEqual(color(undefined, 20), color(undefined, 0));
  assert.deepEqual(color(100, 20), color(undefined, 0));
});

test("a wide hue range does not move a color around the color circle", () => {
  // Orange is 30 degrees from red. A factor of 10 would turn it to 300 degrees.
  const { adjust } = createColors("dark", 0, { hueRange: 360 });
  assert.deepEqual(adjust([255, 127.5, 0]).map(Math.round), [0, 255, 255]);
  const narrow = createColors("dark", 0, { hueRange: 0 });
  assert.deepEqual(narrow.adjust([255, 127.5, 0]).map(Math.round), [255, 0, 0]);
});
