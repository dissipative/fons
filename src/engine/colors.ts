import type { Palette } from "./options.ts";

export type Rgb = [red: number, green: number, blue: number];

export function toCss(color: Rgb, alpha: number): string {
  return `rgba(${color.join(",")},${alpha})`;
}

/** The choice of the user. Without a value, the image keeps its own colors. */
export interface ColorSettings {
  /** The main color, in degrees. */
  hue?: number;
  /** The width of the hue range around the main color, in degrees. */
  hueRange?: number;
  /** In percent. */
  saturation?: number;
}

export interface Colors {
  /**
   * @param position Position along the hue range, 0 to 1.
   * @param contrast Contrast with the background, 0 to 1.
   */
  rgb(position: number, contrast: number): Rgb;
  /** The same color as a CSS value. */
  ink(position: number, contrast?: number, alpha?: number): string;
  /** Applies the color settings to a fixed color of an original image. */
  adjust(color: Rgb): Rgb;
}

/** The values of a palette without color settings. */
export function automaticColors(palette: Palette) {
  return palette === "color"
    ? { hueRange: 260, saturation: 90 }
    : { hueRange: 36, saturation: 65 };
}

/**
 * @param modelHue The main color of the model, in degrees.
 * @param seedTurn Moves the main color for each seed. The hue of the user stays.
 */
export function createColors(
  palette: Palette,
  modelHue: number,
  settings: ColorSettings = {},
  seedTurn = 0,
): Colors {
  const isLight = palette === "light";
  const isMono = palette === "mono";
  const automatic = automaticColors(palette);
  const { hueRange = automatic.hueRange, saturation = automatic.saturation } =
    settings;
  const hue = settings.hue ?? modelHue + seedTurn;

  function rgb(position: number, contrast: number): Rgb {
    const angle = hue + hueRange * (position - 0.5);
    const lightness = isLight
      ? 0.96 - 0.79 * contrast
      : 0.026 + 0.94 * contrast;
    const color = fromHsl(angle, isMono ? 0 : saturation / 100, lightness);
    return color.map(Math.round) as Rgb;
  }

  function ink(position: number, contrast = 0.7, alpha = 1) {
    return toCss(rgb(position, contrast), alpha);
  }

  const isAutomatic =
    settings.hue === undefined &&
    settings.hueRange === undefined &&
    settings.saturation === undefined;
  const stretch = hueRange / automatic.hueRange;

  function adjust(color: Rgb): Rgb {
    if (isAutomatic) return color;
    const original = toHsl(color);
    // From -180 to 180 degrees.
    const distance = ((original.hue - modelHue + 540) % 360) - 180;
    // A stretched color stays in the hue range, so the colors do not go around.
    const limit = Math.max(Math.abs(distance), hueRange / 2);
    const stretched = Math.min(limit, Math.max(-limit, distance * stretch));
    return fromHsl(
      (settings.hue ?? modelHue) + stretched,
      Math.min(1, (original.saturation * saturation) / automatic.saturation),
      original.lightness,
    );
  }

  return { rgb, ink, adjust };
}

/** The standard conversion from HSL. The hue is in degrees, the rest 0 to 1. */
function fromHsl(hue: number, saturation: number, lightness: number): Rgb {
  const amplitude = Math.min(lightness, 1 - lightness) * saturation;
  // Each channel has its own offset.
  const channel = (offset: number) => {
    const k = (offset + hue / 30 + 24) % 12;
    const wave = Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return 255 * (lightness - amplitude * wave);
  };
  return [channel(0), channel(8), channel(4)];
}

/** The hue is from -60 to 300 degrees. */
function toHsl(color: Rgb) {
  // The formulas of some originals go above 255, and the canvas limits them.
  const [red, green, blue] = color.map(
    (value) => Math.min(255, Math.max(0, value)) / 255,
  );
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const chroma = max - min;
  if (chroma === 0) return { hue: 0, saturation: 0, lightness };
  let hue = 4 + (red - green) / chroma;
  if (max === red) hue = (green - blue) / chroma;
  else if (max === green) hue = 2 + (blue - red) / chroma;
  const saturation = chroma / 2 / Math.min(lightness, 1 - lightness);
  return { hue: 60 * hue, saturation, lightness };
}
