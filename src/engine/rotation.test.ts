import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCanvas, type Canvas } from "@napi-rs/canvas";
import { test } from "vitest";
import {
  defaultOptions,
  draw,
  loadKernel,
  modelIds,
  models,
  type RenderOptions,
} from "./index.ts";
import { createFrame, createPixelMap } from "./frame.ts";

const kernel = loadKernel(
  readFileSync(new URL("./kernel.wasm", import.meta.url)),
);
type Size = [width: number, height: number];

const LANDSCAPE: Size = [480, 272];
const PORTRAIT: Size = [272, 480];
const SQUARE: Size = [320, 320];

function render(options: Partial<RenderOptions>, size: Size) {
  const canvas = createCanvas(...size);
  draw(canvas, { ...defaultOptions, ...options }, { kernel });
  return canvas;
}

/** Turns the pixels clockwise around the center of the image. */
function turnPixels(source: Canvas, degrees: number, size: Size) {
  const canvas = createCanvas(...size);
  const context = canvas.getContext("2d");
  context.translate(size[0] / 2, size[1] / 2);
  context.rotate((degrees * Math.PI) / 180);
  context.drawImage(source, -source.width / 2, -source.height / 2);
  return canvas;
}

/**
 * The mean color of each block of pixels. A block hides the blur of an image that
 * the canvas turned, and small differences of lines thinner than a pixel.
 */
function blockMeans(canvas: Canvas, block: number) {
  const { width, height } = canvas;
  const { data } = canvas.getContext("2d").getImageData(0, 0, width, height);
  const columns = width / block;
  const means = new Float64Array(columns * (height / block) * 3);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const pixel = 4 * (row * width + column);
      const index =
        Math.floor(row / block) * columns + Math.floor(column / block);
      for (let channel = 0; channel < 3; channel++)
        means[3 * index + channel] += data[pixel + channel] / block ** 2;
    }
  }
  return means;
}

/** The root mean square difference of two images, in levels of 255. */
function difference(one: Canvas, other: Canvas, block: number) {
  const [a, b] = [one, other].map((canvas) => blockMeans(canvas, block));
  assert.equal(a.length, b.length);
  const sum = a.reduce((total, value, i) => total + (value - b[i]) ** 2, 0);
  return Math.sqrt(sum / a.length);
}

test.each(modelIds)("%s: 90 degrees turn a square image clockwise", (id) => {
  // Without a smaller zoom, Interference does not fill the top of a square. In a
  // much smaller image, more lines are thinner than a pixel.
  const options = { id, zoom: 60 };
  const size: Size = [1440, 1440];
  const image = render({ ...options, rotation: 90 }, size);
  const expected = turnPixels(render(options, size), 90, size);
  const distance = difference(image, expected, 1);
  assert.ok(distance < 3, `difference ${distance}`);
});

test("the visible part is the box around the turned image", () => {
  for (const [width, height] of [LANDSCAPE, PORTRAIT, SQUARE, [1280, 320]]) {
    for (const rotation of [0, 30, 45, 90, 120, 180, -37]) {
      const options = { seed: 0, width, height, zoom: 70, rotation };
      const frame = createFrame(options, models.phase);
      const { xAt, yAt } = createPixelMap(frame);
      const corners = [-0.5, frame.width - 0.5].flatMap((column) =>
        [-0.5, frame.height - 0.5].map((row) => [column, row] as const),
      );
      const right = Math.max(...corners.map((corner) => xAt(...corner)));
      const bottom = Math.max(...corners.map((corner) => yAt(...corner)));
      const name = `${width} x ${height}, ${rotation}`;
      assert.ok(Math.abs(right - 800 - frame.visibleWidth / 2) < 1e-6, name);
      assert.ok(Math.abs(bottom - 450 - frame.visibleHeight / 2) < 1e-6, name);
    }
  }
});

test.each(modelIds)(
  "%s: a turned image shows the drawing up to its corners",
  (id) => {
    // Both have the scale of the small images with a zoom of 100 percent.
    const large = render({ id, zoom: 40 }, [1200, 680]);
    const largeSquare = render({ id, zoom: 40 }, [800, 800]);
    for (const [rotation, size] of [
      [90, LANDSCAPE],
      [180, LANDSCAPE],
      [-37, LANDSCAPE],
      [-37, PORTRAIT],
      [45, SQUARE],
    ] as const) {
      const image = render({ id, rotation }, size);
      const source = size === SQUARE ? largeSquare : large;
      // A portrait image also has its own turn.
      const portraitTurn = size === PORTRAIT ? 90 : 0;
      const expected = turnPixels(source, rotation + portraitTurn, size);
      const distance = difference(image, expected, 16);
      assert.ok(distance < 3, `${rotation}, ${size}: difference ${distance}`);
      const wrong = turnPixels(source, portraitTurn - rotation / 2, size);
      assert.ok(
        difference(image, wrong, 16) > 3,
        "The test finds no wrong turn",
      );
    }
  },
);
