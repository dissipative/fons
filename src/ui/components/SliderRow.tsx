import { Icon } from "./Icon.tsx";

interface SliderRowProps {
  id: string;
  label: string;
  range: { min: number; max: number; step?: number };
  value: number;
  /** The value for the user, for example "Auto". */
  text: string;
  /** The colors of the track from left to right, as the stops of a gradient. */
  track?: string;
  disabled?: boolean;
  onInput: (value: number) => void;
}

export function SliderRow(props: SliderRowProps) {
  const { id, label, range, value, text, track, disabled, onInput } = props;
  const { min, max, step } = range;
  return (
    <div class="slider-row">
      <label for={id}>{label}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={text}
        style={track && `--track: linear-gradient(90deg, ${track})`}
        onInput={(event) => onInput(event.currentTarget.valueAsNumber)}
      />
      <output for={id}>{text}</output>
    </div>
  );
}

interface ResetButtonProps {
  title: string;
  disabled?: boolean;
  onClick: () => void;
}

/** A small button at the right end of a label. */
export function ResetButton(props: ResetButtonProps) {
  return (
    <button type="button" class="reset" {...props}>
      <Icon name="reset" />
    </button>
  );
}
