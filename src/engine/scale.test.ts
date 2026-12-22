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
  type RenderOptions,
} from "./index.ts";
import { createFrame } from "./frame.ts";
import type { DrawingCanvas } from "./scene.ts";

const [WIDTH, HEIGHT] = [400, 224];
const kernel = loadKernel(
  readFileSync(new URL("./kernel.wasm", import.meta.url)),
);

function render(
  options: Partial<RenderOptions>,
  width = WIDTH,
  height = HEIGHT,
) {
  const canvas = createCanvas(width, height);
  draw(canvas, { ...defaultOptions, ...options }, { kernel });
  const image = canvas.getContext("2d").getImageData(0, 0, width, height);
  return Buffer.from(image.data);
}

/** The center of an image that is `factor` times larger in both directions. */
function centerOfLargerImage(
  options: Partial<RenderOptions>,
  factor: number,
  width = WIDTH,
) {
  const canvas = createCanvas(factor * width, factor * HEIGHT);
  draw(canvas, { ...defaultOptions, ...options }, { kernel });
  const left = ((factor - 1) * width) / 2;
  const top = ((factor - 1) * HEIGHT) / 2;
  const image = canvas.getContext("2d").getImageData(left, top, width, HEIGHT);
  return Buffer.from(image.data);
}

/** The root mean square difference of two images, in levels of 255. */
function difference(a: Buffer, b: Buffer) {
  const sum = a.reduce((total, value, i) => total + (value - b[i]) ** 2, 0);
  return Math.sqrt(sum / a.length);
}

const meanBrightness = (image: Buffer) =>
  image.reduce((sum, value, i) => (i % 4 === 3 ? sum : sum + value), 0) /
  ((image.length * 3) / 4);

test.each(modelIds.filter((id) => id !== "clifford"))(
  "%s: a zoom of 200 percent gives the center of a larger image",
  (id) => {
    const zoomed = render({ id, zoom: 200 });
    const distance = difference(zoomed, centerOfLargerImage({ id }, 2));
    assert.ok(distance < 3, `difference ${distance}`);
    assert.ok(difference(zoomed, render({ id })) > 3, "The zoom has no effect");
  },
);

test("gray: a zoom does not move the pattern in a narrow image", () => {
  const width = 300;
  const zoomed = render({ id: "gray", zoom: 200 }, width);
  const expected = centerOfLargerImage({ id: "gray" }, 2, width);
  assert.ok(zoomed.equals(expected));
});

test("clifford: a zoom keeps the brightness", () => {
  const id = "clifford";
  const normal = render({ id });
  for (const [name, image, expected] of [
    ["zoom 50", centerOfLargerImage({ id, zoom: 50 }, 2), normal],
    ["zoom 200", render({ id, zoom: 200 }), centerOfLargerImage({ id }, 2)],
    ["zoom 300", render({ id, zoom: 300 }), centerOfLargerImage({ id }, 3)],
  ] as const) {
    const ratio = meanBrightness(image) / meanBrightness(expected);
    assert.ok(Math.abs(ratio - 1) < 0.1, `${name}: ratio ${ratio}`);
  }
});

/** Runs a model without a real canvas. `onCall` gets each call of the canvas. */
function drawWithoutCanvas(
  options: Partial<RenderOptions>,
  [width, height]: [number, number],
  onCall: (name: string, values: number[], lineWidth: number) => void,
) {
  const context = new Proxy({ lineWidth: 1 } as Record<string, unknown>, {
    get:
      (target, name: string) =>
      (...values: number[]) => {
        onCall(name, values, target.lineWidth as number);
        return { addColorStop: () => {} };
      },
  });
  const canvas = { width, height, getContext: () => context };
  draw(canvas as unknown as DrawingCanvas, { ...defaultOptions, ...options });
}

test("interference: the columns cover a small image up to all edges", () => {
  for (const size of [
    [1600, 900],
    [1600, 400],
    [1200, 900],
    [900, 1600],
  ] as [number, number][]) {
    const { visibleWidth, visibleHeight } = createFrame(
      0,
      { width: size[0], height: size[1] },
      { zoom: 50 },
    );
    // Each second row starts half a column later, so the two kinds are apart.
    const centers = [new Set<number>(), new Set<number>()];
    let [highest, lowest] = [Infinity, -Infinity];
    let corners: number[][] = [];
    drawWithoutCanvas({ id: "interference", zoom: 50 }, size, (name, point) => {
      if (name === "beginPath") corners = [];
      if (name === "lineTo") corners.push(point);
      const isTop = name === "closePath" && corners.length === 6;
      if (!isTop) return;
      const [x, y] = corners[0];
      const halfColumns = Math.round((x - 800) / 12.124);
      centers[Math.abs(halfColumns % 2)].add(x);
      highest = Math.min(highest, y);
      lowest = Math.max(lowest, y);
    });
    for (const row of centers) {
      // The left and the right corner are 12.1 units from the center.
      assert.ok(Math.min(...row) - 12.1 <= 800 - visibleWidth / 2, `${size}`);
      assert.ok(Math.max(...row) + 12.1 >= 800 + visibleWidth / 2, `${size}`);
    }
    assert.ok(highest <= 450 - visibleHeight / 2, `${size}: ${highest}`);
    assert.ok(lowest >= 450 + visibleHeight / 2, `${size}: ${lowest}`);
  }
});

/** The width of each line that the model draws. */
function lineWidths(options: Partial<RenderOptions>) {
  const widths: number[] = [];
  drawWithoutCanvas(options, [WIDTH, HEIGHT], (name, _, lineWidth) => {
    if (name === "stroke") widths.push(lineWidth);
  });
  return widths;
}

test.each(modelIds.filter((id) => !("compute" in models[id])))(
  "%s: the line weight changes each line by the same factor",
  (id) => {
    for (const palette of ["dark", "light"] as const) {
      const normal = lineWidths({ id, palette });
      const heavy = lineWidths({ id, palette, lineWeight: 200 });
      const factor = models[id].hasLines ? 2 : 1;
      assert.equal(heavy.length, normal.length);
      const wrong = heavy.findIndex((width, i) => width !== factor * normal[i]);
      assert.equal(wrong, -1, `line ${wrong}: ${heavy[wrong]}`);
    }
  },
);

test.each(modelIds.filter((id) => "compute" in models[id]))(
  "%s: the line weight changes only a model with lines",
  (id) => {
    const isSame = render({ id, lineWeight: 400 }).equals(render({ id }));
    assert.equal(isSame, !models[id].hasLines);
  },
);

test("thicker lines are brighter in the dark palette", () => {
  const brightness = [25, 100, 400].map((lineWeight) =>
    meanBrightness(render({ id: "phase", lineWeight })),
  );
  assert.ok(brightness[0] < brightness[1] && brightness[1] < brightness[2]);
});
