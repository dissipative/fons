import type { Frame } from "../frame.ts";
import { joinRows, sampleField, type Field } from "../levels.ts";
import type { ParallelModel } from "./model.ts";

const { sin, cos, sqrt, log } = Math;

const MAX_STEPS = 125;

export const julia: ParallelModel = {
  name: "Julia",
  description: "Julia set",
  hue: 350,

  countUnits: (height) => height,
  compute: (frame, rows) => sampleField(frame, juliaField(frame), rows),
  merge: joinRows,
};

function juliaField({ angleA, angleB }: Frame): Field {
  const cx = -0.8 + 0.008 * sin(angleA);
  const cy = 0.156 + 0.011 * cos(angleB);
  return (sceneX, sceneY) => {
    let x = (sceneX - 778) / 410;
    let y = (sceneY - 450) / 410;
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
    if (step === MAX_STEPS) return 0.73;
    const distance =
      205 *
      sqrt(squaredRadius / Math.max(1e-60, squaredDerivative)) *
      log(squaredRadius);
    return 0.93 / (1 + (distance / 2) ** 0.58);
  };
}
