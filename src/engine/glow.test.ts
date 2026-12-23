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
  palettes,
  type ModelId,
  type Palette,
  type RenderOptions,
} from "./index.ts";
import { paintLevels } from "./levels.ts";
import { isParallel } from "./models/model.ts";
import { createScene, fadeBackground } from "./scene.ts";

const [WIDTH, HEIGHT] = [320, 180];
const kernel = loadKernel(
  readFileSync(new URL("./kernel.wasm", import.meta.url)),
);
const withBackground = modelIds.filter((id) => !models[id].hidesBackground);

type Options = Partial<RenderOptions>;

/** The background of a model, without its pattern. */
function renderBackground(options: Options & { id: ModelId }) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const model = models[options.id];
  const scene = createScene(canvas, { ...defaultOptions, ...options }, model);
  // For these models, a pixel without the pattern has the level 0.
  if (isParallel(model))
    paintLevels(scene, new Uint16Array(WIDTH * HEIGHT), model);
  const image = canvas.getContext("2d").getImageData(0, 0, WIDTH, HEIGHT);
  return Buffer.from(image.data);
}

function render(options: Options) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  draw(canvas, { ...defaultOptions, ...options }, { kernel });
  const image = canvas.getContext("2d").getImageData(0, 0, WIDTH, HEIGHT);
  return Buffer.from(image.data);
}

/** The red, green and blue value of each pixel, without the opacity. */
const colorsOf = (image: Buffer) => image.filter((_, i) => i % 4 !== 3);
const mean = (values: Uint8Array) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

test("only three models cover their background", () => {
  const covered = modelIds.filter((id) => models[id].hidesBackground);
  assert.deepEqual(covered, ["bathymetry", "julia", "interference"]);
});

test.each(withBackground)(
  "%s: without a glow, the background is black, or white in light",
  (id) => {
    for (const palette of palettes) {
      for (const hue of [undefined, 40]) {
        const image = renderBackground({ id, palette, hue, glow: 0 });
        const expected = palette === "light" ? 255 : 0;
        const wrong = colorsOf(image).findIndex((value) => value !== expected);
        assert.equal(wrong, -1, `${palette}: value ${colorsOf(image)[wrong]}`);
      }
    }
  },
);

test.each(withBackground)("%s: a stronger glow gives more light", (id) => {
  for (const palette of palettes) {
    const direction = palette === "light" ? -1 : 1;
    const light = [0, 50, 100, 150, 200].map(
      (glow) =>
        direction * mean(colorsOf(renderBackground({ id, palette, glow }))),
    );
    for (let i = 1; i < light.length; i++) {
      const step = light[i] - light[i - 1];
      assert.ok(step > 0.3, `${palette}, step ${i}: ${step}`);
    }
  }
});

test("a strong glow does not change the base color of the background", () => {
  for (const palette of palettes) {
    const colorWith = (glow: number) => {
      const options = { ...defaultOptions, palette, glow };
      const canvas = createCanvas(WIDTH, HEIGHT);
      const scene = createScene(canvas, options, models.phase);
      return fadeBackground(scene, [20, 40, 60]);
    };
    assert.deepEqual(colorWith(200), [20, 40, 60]);
    assert.notDeepEqual(colorWith(50), [20, 40, 60]);
  }
});

test.each(modelIds)("%s: a glow of 100 percent changes nothing", (id) => {
  const normal = render({ id });
  assert.ok(render({ id, glow: 100 }).equals(normal));
  for (const glow of [0, 200]) {
    const isSame = render({ id, glow }).equals(normal);
    assert.equal(isSame, models[id].hidesBackground === true, `${glow}`);
  }
});

test("the glow has no color in mono", () => {
  const palette: Palette = "mono";
  for (const id of ["phase", "clifford", "gray"] as const) {
    for (const glow of [40, 200]) {
      const image = render({ id, palette, glow });
      for (let i = 0; i < image.length; i += 4) {
        const isGray = image[i] === image[i + 1] && image[i] === image[i + 2];
        if (!isGray) assert.fail(`${id}, ${glow}: pixel ${i / 4}`);
      }
    }
  }
});
