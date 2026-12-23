import {
  automaticColors,
  limits,
  models,
  normalAdjustments,
  type Adjustments,
} from "../../engine/index.ts";
import type { Settings } from "../hooks/useSettings.ts";
import { ResetButton, SliderRow } from "./SliderRow.tsx";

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
  { name: "glow", label: "Glow", unit: "%", step: 5 },
  { name: "lineWeight", label: "Line weight", unit: "%", step: 5 },
  { name: "zoom", label: "Zoom", unit: "%", step: 5 },
];

const NOT_ADJUSTED: Adjustments = Object.fromEntries(
  sliders.map(({ name }) => [name, undefined]),
);

export function AdjustmentSliders(props: AdjustmentSlidersProps) {
  const { settings, onChange } = props;
  const { id, palette } = settings;
  const { hue, hasLines, hidesBackground } = models[id];
  const isAdjusted = sliders.some(({ name }) => settings[name] !== undefined);
  const automatic = { hue, ...automaticColors(palette), ...normalAdjustments };
  const normal: Adjustments = normalAdjustments;
  const tracks = trackColors(settings.hue ?? hue);

  function isDisabled(name: keyof Adjustments) {
    if (name === "zoom") return false;
    if (name === "lineWeight") return !hasLines;
    if (name === "glow") return hidesBackground;
    return palette === "mono";
  }

  return (
    <div>
      <div class="row label">
        Adjustments
        <ResetButton
          title="Reset adjustments"
          disabled={!isAdjusted}
          onClick={() => onChange(NOT_ADJUSTED)}
        />
      </div>
      <div class="sliders">
        {sliders.map(({ name, label, unit, step }) => {
          const value = settings[name] ?? normal[name];
          return (
            <SliderRow
              key={name}
              id={name}
              label={label}
              range={{ ...limits[name], step }}
              value={value ?? automatic[name]}
              text={value === undefined ? "Auto" : `${value}${unit}`}
              track={tracks[name]}
              disabled={isDisabled(name)}
              onInput={(chosen) => {
                const isNormal = chosen === normal[name];
                onChange({ [name]: isNormal ? undefined : chosen });
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

/** What each color slider adds from left to right. */
function trackColors(hue: number): Partial<Record<keyof Adjustments, string>> {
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
