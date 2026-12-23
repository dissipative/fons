import { TAU } from "../math.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos } = Math;

export const hopf: DrawnModel = {
  name: "Hopf",
  description: "Hopf fibration",
  hue: 258,
  hasLines: true,
  parameters: [
    { name: "lobes", label: "Lobes", min: 0, max: 8, step: 1, normal: 3 },
    {
      name: "fibers",
      label: "Fibers",
      min: 40,
      max: 600,
      step: 20,
      normal: 220,
    },
  ],

  draw({ context, angleA, angleB, parameters, ink, drawCurve }) {
    const { lobes, fibers } = parameters;
    context.translate(740, 450);
    context.rotate(0.5 * sin(angleB));
    for (let fiber = 0; fiber < fibers; fiber++) {
      const t = (fiber * TAU) / fibers;
      const beta = 0.64 + 0.16 * cos(lobes * t + angleA);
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
