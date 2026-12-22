import { sceneCenter } from "../frame.ts";
import { paintLevels, sampleField, type Field } from "../levels.ts";
import { TAU, type Random } from "../math.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, sqrt, exp } = Math;

const GRID_WIDTH = 420;
const GRID_HEIGHT = 250;
/** Scene units in one cell of the grid. */
const CELL_SIZE = 3.4;
const DROPS = 110;
const STEPS = 1550;
const FEED_RATE = 0.0367;
/** Feed rate plus kill rate. */
const REMOVAL_RATE = 0.0967;

export const gray: DrawnModel = {
  name: "Gray–Scott",
  description: "Reaction–diffusion",
  hue: 219,

  draw(scene) {
    const field = grayField(growPattern(scene.random));
    const rows = { from: 0, to: scene.height };
    paintLevels(scene, sampleField(scene, field, rows));
  },
};

function grayField(cells: Float32Array): Field {
  /** Bilinear interpolation between four cells. */
  function sample(x: number, y: number) {
    const column = Math.trunc(x);
    const row = Math.trunc(y);
    const i = row * GRID_WIDTH + column;
    const below = i + GRID_WIDTH;
    const a = x - column;
    const b = y - row;
    return (
      (1 - b) * ((1 - a) * cells[i] + a * cells[i + 1]) +
      b * ((1 - a) * cells[below] + a * cells[below + 1])
    );
  }

  return (sceneX, sceneY) => {
    const x = (sceneX - sceneCenter.x) / CELL_SIZE + GRID_WIDTH / 2;
    const y = (sceneY - sceneCenter.y) / CELL_SIZE + GRID_HEIGHT / 2;
    const isInside =
      x >= 0 && y >= 0 && x < GRID_WIDTH - 2 && y < GRID_HEIGHT - 2;
    if (!isInside) return 0.02;
    const value = sample(x, y);
    const slope = sample(x + 0.25, y + 0.25) - value;
    return (
      0.02 +
      1.45 * value +
      Math.max(0, 9 * slope) +
      0.25 * exp(-(((value - 0.15) * 35) ** 2))
    );
  };
}

/** Runs the reaction, and gives the amount of the second substance. */
function growPattern(random: Random): Float32Array {
  const size = GRID_WIDTH * GRID_HEIGHT;
  let u = new Float32Array(size).fill(1);
  let v = new Float32Array(size);
  let nextU = u.slice();
  let nextV = v.slice();
  for (let drop = 0; drop < DROPS; drop++) addDrop(u, v, random);
  for (let step = 0; step < STEPS; step++) {
    react(u, v, nextU, nextV);
    [u, nextU] = [nextU, u];
    [v, nextV] = [nextV, v];
  }
  return v;
}

function addDrop(u: Float32Array, v: Float32Array, random: Random) {
  const angle = random() * TAU;
  const r = sqrt(random());
  const centerX = Math.floor(186 + 121 * r * cos(angle));
  const centerY = Math.floor(125 + 65 * r * sin(angle));
  for (let dy = -5; dy <= 5; dy++) {
    for (let dx = -5; dx <= 5; dx++) {
      if (dx * dx + dy * dy >= 25) continue;
      const i = (centerY + dy) * GRID_WIDTH + centerX + dx;
      u[i] = 0.5;
      v[i] = 0.29;
    }
  }
}

/** Calculates one step of the Gray–Scott equations. The edge does not change. */
function react(
  u: Float32Array,
  v: Float32Array,
  nextU: Float32Array,
  nextV: Float32Array,
) {
  const w = GRID_WIDTH;
  for (let row = 1; row < GRID_HEIGHT - 1; row++) {
    for (let i = row * w + 1; i < (row + 1) * w - 1; i++) {
      const a = u[i];
      const b = v[i];
      const reaction = a * b * b;
      const spreadA = u[i - 1] + u[i + 1] + u[i - w] + u[i + w] - 4 * a;
      const spreadB = v[i - 1] + v[i + 1] + v[i - w] + v[i + w] - 4 * b;
      nextU[i] = a + 0.16 * spreadA - reaction + FEED_RATE * (1 - a);
      nextV[i] = b + 0.08 * spreadB + reaction - REMOVAL_RATE * b;
    }
  }
}
