import { TAU } from "../math.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, exp, log } = Math;

const ARCS = 2200;
const INNER_RADIUS = 125;

export const accretion: DrawnModel = {
  name: "Accretion",
  description: "Spiral disk",
  hue: 26,
  hasLines: true,

  draw({ context, random, angleA, shift, ink, drawCurve }) {
    context.translate(755, 450);
    context.rotate(-0.26 + shift * 0.36);
    for (let arc = 0; arc < ARCS; arc++) {
      const f = arc / ARCS;
      const radius = INNER_RADIUS + 565 * f ** 1.7;
      const start = TAU * random();
      const light = random();
      const style = {
        segments: 100,
        color: ink(
          f,
          0.35 + 0.4 * light,
          (0.08 + 0.48 * light * light) * (1 - f * f),
        ),
        lineWidth: 0.26 + 0.65 * light,
      };
      drawCurve(style, (q) => {
        const t = start + q * (0.2 + 1.3 * (1 - f));
        const p = t - (3.2 + shift) * log(radius / INNER_RADIUS) + angleA;
        const r =
          radius + f * (35 * sin(2 * p) + 14 * cos(5 * p) + 6 * sin(11 * p));
        const tilt = 0.28 + 0.3 * exp(-f * 5);
        return [
          r * cos(t),
          r * sin(t) * tilt + f * f * 78 * cos(2 * t + f * 4),
        ];
      });
    }
  },
};
