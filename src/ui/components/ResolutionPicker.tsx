import { limits } from "../../engine/index.ts";
import type { Settings } from "../hooks/useSettings.ts";
import { resolutions } from "../resolutions.ts";
import { Icon } from "./Icon.tsx";
import { NumberInput } from "./NumberInput.tsx";

type Size = Pick<Settings, "width" | "height" | "isCustomSize">;

interface ResolutionPickerProps extends Size {
  onChange: (size: Partial<Size>) => void;
}

const CUSTOM = "custom";

export function ResolutionPicker(props: ResolutionPickerProps) {
  const { width, height, isCustomSize, onChange } = props;

  function select(value: string) {
    if (value === CUSTOM) return onChange({ isCustomSize: true });
    const [width, height] = value.split("x").map(Number);
    onChange({ width, height, isCustomSize: false });
  }

  return (
    <div>
      <label for="resolution">Resolution</label>
      <select
        id="resolution"
        value={isCustomSize ? CUSTOM : `${width}x${height}`}
        onChange={(event) => select(event.currentTarget.value)}
      >
        {resolutions.map(({ name, width, height }) => (
          <option key={name} value={`${width}x${height}`}>
            {`${name} · ${width} × ${height}`}
          </option>
        ))}
        <option value={CUSTOM}>Custom size…</option>
      </select>
      {isCustomSize && (
        <div class="control custom-size">
          <NumberInput
            aria-label="Width"
            range={limits.side}
            value={width}
            onChange={(width) => onChange({ width })}
          />
          ×
          <NumberInput
            aria-label="Height"
            range={limits.side}
            value={height}
            onChange={(height) => onChange({ height })}
          />
          <button
            type="button"
            title="Swap width and height"
            onClick={() => onChange({ width: height, height: width })}
          >
            <Icon name="swap" />
          </button>
        </div>
      )}
    </div>
  );
}
