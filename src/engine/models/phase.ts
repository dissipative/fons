import { toCss, type Colors } from "../colors.ts";
import { differenceFromOriginal, sceneCenter } from "../frame.ts";
import { percentParameter } from "../parameters.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, exp } = Math;

/** The colors of the original image. */
function darkColor({ adjust }: Colors, t: number, isStrong: boolean) {
  if (isStrong) return toCss(adjust([202, 255, 234]), 0.69);
  return toCss(adjust(t < 135 / 260 ? [55, 189, 179] : [104, 255, 175]), 0.39);
}

export const phase: DrawnModel = {
  name: "Phase",
  description: "Wave interference",
  hue: 165,
  hasLines: true,
  parameters: [
    { name: "lines", label: "Lines", min: 40, max: 600, step: 20, normal: 260 },
    percentParameter("waves", "Waves", [30, 300]),
  ],
  darkBackground: {
    color: [2, 13, 19],
    glows: [
      { x: 540, y: 430, radius: 610, color: [7, 89, 84], opacity: 0.42 },
      { x: 1160, y: 690, radius: 520, color: [22, 53, 87], opacity: 0.38 },
    ],
  },

  draw(scene) {
    const { visibleWidth, palette, parameters, ink, drawCurve } = scene;
    const { lines } = parameters;
    const frequency = 7.9 * (parameters.waves / 100);
    const { angleA, angleB, shift } = differenceFromOriginal(scene);
    for (let line = 0; line <= lines; line++) {
      const t = line / lines;
      const u = t - 0.5;
      const isStrong = line % 19 === 0;
      const paletteColor = isStrong ? ink(t, 0.8, 0.84) : ink(t, 0.55, 0.4);
      const isDark = palette === "dark";
      const style = {
        segments: 900,
        color: isDark ? darkColor(scene, t, isStrong) : paletteColor,
        lineWidth: isStrong ? 0.88 : 0.43,
      };
      drawCurve(style, (f) => {
        const x = sceneCenter.x + visibleWidth * (f - 0.5) * 1.01;
        const z = x / 1600;
        const wave =
          z * (frequency + shift) - 1.6 + t * 3.5 + 0.55 * sin(angleA);
        const y =
          520 -
          110 * sin(z * 5.2 - 0.4 + 0.5 * sin(angleB)) -
          u * 190 * cos(z * 5.4) -
          exp(-(((z - 0.39) / 0.31) ** 2)) *
            (215 * sin(wave) + 92 * cos(wave * 1.6 + u * 2.7)) -
          42 * sin(z * 11 + t * 4 + angleB);
        return [x, y];
      });
    }
  },
};
