import type { ColorSettings } from "./colors.ts";
import { ORIGINAL_SEED, type ViewSettings } from "./frame.ts";
import { models, type ModelId } from "./models/index.ts";
import { checkParameters, type ParameterValues } from "./parameters.ts";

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
  zoom: { min: 50, max: 300 },
  lineWeight: { min: 25, max: 400 },
  glow: { min: 0, max: 200 },
  rotation: { min: -180, max: 180 },
};

/** The settings that change the look of a model. Each one is optional. */
export interface Adjustments extends ColorSettings, ViewSettings {
  /** The strength of the background and its light, in percent. */
  glow?: number;
}

/** The other adjustments have a different normal value in each model. */
export const normalAdjustments = {
  zoom: 100,
  lineWeight: 100,
  glow: 100,
  rotation: 0,
};

export interface RenderOptions extends Adjustments {
  id: ModelId;
  palette: Palette;
  seed: number;
  width: number;
  height: number;
  /** The numbers of the pattern that are not normal. Each model has its own. */
  parameters?: ParameterValues;
}

/** Options from a link, a request or a form, before the check. */
export interface UncheckedOptions extends Adjustments {
  id: string;
  palette: string;
  seed: number;
  width: number;
  height: number;
  parameters?: Partial<ParameterValues>;
}

export const defaultOptions: RenderOptions = {
  id: "phase",
  palette: "dark",
  seed: ORIGINAL_SEED,
  width: 5120,
  height: 2880,
};

export function isModelId(id: string): id is ModelId {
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

/** Gives only the settings that change the image. A bad value gives undefined. */
function checkAdjustments(settings: Adjustments): Adjustments | undefined {
  const checked: Adjustments = {};
  const normal: Adjustments = normalAdjustments;
  for (const name of [
    "hue",
    "hueRange",
    "saturation",
    "glow",
    "zoom",
    "lineWeight",
    "rotation",
  ] as const) {
    const value = settings[name];
    if (value === undefined) continue;
    if (!isIntegerInRange(value, limits[name])) return undefined;
    if (value !== normal[name]) checked[name] = value;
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
  const adjustments = checkAdjustments(options);
  const parameters = checkParameters(models[id].parameters, options.parameters);
  if (!adjustments || !parameters) return undefined;
  const checked = { id, palette, seed, width, height, ...adjustments };
  const hasParameters = Object.keys(parameters).length > 0;
  return hasParameters ? { ...checked, parameters } : checked;
}
