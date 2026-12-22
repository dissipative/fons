import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { test } from "vitest";
import { draw, models, valid } from "./engine.js";

const args = { id: "phase", palette: "dark", seed: 42, w: 5120, h: 2880 };

/**
 * @param {Partial<typeof args>} patch
 * @param {number} w
 * @param {number} h
 */
function render(patch, w, h) {
  const canvas = createCanvas(w, h);
  draw(canvas, { ...args, ...patch });
  return canvas.getContext("2d").getImageData(0, 0, w, h).data;
}

test("accepts only supported parameters", () => {
  assert.ok(valid(args));
  for (const patch of [
    { seed: 1.5 },
    { w: -1 },
    { id: "constructor" },
    { id: "x" },
    { palette: "bad" },
    { w: 7680, h: 7680 },
    { w: 4000, h: 320 },
  ]) {
    assert.ok(!valid({ ...args, ...patch }), JSON.stringify(patch));
  }
});

test.each(Object.keys(models))("%s draws an image with contrast", (id) => {
  const p = render({ id }, 480, 270);
  let hi = 0;
  let lo = 255;
  for (let i = 0; i < p.length; i += 4) {
    const v = (p[i] + p[i + 1] + p[i + 2]) / 3;
    hi = Math.max(hi, v);
    lo = Math.min(lo, v);
  }
  assert.ok(hi - lo > 30);
});

test("mono has no color, and a seed always gives the same image", () => {
  const mono = (/** @type {number} */ seed) =>
    render({ seed, palette: "mono" }, 400, 700);
  const a = mono(12);
  for (let k = 0; k < a.length; k += 4) {
    if (a[k] !== a[k + 1] || a[k] !== a[k + 2]) assert.fail(`pixel ${k / 4}`);
  }
  assert.deepEqual(a, mono(12));
  assert.notDeepEqual(a, mono(13));
  for (const palette of ["light", "color", "dark"]) {
    assert.notDeepEqual(a, render({ seed: 12, palette }, 400, 700));
  }
});
