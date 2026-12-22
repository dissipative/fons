import { TAU } from "../math.ts";
import type { DrawnModel } from "./model.ts";

const { sin, tan, sinh, tanh, abs, PI } = Math;

export const bipolar: DrawnModel = {
  name: "Bipolar",
  description: "Bipolar grid",
  hue: 188,

  draw({ context, angleA, shift, ink }) {
    function drawCircle(x: number, y: number, radius: number) {
      context.beginPath();
      context.arc(x, y, radius, 0, TAU);
      context.stroke();
    }

    context.translate(775, 450);
    context.rotate(-0.23 + shift * 0.8);
    const focus = 267 + 40 * sin(angleA);

    // Circles through both foci.
    for (let i = 1; i < 140; i++) {
      const t = (i * PI) / 140;
      const isStrong = i % 7 === 0;
      context.strokeStyle = ink(i / 280, 0.59, isStrong ? 0.82 : 0.36);
      context.lineWidth = isStrong ? 1 : 0.5;
      drawCircle(0, focus / tan(t), focus / sin(t));
    }

    // Circles around each focus. Number 0 is a straight line, so it is not here.
    for (let i = -99; i <= 99; i++) {
      if (i === 0) continue;
      const t = i * 0.041;
      const isStrong = i % 6 === 0;
      context.strokeStyle = ink(
        0.5 + abs(i) / 200,
        0.6,
        isStrong ? 0.79 : 0.28,
      );
      context.lineWidth = isStrong ? 1 : 0.5;
      drawCircle(focus / tanh(t), 0, abs(focus / sinh(t)));
    }
  },
};
