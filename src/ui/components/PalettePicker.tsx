import {
  createColors,
  models,
  palettes,
  type Palette,
} from "../../engine/index.ts";
import type { Settings } from "../hooks/useSettings.ts";

/** The contrast of a sample goes from the background to a bright line. */
const looks: Record<Palette, { label: string; from: number; to: number }> = {
  dark: { label: "Dark", from: 0.03, to: 0.75 },
  light: { label: "Light", from: 0.03, to: 0.6 },
  color: { label: "Color", from: 0.6, to: 0.65 },
  mono: { label: "Mono", from: 0.04, to: 1 },
};

interface PalettePickerProps {
  settings: Settings;
  onSelect: (palette: Palette) => void;
}

export function PalettePicker({ settings, onSelect }: PalettePickerProps) {
  return (
    <div>
      <div class="label">Palette</div>
      <div class="palettes">
        {palettes.map((palette) => (
          <button
            key={palette}
            type="button"
            aria-pressed={palette === settings.palette}
            onClick={() => onSelect(palette)}
          >
            <i style={{ background: sampleOf(palette, settings) }} />
            {looks[palette].label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Shows the palette with the colors of the selected model. */
function sampleOf(palette: Palette, settings: Settings): string {
  const { from, to } = looks[palette];
  const { ink } = createColors(palette, models[settings.id].hue, settings);
  const stops = [0, 0.25, 0.5, 0.75, 1].map((position) =>
    ink(position, from + (to - from) * position),
  );
  return `linear-gradient(120deg, ${stops.join()})`;
}
