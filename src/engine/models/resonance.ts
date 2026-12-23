import { TAU } from "../math.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, sqrt, abs, exp, PI } = Math;

const GRAINS = 620000;
const RADIUS_STEPS = 900;
const INTEGRAL_STEPS = 96;

/** The place near ring number `rings`, where the function J_n is zero. */
function edgeOf(n: number, rings: number) {
  const edge = (rings + n / 2 - 0.25) * PI;
  // This is good enough for up to 16 rays, which a seed can give. For more rays
  // there is one more ring before this edge, so the next term is necessary.
  return n > 8 ? edge - (4 * n * n - 1) / (8 * edge) : edge;
}

/** Values of the Bessel function J_n along the radius, up to the edge. */
export function besselTable(n: number, rings: number): number[] {
  const edge = edgeOf(n, rings);
  return Array.from({ length: RADIUS_STEPS + 1 }, (_, i) => {
    const r = (edge * i) / RADIUS_STEPS;
    let sum = 0;
    for (let step = 0; step < INTEGRAL_STEPS; step++) {
      const t = ((step + 0.5) * PI) / INTEGRAL_STEPS;
      sum += cos(n * t - r * sin(t));
    }
    return sum / INTEGRAL_STEPS;
  });
}

export const resonance: DrawnModel = {
  name: "Resonance",
  description: "Circular membrane modes",
  hue: 159,
  parameters: [
    {
      name: "rays",
      label: "Rays",
      min: 2,
      max: 32,
      step: 2,
      normal: (seed) => 8 + 2 * (seed % 5),
    },
    {
      name: "rings",
      label: "Rings",
      min: 1,
      max: 14,
      step: 1,
      normal: (seed) => 5 + (seed % 3),
    },
  ],

  draw({ context, random, angleA, parameters, ink }) {
    const { rays, rings } = parameters;
    // Each still line through the center gives two rays.
    const n = rays / 2;
    const bessel = besselTable(n, rings);
    const grainColors = Array.from({ length: 100 }, (_, i) =>
      ink(0.35 + (0.6 * i) / 99, 0.7, 0.02 + (0.8 * i) / 99),
    );

    // Grains of sand are bright where the membrane does not move.
    for (let grain = 0; grain < GRAINS; grain++) {
      const t = TAU * random();
      const r = sqrt(random());
      const position = r * RADIUS_STEPS;
      const i = Math.floor(position);
      const height = bessel[i] + (position - i) * (bessel[i + 1] - bessel[i]);
      const movement = abs(height * sin(t * n + angleA));
      context.fillStyle = grainColors[Math.floor(99 * exp(-movement * 104))];
      const size = 0.4 + 1.18 * random();
      const x = 733 + 400 * r * cos(t);
      const y = 450 + 400 * r * sin(t);
      context.fillRect(x, y, size, size);
    }
  },
};
