import { useState } from "preact/hooks";

interface NumberInputProps {
  value: number;
  range: { min: number; max: number };
  /** Gives NaN while the field is empty. */
  onChange: (value: number) => void;
  id?: string;
  "aria-label"?: string;
}

const toNumber = (text: string) => (text ? Number(text) : NaN);
const toText = (value: number) => (Number.isNaN(value) ? "" : String(value));

export function NumberInput({
  value,
  range,
  onChange,
  ...attributes
}: NumberInputProps) {
  const [typedText, setTypedText] = useState("");
  // The text stays as the user typed it, for example "080" on the way to "2080".
  const isTyped = Object.is(toNumber(typedText), value);

  return (
    <input
      {...attributes}
      type="number"
      required
      min={range.min}
      max={range.max}
      value={isTyped ? typedText : toText(value)}
      onInput={(event) => {
        setTypedText(event.currentTarget.value);
        onChange(event.currentTarget.valueAsNumber);
      }}
    />
  );
}
