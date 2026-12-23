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
  { name: "rotation", label: "Rotation", unit: "°" },
];

/** The track of the rotation, with marks at -90, 0 and 90 degrees. */
const ROTATION_MARKS = [0.25, 0.5, 0.75]
  .map((part) => {
    // The center of the thumb stays 7px away from the ends of the track.
    const position = `7px + (100% - 14px) * ${part}`;
    const [start, end] = [`calc(${position} - 1px)`, `calc(${position} + 1px)`];
    return `#4a4e52 ${start}, #a3a6a9 ${start} ${end}, #4a4e52 ${end}`;
  })
  .join();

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
  const tracks: Partial<Record<keyof Adjustments, string>> = {
    ...trackColors(settings.hue ?? hue),
    rotation: ROTATION_MARKS,
  };

  function isDisabled(name: keyof Adjustments) {
    if (name === "zoom" || name === "rotation") return false;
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
function trackColors(hue: number) {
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
