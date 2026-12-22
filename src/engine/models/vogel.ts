import { toCss, type Colors } from "../colors.ts";
import { differenceFromOriginal } from "../frame.ts";
import { TAU } from "../math.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, sqrt, PI } = Math;

const DOTS = 4900;
const GOLDEN_ANGLE_FACTOR = 3 - sqrt(5);

/** The colors of the original image, from wine red to gold. */
function darkColor({ adjust }: Colors, light: number) {
  return toCss(
    adjust([
      93 + 188 * light - 27 * light ** 2,
      25 + 41 * light + 118 * light ** 2,
      41 + 90 * light - 10 * light ** 2,
    ]),
    0.91,
  );
}

export const vogel: DrawnModel = {
  name: "Vogel",
  description: "Golden angle",
  hue: 8,
  darkBackground: {
    color: [17, 11, 20],
    glows: [
      { x: 570, y: 480, radius: 660, color: [106, 36, 54], opacity: 0.52 },
    ],
  },

  draw(scene) {
    const { context, palette, ink, adjust } = scene;
    const { angleA, angleB, shift } = differenceFromOriginal(scene);
    const isDark = palette === "dark";
    context.globalCompositeOperation = "source-over";
    context.lineWidth = 0.6;
    for (let dot = DOTS - 1; dot >= 0; dot--) {
      const t = dot * PI * GOLDEN_ANGLE_FACTOR + angleA;
      const r = sqrt(dot / DOTS);
      const x = r * cos(t);
      const y = r * sin(t);
      const z = sqrt(1 - r * r);
      const ripple = 0.12 * sin(angleB) * sin(t);
      const light = Math.max(0, 0.7 * z - 0.52 * x + 0.48 * y + ripple);
      const size = (3.9 + 2.5 * z) * (0.4 + 0.6 * light ** 0.4);
      context.fillStyle = isDark
        ? darkColor(scene, light)
        : ink(r, 0.085 + 0.69 * light, 0.94);
      context.beginPath();
      context.ellipse(
        640 + 510 * x,
        464 - 372 * y - 105 * z,
        size,
        size * 0.61,
        -(t + 0.46 + shift),
        0,
        TAU,
      );
      context.fill();
      if (!isDark) continue;
      context.strokeStyle = toCss(adjust([255, 218, 147]), 0.68 * light);
      context.stroke();
    }
  },
};
