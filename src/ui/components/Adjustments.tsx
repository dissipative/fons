import {
  automaticColors,
  limits,
  models,
  normalScale,
  type Adjustments,
} from "../../engine/index.ts";
import type { Settings } from "../hooks/useSettings.ts";
import { Icon } from "./Icon.tsx";

interface AdjustmentSlidersProps {
  settings: Settings;
  onChange: (changes: Adjustments) => void;
}

interface Slider {
  name: keyof Adjustments;
  label: string;
  unit: string;
  step?: number;
}

const sliders: Slider[] = [
  { name: "hue", label: "Hue", unit: "°" },
  { name: "hueRange", label: "Color range", unit: "°" },
  { name: "saturation", label: "Saturation", unit: "%" },
  { name: "lineWeight", label: "Line weight", unit: "%", step: 5 },
  { name: "zoom", label: "Zoom", unit: "%", step: 5 },
];

const NOT_ADJUSTED: Adjustments = Object.fromEntries(
  sliders.map(({ name }) => [name, undefined]),
);

export function AdjustmentSliders(props: AdjustmentSlidersProps) {
  const { settings, onChange } = props;
  const { id, palette } = settings;
  const { hue, hasLines } = models[id];
  const isAdjusted = sliders.some(({ name }) => settings[name] !== undefined);
  const automatic = { hue, ...automaticColors(palette), ...normalScale };
  const normal: Adjustments = normalScale;
  const tracks = trackColors(settings.hue ?? hue);

  function isDisabled(name: keyof Adjustments) {
    if (name === "zoom") return false;
    return name === "lineWeight" ? !hasLines : palette === "mono";
  }

  return (
    <div>
      <div class="row label">
        Adjustments
        <button
          type="button"
          class="reset"
          title="Reset adjustments"
          disabled={!isAdjusted}
          onClick={() => onChange(NOT_ADJUSTED)}
        >
          <Icon name="reset" />
        </button>
      </div>
      <div class="sliders">
        {sliders.map(({ name, label, unit, step }) => {
          const value = settings[name] ?? normal[name];
          const text = value === undefined ? "Auto" : `${value}${unit}`;
          return (
            <div key={name} class="slider-row">
              <label for={name}>{label}</label>
              <input
                id={name}
                type="range"
                min={limits[name].min}
                max={limits[name].max}
                step={step}
                value={value ?? automatic[name]}
                disabled={isDisabled(name)}
                aria-valuetext={text}
                style={`--track: linear-gradient(90deg, ${tracks[name]})`}
                onInput={(event) => {
                  const chosen = event.currentTarget.valueAsNumber;
                  const isNormal = chosen === normal[name];
                  onChange({ [name]: isNormal ? undefined : chosen });
                }}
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
function trackColors(hue: number): Record<keyof Adjustments, string> {
  const color = (angle: number, saturation = 65) =>
    `hsl(${angle} ${saturation}% 60%)`;
  const turn = (from: number, to: number) =>
    Array.from({ length: 7 }, (_, i) => color(from + ((to - from) * i) / 6));
  const plain = "#4a4e52, #4a4e52";
  return {
    hue: turn(0, 360).join(),
    hueRange: turn(hue, hue + 180).join(),
    saturation: [color(hue, 0), color(hue, 100)].join(),
    lineWeight: plain,
    zoom: plain,
  };
}
