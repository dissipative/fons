import type { Rgb } from "../colors.ts";
import { differenceFromOriginal, type Frame } from "../frame.ts";
import { reserveResults, type Kernel } from "../kernel.ts";
import {
  brightnessColor,
  joinRows,
  sampleLevels,
  toLevel,
  type Levels,
  type JobRange,
} from "../levels.ts";
import type { Scene } from "../scene.ts";
import { percentParameter } from "../parameters.ts";
import type { ParallelModel } from "./model.ts";

const { sin, cos, exp, floor, hypot } = Math;

const SLOPE_STEP = 0.002;
/** In scene units. The line of a small image is wider and weaker. */
const LINE_WIDTH = 0.29;

// A level holds three values: bits 0 to 7 are the shade of the relief, bits 8
// to 14 are the strength of the contour line, and bit 15 marks a major line.
/** Steps for a shade of 1. The lightest relief has a shade of about 1.6. */
const SHADE_STEPS = 150;
const MAX_SHADE = 255;
const LINE_STEPS = 127;

export const bathymetry: ParallelModel = {
  name: "Bathymetry",
  description: "Relief contours",
  hue: 231,
  hidesBackground: true,
  hasLines: true,
  parameters: [
    {
      name: "contours",
      label: "Contours",
      min: 4,
      max: 50,
      step: 1,
      normal: 21,
    },
    percentParameter("folds", "Folds", [0, 400]),
  ],

  countUnits: ({ height }) => height,
  compute: (frame, rows, kernel) =>
    kernel
      ? computeWithKernel(frame, rows, kernel)
      : sampleLevels(frame, bathymetryLevels(frame), rows),
  merge: joinRows,
  levelColor,
};

function levelColor(scene: Scene, level: number): Rgb {
  const shade = (level & 255) / SHADE_STEPS;
  const line = ((level >> 8) & 127) / LINE_STEPS;
  const isMajor = level >> 15 === 1;
  if (scene.palette !== "dark") {
    const brightness = 0.35 * shade + (isMajor ? 0.74 : 0.32) * line;
    return brightnessColor(scene, toLevel(brightness));
  }
  // The colors of the original image. The canvas limits them to 255.
  const [red, green, blue] = isMajor ? [169, 181, 157] : [40, 57, 76];
  return scene.adjust([
    floor(7 + 62 * shade + red * line),
    floor(10 + 58 * shade + green * line),
    floor(28 + 126 * shade + blue * line),
  ]);
}

function computeWithKernel(
  frame: Frame,
  rows: JobRange,
  kernel: Kernel,
): Levels {
  const { width, height, scale, rotation, lineWeight, parameters } = frame;
  const { angleA, angleB } = differenceFromOriginal(frame);
  const { from, to } = rows;
  const results = reserveResults(kernel, width * (to - from));
  const lineWidth = LINE_WIDTH * lineWeight;
  kernel.bathymetry(
    width,
    height,
    from,
    to,
    scale,
    rotation.cos,
    rotation.sin,
    angleA,
    angleB,
    lineWidth,
    parameters.contours,
    foldStrength(frame),
  );
  return results.slice();
}

function foldStrength({ parameters }: Frame) {
  return 0.26 * (parameters.folds / 100);
}

/** `bathymetry` in assembly/kernel.ts has the same formula. */
function bathymetryLevels(frame: Frame) {
  const { angleA, angleB } = differenceFromOriginal(frame);
  const { contours } = frame.parameters;
  const folds = foldStrength(frame);
  const width = LINE_WIDTH * frame.lineWeight;
  // In a small image the lines are wider and weaker, so the balance stays.
  const lineStrength = Math.min(1, (frame.scale * width) / 0.55);
  const lineWidthFactor =
    ((contours * 500) / 430) * Math.max(width, 0.55 / frame.scale);

  function relief(x: number, y: number) {
    const u =
      x +
      0.57 * y +
      folds * sin(2.7 * y + 1.6 * x + angleA) +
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

  return (sceneX: number, sceneY: number) => {
    // The original samples the corner of a pixel, which adds 0.16 units.
    const x = (sceneX - 680.16) / 430;
    const y = (sceneY - 450.16) / 430;
    const depth = relief(x, y);
    const slopeX = relief(x + SLOPE_STEP, y) - depth;
    const slopeY = relief(x, y + SLOPE_STEP) - depth;
    const fade = exp(-0.25 * x * x - 0.28 * y * y);
    const light = 0.47 + 0.34 * depth + 70.2 * (slopeX + slopeY);
    const shade = fade * Math.max(0.02, light);

    const contour = depth * contours;
    const nearestLine = Math.round(contour);
    const lineWidth = Math.max(0.015, hypot(slopeX, slopeY) * lineWidthFactor);
    const line =
      exp(-(((contour - nearestLine) / lineWidth) ** 2)) * fade * lineStrength;

    // Each seventh line is a major line.
    return (
      Math.min(MAX_SHADE, Math.round(shade * SHADE_STEPS)) +
      256 * Math.round(line * LINE_STEPS) +
      (nearestLine % 7 ? 0 : 32768)
    );
  };
}
