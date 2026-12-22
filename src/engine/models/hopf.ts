import { TAU } from "../math.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos } = Math;

const FIBERS = 220;

export const hopf: DrawnModel = {
  name: "Hopf",
  description: "Hopf fibration",
  hue: 258,
  hasLines: true,

  draw({ context, angleA, angleB, ink, drawCurve }) {
    context.translate(740, 450);
    context.rotate(0.5 * sin(angleB));
    for (let fiber = 0; fiber < FIBERS; fiber++) {
      const t = (fiber * TAU) / FIBERS;
      const beta = 0.64 + 0.16 * cos(3 * t + angleA);
      const isStrong = fiber % 9 === 0;
      const style = {
        segments: 380,
        color: ink(0.5 + 0.5 * sin(t), 0.64, isStrong ? 0.9 : 0.41),
        lineWidth: isStrong ? 1 : 0.55,
      };
      drawCurve(style, (f) => {
        const q = f * TAU;
        const x = cos(beta) * cos(q);
        const y = cos(beta) * sin(q);
        const z = sin(beta) * cos(q + t);
        // Stereographic projection of the 3-sphere, then a fixed rotation.
        const k = 184 / (1 - sin(beta) * sin(q + t));
        return [k * (0.8 * x + 0.6 * z), k * (0.48 * x + 0.6 * y - 0.64 * z)];
      });
    }
  },
};
