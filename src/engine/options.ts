import type { ColorSettings } from "./colors.ts";
import { ORIGINAL_SEED } from "./frame.ts";
import { models, type ModelId } from "./models/index.ts";

export const palettes = ["dark", "light", "color", "mono"] as const;
export type Palette = (typeof palettes)[number];

export const limits = {
  seed: { min: 0, max: 999999 },
  side: { min: 320, max: 7680 },
  pixels: 7680 * 4320,
  aspectRatio: 4,
  hue: { min: 0, max: 359 },
  hueRange: { min: 0, max: 360 },
  saturation: { min: 0, max: 100 },
};

export interface RenderOptions extends ColorSettings {
  id: ModelId;
  palette: Palette;
  seed: number;
  width: number;
  height: number;
}

/** Options from a link, a request or a form, before the check. */
export interface UncheckedOptions extends ColorSettings {
  id: string;
  palette: string;
  seed: number;
  width: number;
  height: number;
}

export const defaultOptions: RenderOptions = {
  id: "phase",
  palette: "dark",
  seed: ORIGINAL_SEED,
  width: 5120,
  height: 2880,
};

function isModelId(id: string): id is ModelId {
  return Object.hasOwn(models, id);
}

function isPalette(palette: string): palette is Palette {
  return palettes.some((known) => known === palette);
}

function isIntegerInRange(value: number, range: { min: number; max: number }) {
  return Number.isInteger(value) && value >= range.min && value <= range.max;
}

function isValidSize(width: number, height: number) {
  return (
    isIntegerInRange(width, limits.side) &&
    isIntegerInRange(height, limits.side) &&
    width * height <= limits.pixels &&
    Math.max(width / height, height / width) <= limits.aspectRatio
  );
}

/** Gives only the settings that are set. A bad value gives undefined. */
function checkColors(settings: ColorSettings): ColorSettings | undefined {
  const checked: ColorSettings = {};
  for (const name of ["hue", "hueRange", "saturation"] as const) {
    const value = settings[name];
    if (value === undefined) continue;
    if (!isIntegerInRange(value, limits[name])) return undefined;
    checked[name] = value;
  }
  return checked;
}

/** Gives the options back if the engine can render them. */
export function checkOptions(
  options: UncheckedOptions,
): RenderOptions | undefined {
  const { id, palette, seed, width, height } = options;
  if (!isModelId(id) || !isPalette(palette)) return undefined;
  if (!isIntegerInRange(seed, limits.seed)) return undefined;
  if (!isValidSize(width, height)) return undefined;
  const colors = checkColors(options);
  return colors && { id, palette, seed, width, height, ...colors };
}
