import { TAU } from "../math.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, hypot } = Math;

const RINGS = 550;

type Point3D = [x: number, y: number, z: number];

/** The center line of the knot, turned by `turn` radians. */
function knotPoint(t: number, turn: number): Point3D {
  const x = sin(t) + 2 * sin(2 * t);
  const y = cos(t) - 2 * cos(2 * t);
  return [
    x * cos(turn) - y * sin(turn),
    y * cos(turn) + x * sin(turn),
    -sin(3 * t),
  ];
}

export const trefoil: DrawnModel = {
  name: "Trefoil",
  description: "Trefoil knot",
  hue: 18,

  draw({ context, angleB, shift, ink, drawCurve }) {
    context.globalCompositeOperation = "source-over";
    const knot = (t: number) => knotPoint(t, 0.42 + 0.42 * shift);
    const rings = Array.from({ length: RINGS }, (_, i) => (i * TAU) / RINGS);
    const farRingsFirst = rings.sort((s, t) => knot(s)[2] - knot(t)[2]);

    for (const t of farRingsFirst) {
      const [x, y, z] = knot(t);
      const [nextX, nextY, nextZ] = knot(t + 0.001);
      const dx = nextX - x;
      const dy = nextY - y;
      const dz = nextZ - z;
      const flatLength = hypot(dx, dy);
      const length = hypot(dx, dy, dz);
      const nearness = (1 + z) / 2;
      const style = {
        segments: 88,
        color: ink(0.5 + 0.5 * sin(t), 0.25 + 0.54 * nearness),
        lineWidth: 0.95,
        fill: ink(0.5, 0.038, 0.72),
      };
      drawCurve(style, (f) => {
        const u = TAU * f;
        const r = 0.54 + 0.09 * cos(3 * u + 6 * t + angleB);
        const p = (r * cos(u)) / flatLength;
        const q = (r * sin(u) * dz) / (flatLength * length);
        return [
          730 + 151 * (x + p * dy + q * dx),
          445 + 106 * (y - p * dx + q * dy),
        ];
      });
    }
  },
};
