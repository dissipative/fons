import type { Frame } from "../frame.ts";
import { reserveResults, type Kernel } from "../kernel.ts";
import {
  joinRows,
  sampleField,
  type Field,
  type Levels,
  type JobRange,
} from "../levels.ts";
import type { ParallelModel } from "./model.ts";

const { sin, cos, exp, hypot } = Math;

const LEVELS_PER_UNIT = 20;
const SLOPE_STEP = 0.002;

export const bathymetry: ParallelModel = {
  name: "Bathymetry",
  description: "Relief contours",
  hue: 231,

  countUnits: (height) => height,
  compute: (frame, rows, kernel) =>
    kernel
      ? computeWithKernel(frame, rows, kernel)
      : sampleField(frame, bathymetryField(frame), rows),
  merge: joinRows,
};

function computeWithKernel(
  frame: Frame,
  rows: JobRange,
  kernel: Kernel,
): Levels {
  const { width, height, scale, angleA, angleB } = frame;
  const { from, to } = rows;
  const results = reserveResults(kernel, width * (to - from));
  kernel.bathymetry(width, height, from, to, scale, angleA, angleB);
  return results.slice();
}

/** `bathymetry` in assembly/kernel.ts has the same formula. */
function bathymetryField({ scale, angleA, angleB }: Frame): Field {
  const lineStrength = Math.min(1, scale * 0.62);
  const lineWidthFactor = Math.max(0.32, 0.54 / scale);

  function relief(x: number, y: number) {
    const u =
      x +
      0.57 * y +
      0.26 * sin(2.7 * y + 1.6 * x + angleA) +
      0.06 * cos(5.2 * y - 2 * x);
    const v =
      y - 0.18 * cos(2 * x - 1.1 * y + angleB) + 0.08 * sin(x * 3 + y * 3);
    return (
      0.58 * cos(2.6 * u) +
      0.36 * sin(3.2 * v) +
      0.15 * cos(4.5 * u - 2.8 * v) +
      0.046 * sin(8 * v + 3 * u) +
      0.016 * cos(17 * u + 13 * v)
    );
  }

  return (sceneX, sceneY) => {
    const x = (sceneX - 710) / 430;
    const y = (sceneY - 450) / 430;
    const depth = relief(x, y);
    const slopeX = relief(x + SLOPE_STEP, y) - depth;
    const slopeY = relief(x, y + SLOPE_STEP) - depth;

    // Each seventh contour line is stronger.
    const level = depth * LEVELS_PER_UNIT;
    const nearestLine = Math.round(level);
    const lineWeight = nearestLine % 7 ? 0.32 : 0.74;
    const lineWidth = Math.max(
      0.013,
      hypot(slopeX, slopeY) * 24 * lineWidthFactor,
    );
    const line =
      exp(-(((level - nearestLine) / lineWidth) ** 2)) *
      lineWeight *
      lineStrength;

    const fade = exp(-0.24 * x * x - 0.28 * y * y);
    return fade * (0.17 + 0.12 * depth + 21 * (slopeX + slopeY) + line);
  };
}
