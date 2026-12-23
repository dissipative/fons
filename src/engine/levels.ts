import type { Rgb } from "./colors.ts";
import { sceneCenter, type Frame } from "./frame.ts";
import { fadeBackground, HALO_CONTRAST, type Scene } from "./scene.ts";

/** The levels of some rows, or for Clifford the number of hits of each pixel. */
export type JobResult = Uint16Array<ArrayBuffer>;

/**
 * One value for each pixel, row by row before the portrait turn. Only the
 * `levelColor` of the model knows its meaning.
 */
export type Levels = Uint16Array<ArrayBuffer>;

/** A range of rows, or of other units. `to` is not part of the range. */
export interface JobRange {
  from: number;
  to: number;
}

const MAX_LEVEL = 1023;
/** The number of values that a 16-bit level can have. */
const LEVEL_VALUES = 65536;

export function toLevel(brightness: number): number {
  const level = Math.round(brightness * MAX_LEVEL);
  return Math.min(MAX_LEVEL, Math.max(0, level));
}

/** Calculates the level of each pixel from its point in scene units. */
export function sampleLevels(
  frame: Frame,
  levelAt: (x: number, y: number) => number,
  rows: JobRange,
): Levels {
  const { width, height, scale } = frame;
  const levels = new Uint16Array(width * (rows.to - rows.from));
  let index = 0;
  for (let row = rows.from; row < rows.to; row++) {
    const y = sceneCenter.y + (row + 0.5 - height / 2) / scale;
    for (let column = 0; column < width; column++) {
      const x = sceneCenter.x + (column + 0.5 - width / 2) / scale;
      levels[index++] = levelAt(x, y);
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

/** The color of a brightness level in the palette of the scene. */
export function brightnessColor({ rgb }: Scene, level: number): Rgb {
  return rgb(level / MAX_LEVEL, 0.016 + (0.9 * level) / MAX_LEVEL);
}

/** Light behind the image. It is strongest at the center, in scene units. */
export interface SoftLight {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  color: Rgb;
}

/** How a model changes its levels to colors. */
export interface LevelStyle {
  levelColor(scene: Scene, level: number): Rgb;
  /**
   * The light of the dark palette. In the other palettes, only a strong glow
   * gives light at the same place.
   */
  darkLight?: SoftLight;
}

/** What the light adds to a pixel at its center. */
function lightColor(scene: Scene, light: SoftLight): Rgb {
  const { palette, glow, adjust, rgb } = scene;
  if (palette === "dark")
    return adjust(light.color).map((value) => value * glow) as Rgb;
  const strength = Math.max(0, glow - 1);
  const background = rgb(0.5, 0.014);
  return rgb(0.28, HALO_CONTRAST).map(
    (value, channel) => (value - background[channel]) * strength,
  ) as Rgb;
}

/** Colors each pixel from its level. */
export function paintLevels(
  scene: Scene,
  levels: Levels,
  { levelColor, darkLight }: LevelStyle,
) {
  const { context, image, isPortrait, width, height } = scene;
  const colors = new Array<Rgb | undefined>(LEVEL_VALUES);
  const [lightRed, lightGreen, lightBlue] = darkLight
    ? lightColor(scene, darkLight)
    : [0, 0, 0];
  const { columns, rows } = lightStrength(scene, darkLight);
  const fade = darkLight ? fadeOf(scene, levelColor(scene, 0)) : [0, 0, 0];
  const colorOf = (level: number) =>
    levelColor(scene, level).map((value, i) => value + fade[i]) as Rgb;
  const imageData = context.createImageData(image.width, image.height);
  const { data } = imageData;
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const pixel = isPortrait
        ? column * image.width + height - 1 - row
        : row * image.width + column;
      const level = levels[row * width + column];
      const [red, green, blue] = (colors[level] ??= colorOf(level));
      const strength = columns[column] * rows[row];
      data[4 * pixel] = red + lightRed * strength;
      data[4 * pixel + 1] = green + lightGreen * strength;
      data[4 * pixel + 2] = blue + lightBlue * strength;
      data[4 * pixel + 3] = 255;
    }
  }
  context.putImageData(imageData, 0, 0);
}

/** What a weak glow adds to each pixel, so the background fades. */
function fadeOf(scene: Scene, background: Rgb) {
  const faded = fadeBackground(scene, background);
  return faded.map((value, channel) => value - background[channel]);
}

/** The strength of the light at a pixel is `columns[column] * rows[row]`. */
function lightStrength(
  { width, height, scale }: Frame,
  light: SoftLight | undefined,
) {
  const columns = new Float64Array(width);
  const rows = new Float64Array(height);
  if (!light) return { columns, rows };
  const fade = (distance: number) => Math.exp(-(distance ** 2));
  const left = sceneCenter.x - light.x - width / scale / 2;
  const top = sceneCenter.y - light.y - height / scale / 2;
  return {
    columns: columns.map((_, i) =>
      fade((left + (i + 0.5) / scale) / light.radiusX),
    ),
    rows: rows.map((_, i) => fade((top + (i + 0.5) / scale) / light.radiusY)),
  };
}
