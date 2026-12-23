import type { Rgb } from "../colors.ts";
import {
  differenceFromOriginal,
  type Frame,
  type Variation,
} from "../frame.ts";
import { growMemory, type Kernel } from "../kernel.ts";
import { brightnessColor, joinRows, sampleLevels, toLevel } from "../levels.ts";
import type { Scene } from "../scene.ts";
import { percentParameter } from "../parameters.ts";
import type { ParallelModel } from "./model.ts";

const { sin, cos, exp, trunc, fround } = Math;

/** A multiple of 4, because the kernel calculates four cells at a time. */
const GRID_WIDTH = 640;
const GRID_HEIGHT = 360;
const GRID_SIZE = GRID_WIDTH * GRID_HEIGHT;
/** Scene units in one cell of the grid. */
const CELL_SIZE = 2.5;
const DROPS = 135;
const GOLDEN_ANGLE = 2.39996323;
/** For a growth of 100 percent. */
const STEPS = 2400;

// The rates of the reaction. The formulas use 32-bit numbers.
const SPREAD_U = fround(0.16);
const SPREAD_V = fround(0.08);
const KILL_RATE = 0.06;

// A level holds two values: bits 0 to 8 are the amount of the second substance,
// and bits 9 to 15 are the shade of the slope.
/**
 * Steps for an amount of 1. The largest normal amount is about 0.41. Some points
 * of other patterns have more, and they get the limit.
 */
const AMOUNT_STEPS = 1200;
const MAX_AMOUNT = 511;
/** Steps for a shade of 1. The largest shade is about 1.7. */
const SHADE_STEPS = 70;
const MAX_SHADE = 127;

export const gray: ParallelModel = {
  name: "Gray–Scott",
  description: "Reaction–diffusion",
  hue: 219,
  parameters: [
    { name: "feed", label: "Feed", min: 260, max: 470, step: 1, normal: 367 },
    percentParameter("growth", "Growth", [10, 130], 5),
  ],

  countUnits: ({ height }) => height,
  // Each job runs the full reaction, and then calculates its own rows.
  compute: (frame, rows, kernel) =>
    sampleLevels(frame, grayLevels(growPattern(frame, kernel), frame), rows),
  merge: joinRows,
  levelColor,
  darkLight: {
    x: 600,
    y: 430,
    radiusX: 590,
    radiusY: 380,
    color: [7, 12, 27],
  },
};

function levelColor(scene: Scene, level: number): Rgb {
  const amount = (level & MAX_AMOUNT) / AMOUNT_STEPS;
  const shade = (level >> 9) / SHADE_STEPS;
  if (scene.palette !== "dark") {
    const edge = exp(-(((amount - 0.15) * 35) ** 2));
    const brightness = 0.02 + 1.45 * amount + 0.325 * shade + 0.25 * edge;
    return brightnessColor(scene, toLevel(brightness));
  }
  // The colors of the original image.
  const edge = exp(-(((amount - 0.145) * 45) ** 2));
  return scene.adjust([
    6 + 95 * amount + 68 * shade + 42 * edge,
    9 + 269 * amount + 105 * shade + 50 * edge,
    21 + 457 * amount + 83 * shade + 58 * edge,
  ]);
}

function grayLevels(cells: Float32Array, { width, scale, zoom }: Frame) {
  // An image that is narrower than 16:9 keeps the left margin of the original.
  // The zoom and the rotation do not move the pattern.
  const normalWidth = (width / scale) * zoom;
  const left = Math.max(0, (GRID_WIDTH * CELL_SIZE - normalWidth) / 2);

  function sampleRow(row: number, column: number, t: number) {
    const i = row * GRID_WIDTH + column;
    return cubic(cells[i - 1], cells[i], cells[i + 1], cells[i + 2], t);
  }

  function sample(x: number, y: number) {
    const column = trunc(x);
    const row = trunc(y);
    const t = x - column;
    return cubic(
      sampleRow(row - 1, column, t),
      sampleRow(row, column, t),
      sampleRow(row + 1, column, t),
      sampleRow(row + 2, column, t),
      y - row,
    );
  }

  return (sceneX: number, sceneY: number) => {
    const x = (sceneX - left) / CELL_SIZE;
    const y = sceneY / CELL_SIZE;
    const isInside =
      x >= 1 && y >= 1 && x < GRID_WIDTH - 3 && y < GRID_HEIGHT - 3;
    if (!isInside) return 0;
    const amount = sample(x, y);
    // Here the shade is also 0. This saves time in the empty area.
    if (amount < 1e-6) return 0;
    const slope = sample(x + 0.21, y + 0.21) - amount;
    return (
      pack(amount, AMOUNT_STEPS, MAX_AMOUNT) +
      (MAX_AMOUNT + 1) * pack(33 * slope, SHADE_STEPS, MAX_SHADE)
    );
  };
}

function pack(value: number, steps: number, max: number) {
  return Math.min(max, Math.max(0, Math.round(value * steps)));
}

/** A smooth curve through four points. `t` goes from 0 at `b` to 1 at `c`. */
function cubic(a: number, b: number, c: number, d: number, t: number) {
  const curve = 2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a);
  return b + 0.5 * t * (c - a + t * curve);
}

interface Reaction {
  steps: number;
  feedRate: number;
  /** Feed rate plus kill rate. */
  removalRate: number;
}

function reactionOf({ parameters }: Frame): Reaction {
  const feedRate = parameters.feed / 10000;
  return {
    steps: Math.round(STEPS * (parameters.growth / 100)),
    feedRate: fround(feedRate),
    removalRate: fround(feedRate + KILL_RATE),
  };
}

/** Runs the reaction, and gives the amount of the second substance. */
function growPattern(frame: Frame, kernel?: Kernel): Float32Array {
  const reaction = reactionOf(frame);
  let u = new Float32Array(GRID_SIZE).fill(1);
  let v = new Float32Array(GRID_SIZE);
  addDrops(u, v, differenceFromOriginal(frame));
  if (kernel) return reactWithKernel(u, v, reaction, kernel);
  let nextU = u.slice();
  let nextV = v.slice();
  for (let step = 0; step < reaction.steps; step++) {
    react(u, v, nextU, nextV, reaction);
    [u, nextU] = [nextU, u];
    [v, nextV] = [nextV, v];
  }
  return v;
}

function reactWithKernel(
  u: Float32Array,
  v: Float32Array,
  { steps, feedRate, removalRate }: Reaction,
  kernel: Kernel,
) {
  growMemory(kernel.memory, 4 * u.byteLength);
  const grids = new Float32Array(kernel.memory.buffer, 0, 4 * GRID_SIZE);
  for (const [i, grid] of [u, v, u, v].entries())
    grids.set(grid, i * GRID_SIZE);
  const address = kernel.react(
    GRID_WIDTH,
    GRID_HEIGHT,
    steps,
    feedRate,
    removalRate,
  );
  const start = address / Float32Array.BYTES_PER_ELEMENT;
  return grids.slice(start, start + GRID_SIZE);
}

/** Puts the drops on a spiral, as in the original image. */
function addDrops(
  u: Float32Array,
  v: Float32Array,
  { angleA, angleB, shift }: Variation,
) {
  for (let drop = 0; drop < DROPS; drop++) {
    const angle = drop * (GOLDEN_ANGLE + 0.05 * shift) + angleA;
    const r = (drop / DROPS) ** (0.68 + 0.15 * sin(angleB));
    const centerX = trunc(256 + 190 * r * cos(angle));
    const centerY = trunc(178 + 110 * r * sin(angle));
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        if (dx * dx + dy * dy >= 24) continue;
        const i = (centerY + dy) * GRID_WIDTH + centerX + dx;
        u[i] = 0.5;
        v[i] = 0.29;
      }
    }
  }
}

/**
 * Calculates one step of the Gray–Scott equations. The edge does not change.
 * `react` in assembly/kernel.ts has the same order of operations. `fround`
 * after each one gives the same bits as its 32-bit numbers.
 */
function react(
  u: Float32Array,
  v: Float32Array,
  nextU: Float32Array,
  nextV: Float32Array,
  { feedRate, removalRate }: Reaction,
) {
  const w = GRID_WIDTH;
  for (let row = 1; row < GRID_HEIGHT - 1; row++) {
    for (let i = row * w + 1; i < (row + 1) * w - 3; i++) {
      const a = u[i];
      const b = v[i];
      const change = fround(fround(a * b) * b);
      const feed = fround(feedRate * fround(1 - a));
      const removal = fround(removalRate * b);
      // Four neighbors minus four times the center.
      let sumU = fround(u[i - 1] + u[i + 1]);
      sumU = fround(fround(sumU + u[i - w]) + u[i + w]);
      const spreadU = fround(SPREAD_U * fround(sumU - fround(4 * a)));
      let sumV = fround(v[i - 1] + v[i + 1]);
      sumV = fround(fround(sumV + v[i - w]) + v[i + w]);
      const spreadV = fround(SPREAD_V * fround(sumV - fround(4 * b)));
      nextU[i] = fround(fround(a + spreadU) - change) + feed;
      nextV[i] = fround(fround(b + spreadV) + change) - removal;
    }
  }
}
