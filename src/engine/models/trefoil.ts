import { toCss, type Colors } from "../colors.ts";
import { differenceFromOriginal } from "../frame.ts";
import { TAU } from "../math.ts";
import { percentParameter } from "../parameters.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, hypot } = Math;

/** For three loops. */
const RINGS = 570;

type Point3D = [x: number, y: number, z: number];

/** The center line of the knot, turned by `turn` radians. */
function knotPoint(t: number, turn: number, loops: number): Point3D {
  const x = sin(t) + 2 * sin((loops - 1) * t);
  const y = cos(t) - 2 * cos((loops - 1) * t);
  return [
    x * cos(turn) - y * sin(turn),
    y * cos(turn) + x * sin(turn),
    -sin(loops * t),
  ];
}

/**
 * The colors of the original image: dark red for far rings, peach for near
 * rings. Between them, a color is up to 5 levels away from the original.
 */
function darkColor({ adjust }: Colors, nearness: number) {
  return toCss(
    adjust([201 + 54 * nearness, 58 + 138 * nearness, 40 + 101 * nearness]),
    0.42 + 0.56 * nearness,
  );
}

export const trefoil: DrawnModel = {
  name: "Trefoil",
  description: "Trefoil knot",
  hue: 18,
  hasLines: true,
  parameters: [
    { name: "loops", label: "Loops", min: 2, max: 7, step: 1, normal: 3 },
    percentParameter("tube", "Tube", [25, 170], 5),
  ],
  darkBackground: {
    color: [16, 11, 17],
    glows: [
      { x: 660, y: 440, radius: 670, color: [102, 35, 38], opacity: 0.5 },
    ],
  },

  draw(scene) {
    const { context, palette, parameters, ink, adjust, drawCurve } = scene;
    const { loops } = parameters;
    const tube = parameters.tube / 100;
    const { angleB, shift } = differenceFromOriginal(scene);
    const isDark = palette === "dark";
    context.globalCompositeOperation = "source-over";
    const knot = (t: number) => knotPoint(t, 0.4735 + 0.42 * shift, loops);
    // A knot with more loops is longer.
    const length = Math.round((RINGS * (loops - 1)) / 2);
    const rings = Array.from({ length }, (_, i) => (i * TAU) / length);
    const farRingsFirst = rings.sort((s, t) => knot(s)[2] - knot(t)[2]);

    for (const t of farRingsFirst) {
      const [x, y, z] = knot(t);
      const [startX, startY, startZ] = knot(t - 0.001);
      const [endX, endY, endZ] = knot(t + 0.001);
      const dx = endX - startX;
      const dy = endY - startY;
      const dz = endZ - startZ;
      const flatLength = hypot(dx, dy);
      const length = hypot(dx, dy, dz);
      const nearness = (1 + z) / 2;
      const style = {
        segments: 128,
        color: isDark
          ? darkColor(scene, nearness)
          : ink(0.5 + 0.5 * sin(t), 0.25 + 0.54 * nearness),
        lineWidth: 0.82,
        fill: isDark
          ? toCss(adjust([25, 11, 19]), 0.63)
          : ink(0.5, 0.038, 0.72),
      };
      drawCurve(style, (f) => {
        const u = TAU * f;
        const r = tube * (0.56 + 0.08 * cos(3 * u + 6 * t + angleB));
        const p = (r * cos(u)) / flatLength;
        const q = (r * sin(u) * dz) / (flatLength * length);
        return [
          660 + 153 * (x + p * dy + q * dx),
          435 - 113 * (y - p * dx + q * dy),
        ];
      });
    }
  },
};
