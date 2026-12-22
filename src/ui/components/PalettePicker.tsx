import { palettes, type Palette } from "../../engine/index.ts";

const looks: Record<Palette, { label: string; colors: string }> = {
  dark: { label: "Dark", colors: "#060e19, #24485e, #91d8db" },
  light: { label: "Light", colors: "#efece2, #cfcfc6, #7a9aaf" },
  color: { label: "Color", colors: "#ff9169, #b474f6, #69c9ed" },
  mono: { label: "Mono", colors: "#101010, #777, #fff" },
};

interface PalettePickerProps {
  selected: Palette;
  onSelect: (palette: Palette) => void;
}

export function PalettePicker({ selected, onSelect }: PalettePickerProps) {
  return (
    <div>
      <div class="label">Palette</div>
      <div class="palettes">
        {palettes.map((palette) => (
          <button
            key={palette}
            type="button"
            aria-pressed={palette === selected}
            onClick={() => onSelect(palette)}
          >
            <i
              style={{
                background: `linear-gradient(120deg, ${looks[palette].colors})`,
              }}
            />
            {looks[palette].label}
          </button>
        ))}
      </div>
    </div>
  );
}
