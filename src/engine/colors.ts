import type { Palette } from "./options.ts";

export type Rgb = [red: number, green: number, blue: number];

export function toCss(color: Rgb, alpha: number): string {
  return `rgba(${color.join(",")},${alpha})`;
}

export interface Colors {
  /**
   * @param position Position along the hue range, 0 to 1.
   * @param contrast Contrast with the background, 0 to 1.
   */
  rgb(position: number, contrast: number): Rgb;
  /** The same color as a CSS value. */
  ink(position: number, contrast?: number, alpha?: number): string;
}

export function createColors(palette: Palette, hue: number): Colors {
  const isLight = palette === "light";
  const isMono = palette === "mono";
  const isMulticolor = palette === "color";
  const hueRange = isMulticolor ? 260 : 36;
  const saturation = isMulticolor ? 0.9 : 0.65;

  function rgb(position: number, contrast: number): Rgb {
    const angle = hue + hueRange * (position - 0.5);
    const lightness = isLight
      ? 0.96 - 0.79 * contrast
      : 0.026 + 0.94 * contrast;
    const amplitude = isMono
      ? 0
      : Math.min(lightness, 1 - lightness) * saturation;
    // The standard conversion from HSL. Each channel has its own offset.
    const channel = (offset: number) => {
      const k = (offset + angle / 30 + 24) % 12;
      const wave = Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(255 * (lightness - amplitude * wave));
    };
    return [channel(0), channel(8), channel(4)];
  }

  function ink(position: number, contrast = 0.7, alpha = 1) {
    return toCss(rgb(position, contrast), alpha);
  }

  return { rgb, ink };
}
