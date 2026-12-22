import {
  automaticColors,
  limits,
  models,
  type ColorSettings,
} from "../../engine/index.ts";
import type { Settings } from "../hooks/useSettings.ts";
import { Icon } from "./Icon.tsx";

interface ColorSlidersProps {
  settings: Settings;
  onChange: (changes: ColorSettings) => void;
}

const sliders: { name: keyof ColorSettings; label: string; unit: string }[] = [
  { name: "hue", label: "Hue", unit: "°" },
  { name: "hueRange", label: "Color range", unit: "°" },
  { name: "saturation", label: "Saturation", unit: "%" },
];

const AUTOMATIC: ColorSettings = {
  hue: undefined,
  hueRange: undefined,
  saturation: undefined,
};

export function ColorSliders({ settings, onChange }: ColorSlidersProps) {
  const { id, palette } = settings;
  const automatic = { hue: models[id].hue, ...automaticColors(palette) };
  const isAutomatic = sliders.every(({ name }) => settings[name] === undefined);
  const tracks = trackColors(settings.hue ?? automatic.hue);

  return (
    <div>
      <div class="row label">
        Color
        <button
          type="button"
          class="reset"
          title="Automatic colors"
          disabled={isAutomatic}
          onClick={() => onChange(AUTOMATIC)}
        >
          <Icon name="reset" />
        </button>
      </div>
      <div class="sliders">
        {sliders.map(({ name, label, unit }) => {
          const value = settings[name];
          const text = value === undefined ? "Auto" : `${value}${unit}`;
          return (
            <div key={name} class="slider-row">
              <label for={name}>{label}</label>
              <input
                id={name}
                type="range"
                min={limits[name].min}
                max={limits[name].max}
                value={value ?? automatic[name]}
                disabled={palette === "mono"}
                aria-valuetext={text}
                style={`--track: linear-gradient(90deg, ${tracks[name]})`}
                onInput={(event) =>
                  onChange({ [name]: event.currentTarget.valueAsNumber })
                }
              />
              <output for={name}>{text}</output>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** What each slider adds from left to right, as the stops of a gradient. */
function trackColors(hue: number): Record<keyof ColorSettings, string> {
  const color = (angle: number, saturation = 65) =>
    `hsl(${angle} ${saturation}% 60%)`;
  const turn = (from: number, to: number) =>
    Array.from({ length: 7 }, (_, i) => color(from + ((to - from) * i) / 6));
  return {
    hue: turn(0, 360).join(),
    hueRange: turn(hue, hue + 180).join(),
    saturation: [color(hue, 0), color(hue, 100)].join(),
  };
}
