import { sceneCenter } from "../frame.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, exp } = Math;

const LINES = 250;

export const phase: DrawnModel = {
  name: "Phase",
  description: "Wave interference",
  hue: 165,

  draw({ visibleWidth, angleA, angleB, shift, ink, drawCurve }) {
    for (let line = 0; line <= LINES; line++) {
      const t = line / LINES;
      const u = t - 0.5;
      const isStrong = line % 18 === 0;
      const style = {
        segments: 900,
        color: isStrong ? ink(t, 0.8, 0.84) : ink(t, 0.55, 0.4),
        lineWidth: isStrong ? 1.08 : 0.53,
      };
      drawCurve(style, (f) => {
        const x = sceneCenter.x + visibleWidth * (f - 0.5) * 1.01;
        const z = x / 1600;
        const wave = z * (7.9 + shift) - 1.6 + t * 3.5 + 0.55 * sin(angleA);
        const y =
          468 -
          110 * sin(z * 5.2 - 0.4 + 0.5 * cos(angleB)) -
          u * 190 * cos(z * 5.4) -
          exp(-(((z - 0.42) / 0.31) ** 2)) *
            (209 * sin(wave) + 91 * cos(wave * 1.6 + u * 2.7)) +
          42 * sin(z * 11 + t * 4 + angleB);
        return [x, y];
      });
    }
  },
};
