import type { Rgb } from "../colors.ts";
import { differenceFromOriginal, type Frame } from "../frame.ts";
import { reserveResults, type Kernel } from "../kernel.ts";
import {
  brightnessColor,
  toLevel,
  type JobRange,
  type JobResult,
  type Levels,
} from "../levels.ts";
import type { Scene } from "../scene.ts";
import { shapeParameter } from "../parameters.ts";
import type { ParallelModel } from "./model.ts";

/** The number of jobs does not change it, so all threads give the same image. */
const ORBIT_PAIRS = 3;
/** Limits the time of a render. Above a zoom of 200 percent, the noise grows. */
const MAX_ORBIT_FACTOR = 4;
/** The original image has 7 points for each pixel, and six orbits have 6. */
const HITS_FACTOR = 7 / 6;
const MAX_COUNT = 65535;

/**
 * The constants `u` and `v` of each shape. The first is the original. Between
 * good constants there are many that end in a short cycle, and then the image is
 * almost empty. For the other shapes, this occurs for less than 0.5 percent of
 * the seeds. Test a new shape with long orbits and with seeds that are far
 * apart, because a small image or near seeds hide the cycles.
 */
const SHAPES = [
  [1.4, 1.6],
  [1.7, 1.6],
  [1.6, 2.2],
  [2.3, 1.5],
  [2.4, -1.4],
  [-2.4, -1.4],
  [-2.2, -1.4],
  [-1.9, 1.7],
  [-1.5, 2.2],
  [-1.7, 2.2],
  [-2, 2.4],
  [1.5, -2],
];

export const clifford: ParallelModel = {
  name: "Clifford",
  description: "Clifford attractor",
  hue: 207,
  parameters: [shapeParameter(SHAPES.length)],

  countUnits: countOrbitPairs,
  compute: countHits,
  merge: addHits,
  levelColor,
  darkLight: {
    x: 650,
    y: 460,
    radiusX: 540,
    radiusY: 410,
    color: [6, 17, 22],
  },
};

/** A zoom moves a part of the points out of the image, so it needs more points. */
function countOrbitPairs({ zoom }: Frame) {
  const factor = Math.min(MAX_ORBIT_FACTOR, Math.max(1, zoom ** 2));
  return Math.ceil(ORBIT_PAIRS * factor);
}

/** Counts how often the orbits hit each pixel. */
function countHits(
  frame: Frame,
  orbitPairs: JobRange,
  kernel?: Kernel,
): JobResult {
  const { angleA, angleB } = differenceFromOriginal(frame);
  const [shapeU, shapeV] = SHAPES[frame.parameters.shape - 1];
  const u = shapeU + 0.025 * sine(angleA);
  const v = shapeV + 0.03 * sine(angleB);
  const { width, height, scale, rotation } = frame;
  const { cos, sin } = rotation;
  const { from, to } = orbitPairs;
  if (kernel) {
    const hits = reserveResults(kernel, width * height).fill(0);
    for (let pair = from; pair < to; pair++) {
      kernel.clifford(width, height, scale, cos, sin, u, v, pair);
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
  { width, height, scale, rotation }: Frame,
  orbit: number,
  u: number,
  v: number,
) {
  const { cos, sin } = rotation;
  let x = 0.1 + 0.05 * orbit;
  let y = 0.3;
  for (let i = 0; i < width * height; i++) {
    const nextX = sine(-u * y) + cosine(-u * x);
    y = sine(v * x) + 0.7 * cosine(v * y);
    x = nextX;
    const px = (x * 241 - 110) * scale;
    const py = (17 - y * 241) * scale;
    const column = Math.floor(width / 2 + (px * cos - py * sin));
    const row = Math.floor(height / 2 + (py * cos + px * sin));
    if (column < 0 || column >= width || row < 0 || row >= height) continue;
    const pixel = row * width + column;
    if (hits[pixel] < MAX_COUNT) hits[pixel]++;
  }
}

/** A level is the number of hits of a pixel. */
function addHits(parts: JobResult[]): Levels {
  return parts[0].map((_, pixel) => {
    let hits = 0;
    for (const part of parts) hits += part[pixel];
    return Math.min(MAX_COUNT, hits);
  });
}

function levelColor(scene: Scene, level: number): Rgb {
  // The hits that the pixel gets from three pairs without a zoom.
  const hits =
    level * ((ORBIT_PAIRS * scene.zoom ** 2) / countOrbitPairs(scene));
  if (scene.palette !== "dark") {
    const brightness = 0.03 + 0.21 * Math.log1p(hits * 0.25);
    return brightnessColor(scene, toLevel(brightness));
  }
  // The colors of the original image.
  const density = Math.log1p(hits * HITS_FACTOR * 0.26);
  return scene.adjust([
    3 + 8 * density ** 2,
    9 + 38 * density,
    16 + 34 * density + 3 * density ** 2,
  ]);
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
