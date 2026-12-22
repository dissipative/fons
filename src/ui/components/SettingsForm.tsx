import { limits, modelIds, models, type ModelId } from "../../engine/index.ts";
import type { Settings } from "../hooks/useSettings.ts";
import { AdjustmentSliders } from "./Adjustments.tsx";
import { Icon } from "./Icon.tsx";
import { NumberInput } from "./NumberInput.tsx";
import { PalettePicker } from "./PalettePicker.tsx";
import { ResolutionPicker } from "./ResolutionPicker.tsx";

interface SettingsFormProps {
  settings: Settings;
  isExporting: boolean;
  onChange: (changes: Partial<Settings>) => void;
  onReset: () => void;
  onSubmit: () => void;
}

export function SettingsForm(props: SettingsFormProps) {
  const { settings, isExporting, onChange, onReset, onSubmit } = props;

  function submit(event: SubmitEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form class="panel" onSubmit={submit}>
      <div class="row">
        <h2>Settings</h2>
        <button type="button" class="reset" title="Reset" onClick={onReset}>
          <Icon name="reset" />
        </button>
      </div>
      <ModelPicker selected={settings.id} onSelect={(id) => onChange({ id })} />
      <PalettePicker
        settings={settings}
        onSelect={(palette) => onChange({ palette })}
      />
      <AdjustmentSliders settings={settings} onChange={onChange} />
      <ResolutionPicker
        width={settings.width}
        height={settings.height}
        isCustomSize={settings.isCustomSize}
        onChange={onChange}
      />
      <SeedField seed={settings.seed} onChange={(seed) => onChange({ seed })} />
      <button class="cta" disabled={isExporting}>
        <Icon name="download" />
        {isExporting ? "Preparing PNG…" : "Download PNG"}
      </button>
    </form>
  );
}

interface ModelPickerProps {
  selected: ModelId;
  onSelect: (id: ModelId) => void;
}

function ModelPicker({ selected, onSelect }: ModelPickerProps) {
  return (
    <div>
      <label for="algorithm">Algorithm</label>
      <select
        id="algorithm"
        value={selected}
        onChange={(event) => onSelect(event.currentTarget.value as ModelId)}
      >
        {modelIds.map((id) => (
          <option key={id} value={id}>
            {`${models[id].name} · ${models[id].description}`}
          </option>
        ))}
      </select>
    </div>
  );
}

interface SeedFieldProps {
  seed: number;
  onChange: (seed: number) => void;
}

function SeedField({ seed, onChange }: SeedFieldProps) {
  const selectRandom = () =>
    onChange(Math.floor(Math.random() * (limits.seed.max + 1)));
  return (
    <div>
      <label for="seed">
        Variant <span class="muted"> · Seed</span>
      </label>
      <div class="control">
        <NumberInput
          id="seed"
          range={limits.seed}
          value={seed}
          onChange={onChange}
        />
        <button
          type="button"
          class="random"
          title="Random variant"
          onClick={selectRandom}
        >
          <Icon name="shuffle" />
          Random
        </button>
      </div>
    </div>
  );
}
