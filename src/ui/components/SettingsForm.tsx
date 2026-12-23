import { limits } from "../../engine/index.ts";
import type { Settings } from "../hooks/useSettings.ts";
import { AdjustmentSliders } from "./Adjustments.tsx";
import { Icon } from "./Icon.tsx";
import { ModelPicker } from "./ModelPicker.tsx";
import { NumberInput } from "./NumberInput.tsx";
import { PalettePicker } from "./PalettePicker.tsx";
import { ResolutionPicker } from "./ResolutionPicker.tsx";
import { ResetButton } from "./SliderRow.tsx";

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
        <ResetButton title="Reset" onClick={onReset} />
      </div>
      <ModelPicker settings={settings} onChange={onChange} />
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
