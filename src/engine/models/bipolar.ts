import { toCss } from "../colors.ts";
import { differenceFromOriginal } from "../frame.ts";
import type { DrawingContext } from "../scene.ts";
import type { DrawnModel } from "./model.ts";

const { sin, tan, sinh, tanh, abs, PI } = Math;

export const bipolar: DrawnModel = {
  name: "Bipolar",
  description: "Bipolar grid",
  hue: 188,
  hasLines: true,
  darkBackground: {
    color: [4, 14, 16],
    glows: [
      { x: 465, y: 375, radius: 530, color: [6, 109, 99], opacity: 0.48 },
      { x: 966, y: 511, radius: 490, color: [20, 58, 94], opacity: 0.58 },
    ],
  },

  draw(scene) {
    const { context, palette, lineWeight, ink, adjust } = scene;
    const { angleA, shift } = differenceFromOriginal(scene);
    const isDark = palette === "dark";
    context.translate(715, 450);
    context.rotate(0.27 + shift * 0.8);
    const focus = 265 + 40 * sin(angleA);

    // Circles through both foci.
    for (let i = 1; i < 140; i++) {
      const t = (i * PI) / 140;
      const isStrong = i % 7 === 0;
      context.strokeStyle = isDark
        ? toCss(adjust([101, 239, 189]), isStrong ? 0.79 : 0.31)
        : ink(i / 280, 0.59, isStrong ? 0.82 : 0.36);
      context.lineWidth = lineWeight * (isStrong ? 1 : 0.48);
      drawCircle(context, 0, focus / tan(t), focus / sin(t));
    }

    // Circles around each focus. Number 0 is a straight line, so it is not here.
    for (let i = -99; i <= 99; i++) {
      if (i === 0) continue;
      const t = i * 0.041;
      const isStrong = i % 6 === 0;
      context.strokeStyle = isDark
        ? toCss(adjust([116, 188, 255]), isStrong ? 0.66 : 0.23)
        : ink(0.5 + abs(i) / 200, 0.6, isStrong ? 0.79 : 0.28);
      context.lineWidth = lineWeight * (isStrong ? 0.88 : 0.46);
      drawCircle(context, focus / tanh(t), 0, abs(focus / sinh(t)));
    }
  },
};

/**
 * Draws four Bézier curves, as the program of the original image did. The
 * largest circles are up to 3 units away from the result of `arc`.
 */
function drawCircle(
  context: DrawingContext,
  x: number,
  y: number,
  radius: number,
) {
  const handle = 0.5522847498 * radius;
  context.beginPath();
  context.moveTo(x + radius, y);
  for (const [cos, sin] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    // A quarter of the circle, from the direction (cos, sin) to (-sin, cos).
    context.bezierCurveTo(
      x + radius * cos - handle * sin,
      y + radius * sin + handle * cos,
      x - radius * sin + handle * cos,
      y + radius * cos + handle * sin,
      x - radius * sin,
      y + radius * cos,
    );
  }
  context.closePath();
  context.stroke();
}
