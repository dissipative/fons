import type { Frame } from "../frame.ts";
import { reserveResults, type Kernel } from "../kernel.ts";
import {
  toLevel,
  type JobRange,
  type JobResult,
  type Levels,
} from "../levels.ts";
import type { ParallelModel } from "./model.ts";

/** The number is fixed, so the image does not depend on the threads. */
const ORBIT_PAIRS = 3;
const MAX_COUNT = 65535;

export const clifford: ParallelModel = {
  name: "Clifford",
  description: "Clifford attractor",
  hue: 207,

  countUnits: () => ORBIT_PAIRS,
  compute: countHits,
  merge: levelsFromHits,
};

/** Counts how often the orbits hit each pixel. */
function countHits(
  frame: Frame,
  orbitPairs: JobRange,
  kernel?: Kernel,
): JobResult {
  const u = 1.4 + 0.025 * sine(frame.angleA);
  const v = 1.6 + 0.03 * cosine(frame.angleB);
  const { width, height, scale } = frame;
  const { from, to } = orbitPairs;
  if (kernel) {
    const hits = reserveResults(kernel, width * height).fill(0);
    for (let pair = from; pair < to; pair++) {
      kernel.clifford(width, height, scale, u, v, pair);
    }
    return hits.slice();
  }
  const hits = new Uint16Array(width * height);
  for (let orbit = 2 * from; orbit < 2 * to; orbit++) {
    addOrbit(hits, frame, orbit, u, v);
  }
  return hits;
}

/** `clifford` in assembly/kernel.ts has the same formula for two orbits. */
function addOrbit(
  hits: JobResult,
  { width, height, scale }: Frame,
  orbit: number,
  u: number,
  v: number,
) {
  let x = 0.1 + 0.05 * orbit;
  let y = 0.3;
  for (let i = 0; i < width * height; i++) {
    const nextX = sine(-u * y) + cosine(-u * x);
    y = sine(v * x) + 0.7 * cosine(v * y);
    x = nextX;
    const column = Math.floor(width / 2 + (x * 224 - 115) * scale);
    const row = Math.floor(height / 2 + (y * 224 + 5) * scale);
    if (column < 0 || column >= width || row < 0 || row >= height) continue;
    const pixel = row * width + column;
    if (hits[pixel] < MAX_COUNT) hits[pixel]++;
  }
}

function levelsFromHits(parts: JobResult[]): Levels {
  return parts[0].map((_, pixel) => {
    let hits = 0;
    for (const part of parts) hits += part[pixel];
    return toLevel(0.03 + 0.21 * Math.log1p(hits * 0.25));
  });
}

/**
 * The same sine as in the kernel. Clifford needs equal bits: one different bit
 * moves all later points of an orbit. Math.sin can differ between browsers.
 */
function sine(x: number): number {
  // The sum with 1.5 * 2^52 rounds to an integer.
  const n = x * 0.3183098861837907 + 6755399441055744 - 6755399441055744;
  const r = x - n * 3.141592653589793 - n * 1.2246467991473532e-16;
  const z = r * r;
  let p = 2.8114572543455206e-15;
  p = p * z - 7.647163731819816e-13;
  p = p * z + 1.6059043836821613e-10;
  p = p * z - 2.505210838544172e-8;
  p = p * z + 2.7557319223985893e-6;
  p = p * z - 1.984126984126984e-4;
  p = p * z + 8.333333333333333e-3;
  p = p * z - 0.16666666666666666;
  const s = r + r * z * p;
  return n & 1 ? -s : s;
}

function cosine(x: number): number {
  return sine(x + 1.5707963267948966);
}
