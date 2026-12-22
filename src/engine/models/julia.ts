import type { Rgb } from "../colors.ts";
import { differenceFromOriginal, type Frame } from "../frame.ts";
import { brightnessColor, joinRows, sampleLevels, toLevel } from "../levels.ts";
import type { Scene } from "../scene.ts";
import type { ParallelModel } from "./model.ts";

const { abs, sin, cos, sqrt, log, exp } = Math;

const MAX_STEPS = 160;
/** The level of a point inside the set. Other points have lower levels. */
const INSIDE = 65535;

export const julia: ParallelModel = {
  name: "Julia",
  description: "Julia set",
  hue: 350,

  countUnits: ({ height }) => height,
  compute: (frame, rows) => sampleLevels(frame, juliaLevels(frame), rows),
  merge: joinRows,
  levelColor,
};

/** A level is the closeness to the set. */
function juliaLevels(frame: Frame) {
  const { angleA, angleB } = differenceFromOriginal(frame);
  // On the other sides of the original constant, large parts of the set are flat.
  const cx = -0.8 + 0.008 * abs(sin(angleA));
  const cy = 0.156 + 0.011 * abs(sin(angleB));
  return (sceneX: number, sceneY: number) => {
    let x = (sceneX - 756) / 428;
    let y = (sceneY - 450) / 428;
    let squaredRadius = x * x + y * y;
    let squaredDerivative = 1;
    let step = 0;
    while (step < MAX_STEPS && squaredRadius < 64) {
      squaredDerivative *= 4 * squaredRadius;
      const nextX = x * x - y * y + cx;
      y = 2 * x * y + cy;
      x = nextX;
      squaredRadius = x * x + y * y;
      step++;
    }
    if (step === MAX_STEPS) return INSIDE;
    const distance =
      214 *
      sqrt(squaredRadius / Math.max(1e-60, squaredDerivative)) *
      log(squaredRadius);
    const closeness = 1 / (1 + (distance / 3.3) ** 0.68);
    return Math.min(INSIDE - 1, Math.round(closeness * INSIDE));
  };
}

function levelColor(scene: Scene, level: number): Rgb {
  const closeness = Math.max(1, level) / INSIDE;
  const distance = 3.3 * (1 / closeness - 1) ** (1 / 0.68);
  if (scene.palette !== "dark") {
    const brightness =
      level === INSIDE ? 0.73 : 0.93 / (1 + (distance / 2) ** 0.58);
    return brightnessColor(scene, toLevel(brightness));
  }
  // The colors of the original image: rings around the set, and a light edge.
  const ring = 0.5 + 0.5 * cos(3.4 * log(1 + distance));
  const edge = exp(-distance / 0.75);
  return scene.adjust([
    10 + 151 * closeness + 38 * edge,
    6 + closeness * (46 + 63 * ring) + 46 * edge,
    18 + closeness * (61 + 35 * ring) + 28 * edge,
  ]);
}
