import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { test } from "vitest";
import {
  defaultOptions,
  draw,
  loadKernel,
  modelIds,
  models,
  normalValue,
  type ModelId,
  type RenderOptions,
} from "./index.ts";

const kernel = loadKernel(
  readFileSync(new URL("./kernel.wasm", import.meta.url)),
);
const SEEDS = [42, 7, 123456];

function render(options: Partial<RenderOptions>) {
  const [width, height] = [320, 180];
  const canvas = createCanvas(width, height);
  draw(canvas, { ...defaultOptions, ...options }, { kernel });
  const image = canvas.getContext("2d").getImageData(0, 0, width, height);
  return Buffer.from(image.data);
}

/** The part of the pixels that are clearly brighter than the darkest pixel. */
function brightPart(image: Buffer) {
  const brightness = Array.from(
    { length: image.length / 4 },
    (_, i) => (image[4 * i] + image[4 * i + 1] + image[4 * i + 2]) / 3,
  );
  const darkest = brightness.reduce((a, b) => Math.min(a, b));
  const bright = brightness.filter((value) => value > darkest + 30);
  return bright.length / brightness.length;
}

const normalImages = new Map<string, Buffer>();

/** Draws each normal image only once. */
function renderNormal(id: ModelId, seed: number) {
  const key = `${id} ${seed}`;
  const image = normalImages.get(key) ?? render({ id, seed });
  normalImages.set(key, image);
  return image;
}

const allParameters = modelIds.flatMap((id) =>
  models[id].parameters.map((parameter) => ({
    id,
    parameter,
    title: `${id}, ${parameter.name}`,
  })),
);

test.each(allParameters)(
  "$title: the limits change the image, and it is not empty",
  ({ id, parameter }) => {
    for (const seed of SEEDS) {
      const normal = renderNormal(id, seed);
      for (const value of [parameter.min, parameter.max]) {
        // The first shape is the normal pattern.
        const isNormal = value === normalValue(parameter, seed);
        const parameters = { [parameter.name]: value };
        const image = render({ id, seed, parameters });
        const title = `seed ${seed}, value ${value}`;
        assert.equal(image.equals(normal), isNormal, title);
        assert.ok(brightPart(image) > 0.01, `${title}: ${brightPart(image)}`);
      }
    }
  },
);

test.each<ModelId>(["clifford", "julia"])(
  "%s: each shape is different, and it is not empty",
  (id) => {
    const [{ min, max }] = models[id].parameters;
    const images = new Set<string>();
    for (let shape = min; shape <= max; shape++) {
      for (const seed of SEEDS) {
        const image = render({ id, seed, parameters: { shape } });
        images.add(image.toString("latin1"));
        const part = brightPart(image);
        assert.ok(part > 0.05, `shape ${shape}, seed ${seed}: ${part}`);
      }
    }
    assert.equal(images.size, max * SEEDS.length);
  },
);
