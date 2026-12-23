import { sceneCenter } from "../frame.ts";
import type { Point, Scene } from "../scene.ts";
import { percentParameter } from "../parameters.ts";
import type { DrawnModel } from "./model.ts";

const { sin, cos, exp, hypot, PI } = Math;

const ROWS = 110;
const COLUMN_SPACING = 24.248;
const ROW_SPACING = 11.55;

interface Face {
  corners: Point[];
  light: number;
  /** How much of the light this face gets. */
  exposure: number;
}

function drawFace(scene: Scene, { corners, light, exposure }: Face) {
  const { context, lineWeight, ink } = scene;
  context.beginPath();
  for (const [x, y] of corners) context.lineTo(x, y);
  context.closePath();
  context.fillStyle = ink(light, 0.023 + exposure * light);
  context.fill();
  context.strokeStyle = ink(0.5, 0.01, 0.65);
  context.lineWidth = 0.45 * lineWeight;
  context.stroke();
}

/** The sum of three circular waves. */
function waveHeight(scene: Scene, x: number, y: number) {
  const { angleA, angleB, parameters } = scene;
  const wavelength = parameters.wavelength / 100;
  const wave = (centerX: number, centerY: number, length: number) => {
    const distance = hypot(x - centerX, (y - centerY) * 1.5);
    return cos(distance / (length * wavelength)) * exp(-distance / 530);
  };
  return (
    0.49 * wave(540 + 130 * sin(angleA), 510, 39) +
    0.38 * wave(1010, 310 + 100 * cos(angleB), 44) +
    0.29 * wave(770, 760, 32)
  );
}

/** Draws a column with six sides. Only two sides and the top are visible. */
function drawColumn(scene: Scene, x: number, y: number) {
  const wave = waveHeight(scene, x, y);
  const fade = exp(-(((x - 720) / 770) ** 2 + ((y - 470) / 480) ** 2));
  const height = (wave + 0.82) * (1.51 * scene.parameters.height) * fade;
  const light = Math.max(0, Math.min(1, (wave + 0.54) * fade));
  const top = Array.from({ length: 6 }, (_, corner): Point => {
    const angle = (corner * PI) / 3;
    return [x + 14 * sin(angle), y - height + 7.7 * cos(angle)];
  });
  const drawSide = (corner: number, exposure: number) => {
    const [startX, startY] = top[corner];
    const [endX, endY] = top[(corner + 1) % 6];
    const corners: Point[] = [
      [startX, startY],
      [endX, endY],
      [endX, endY + height + 1],
      [startX, startY + height + 1],
    ];
    drawFace(scene, { corners, light, exposure });
  };
  drawSide(5, 0.37);
  drawSide(0, 0.18);
  drawFace(scene, { corners: top, light, exposure: 0.91 });
}

export const interference: DrawnModel = {
  name: "Interference",
  description: "Lattice interference",
  hue: 179,
  hidesBackground: true,
  hasLines: true,
  parameters: [
    percentParameter("wavelength", "Wavelength", [30, 400]),
    percentParameter("height", "Height", [0, 300]),
  ],

  draw(scene) {
    const { context, zoom, rotation, visibleWidth, visibleHeight } = scene;
    context.globalCompositeOperation = "source-over";
    // Two more columns on each side cover the edge of the image.
    const reach = Math.ceil(visibleWidth / 2 / COLUMN_SPACING) + 2;
    // A smaller or turned image shows a larger part of the scene above and below.
    const moreRows =
      zoom < 1 || rotation.angle !== 0
        ? Math.max(0, Math.ceil((visibleHeight - 900) / 2 / ROW_SPACING))
        : 0;
    for (let row = -moreRows; row < ROWS + moreRows; row++) {
      const rowShift = Math.abs(row % 2) * (COLUMN_SPACING / 2);
      for (let i = -reach; i < reach; i++) {
        const x = sceneCenter.x + i * COLUMN_SPACING + rowShift;
        drawColumn(scene, x, row * ROW_SPACING - 40);
      }
    }
  },
};
