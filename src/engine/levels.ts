import { sceneCenter, type Frame } from "./frame.ts";
import type { Scene } from "./scene.ts";

/** The levels of some rows, or for Clifford the number of hits of each pixel. */
export type JobResult = Uint16Array<ArrayBuffer>;

/** The brightness of each pixel, 0 to 1023, row by row before the portrait turn. */
export type Levels = Uint16Array<ArrayBuffer>;

/** Gives the brightness, 0 to 1, of a point in scene units. */
export type Field = (x: number, y: number) => number;

/** A range of rows, or of other units. `to` is not part of the range. */
export interface JobRange {
  from: number;
  to: number;
}

const MAX_LEVEL = 1023;

export function toLevel(brightness: number): number {
  const level = Math.round(brightness * MAX_LEVEL);
  return Math.min(MAX_LEVEL, Math.max(0, level));
}

export function sampleField(
  frame: Frame,
  field: Field,
  rows: JobRange,
): Levels {
  const { width, height, scale } = frame;
  const levels = new Uint16Array(width * (rows.to - rows.from));
  let index = 0;
  for (let row = rows.from; row < rows.to; row++) {
    const y = sceneCenter.y + (row + 0.5 - height / 2) / scale;
    for (let column = 0; column < width; column++) {
      const x = sceneCenter.x + (column + 0.5 - width / 2) / scale;
      levels[index++] = toLevel(field(x, y));
    }
  }
  return levels;
}

export function joinRows(parts: Levels[]): Levels {
  if (parts.length === 1) return parts[0];
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const levels = new Uint16Array(length);
  let start = 0;
  for (const part of parts) {
    levels.set(part, start);
    start += part.length;
  }
  return levels;
}

/** Colors each pixel from its level. */
export function paintLevels(scene: Scene, levels: Levels) {
  const { context, image, isPortrait, width, height, rgb } = scene;
  const colors = Array.from({ length: MAX_LEVEL + 1 }, (_, level) =>
    rgb(level / MAX_LEVEL, 0.016 + (0.9 * level) / MAX_LEVEL),
  );
  const imageData = context.createImageData(image.width, image.height);
  const { data } = imageData;
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const pixel = isPortrait
        ? column * image.width + height - 1 - row
        : row * image.width + column;
      const [red, green, blue] = colors[levels[row * width + column]];
      data[4 * pixel] = red;
      data[4 * pixel + 1] = green;
      data[4 * pixel + 2] = blue;
      data[4 * pixel + 3] = 255;
    }
  }
  context.putImageData(imageData, 0, 0);
}
