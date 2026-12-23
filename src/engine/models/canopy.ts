import { TAU } from "../math.ts";
import type { Scene } from "../scene.ts";
import { percentParameter } from "../parameters.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, PI } = Math;

const LAST_LEVEL = 13;

interface Branch {
  x: number;
  y: number;
  angle: number;
  length: number;
  level: number;
}

function drawBranch(scene: Scene, branch: Branch) {
  const { random, parameters, ink, drawCurve } = scene;
  const { x, y, angle, length, level } = branch;
  const endX = x + length * cos(angle);
  const endY = y + length * sin(angle);
  const style = {
    segments: 1,
    color: ink(level / LAST_LEVEL, 0.28 + (0.5 * level) / LAST_LEVEL, 0.88),
    lineWidth: 0.53 + 9 * 0.72 ** level,
  };
  drawCurve(style, (f) => [x + f * (endX - x), y + f * (endY - y)]);
  if (level === LAST_LEVEL) return drawLeaf(scene, endX, endY);

  const spread = parameters.spread / 100;
  const growth = 0.695 * (parameters.growth / 100);
  for (const side of [-spread, spread]) {
    const turned =
      angle + side * (0.13 + 0.46 * random()) + 0.09 * (random() - 0.5);
    drawBranch(scene, {
      x: endX,
      y: endY,
      // Each branch bends a little to the vertical.
      angle: turned * 0.92 - (0.08 * PI) / 2,
      length: length * (growth + 0.16 * random()),
      level: level + 1,
    });
  }
}

function drawLeaf({ context, ink }: Scene, x: number, y: number) {
  context.fillStyle = ink(0.87, 0.83, 0.7);
  context.beginPath();
  context.arc(x, y, 1.45, 0, TAU);
  context.fill();
}

export const canopy: DrawnModel = {
  name: "Canopy",
  description: "Branching",
  hue: 143,
  hasLines: true,
  parameters: [
    percentParameter("spread", "Spread", [30, 250]),
    percentParameter("growth", "Growth", [80, 105], 1),
  ],

  draw(scene) {
    const { context } = scene;
    context.lineCap = "round";
    context.translate(730, 860);
    context.scale(1.6, 1);
    drawBranch(scene, { x: 0, y: 0, angle: -PI / 2, length: 155, level: 0 });
  },
};
