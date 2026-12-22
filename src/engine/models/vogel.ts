import { TAU } from "../math.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, sqrt, PI } = Math;

const SEEDS = 5100;
const GOLDEN_ANGLE_FACTOR = 3 - sqrt(5);

export const vogel: DrawnModel = {
  name: "Vogel",
  description: "Golden angle",
  hue: 8,

  draw({ context, angleA, angleB, shift, ink }) {
    context.globalCompositeOperation = "source-over";
    for (let seed = SEEDS; seed > 0; seed--) {
      const t = seed * PI * GOLDEN_ANGLE_FACTOR + angleA;
      const r = sqrt(seed / SEEDS);
      const x = r * cos(t);
      const y = r * sin(t);
      const z = sqrt(1 - r * r);
      const light = Math.max(
        0,
        0.7 * z - 0.53 * x + 0.48 * y + 0.12 * sin(angleB + t),
      );
      const size = (4 + 2.7 * z) * (0.4 + 0.6 * light ** 0.4);
      context.fillStyle = ink(r, 0.085 + 0.69 * light, 0.94);
      context.beginPath();
      context.ellipse(
        719 + 526 * x,
        467 + 376 * y - 100 * z,
        size,
        size * 0.58,
        t + 0.5 + shift,
        0,
        TAU,
      );
      context.fill();
    }
  },
};
