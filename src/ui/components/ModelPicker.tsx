import {
  modelIds,
  models,
  normalValue,
  type ModelId,
  type ModelParameter,
} from "../../engine/index.ts";
import type { Settings } from "../hooks/useSettings.ts";
import { ResetButton, SliderRow } from "./SliderRow.tsx";

interface ModelPickerProps {
  settings: Settings;
  onChange: (changes: Partial<Settings>) => void;
}

/** The list of the models, and the sliders for the pattern of the selected one. */
export function ModelPicker({ settings, onChange }: ModelPickerProps) {
  const { id, seed, parameters = {} } = settings;
  const isChanged = Object.values(parameters).some(
    (value) => value !== undefined,
  );

  function change({ name, normal }: ModelParameter, value: number) {
    const chosen = value === normal ? undefined : value;
    onChange({ parameters: { ...parameters, [name]: chosen } });
  }

  return (
    <div>
      <div class="row label">
        <label for="algorithm">Algorithm</label>
        <ResetButton
          title="Reset pattern"
          disabled={!isChanged}
          onClick={() => onChange({ parameters: undefined })}
        />
      </div>
      <select
        id="algorithm"
        value={id}
        onChange={(event) =>
          onChange({ id: event.currentTarget.value as ModelId })
        }
      >
        {modelIds.map((id) => (
          <option key={id} value={id}>
            {`${models[id].name} · ${models[id].description}`}
          </option>
        ))}
      </select>
      <div class="sliders pattern">
        {models[id].parameters.map((parameter) => {
          const { name, label, unit = "", normal } = parameter;
          const chosen = parameters[name];
          // While the seed is not valid, it is NaN, and seed 0 replaces it.
          const value = chosen ?? normalValue(parameter, seed || 0);
          const isAutomatic =
            chosen === undefined && typeof normal === "function";
          return (
            <SliderRow
              key={`${id}-${name}`}
              id={`parameter-${name}`}
              label={label}
              range={parameter}
              value={value}
              text={isAutomatic ? "Auto" : `${value}${unit}`}
              onInput={(value) => change(parameter, value)}
            />
          );
        })}
      </div>
    </div>
  );
}
