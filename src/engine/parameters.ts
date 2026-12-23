/** A number in the pattern of one model that the user can change. */
export interface ModelParameter {
  /** The name in a link. No other setting has this name. */
  name: string;
  label: string;
  unit?: "%";
  min: number;
  max: number;
  step: number;
  /** The value of the normal pattern. For some models, it depends on the seed. */
  normal: number | ((seed: number) => number);
}

/** The values that are set, or the full set for a render, by their names. */
export type ParameterValues = Record<string, number>;

/** A factor in percent. Its normal value of 100 does not change the pattern. */
export function percentParameter(
  name: string,
  label: string,
  [min, max]: [min: number, max: number],
  step = 10,
): ModelParameter {
  return { name, label, unit: "%", min, max, step, normal: 100 };
}

/** The number of a shape in a list. The first shape is the normal one. */
export function shapeParameter(count: number): ModelParameter {
  const range = { min: 1, max: count, step: 1 };
  return { name: "shape", label: "Shape", ...range, normal: 1 };
}

export function normalValue({ normal }: ModelParameter, seed: number): number {
  return typeof normal === "number" ? normal : normal(seed);
}

/** Gives a value for each parameter: the value of the user or the normal one. */
export function completeParameters(
  parameters: ModelParameter[],
  chosen: Partial<ParameterValues> = {},
  seed: number,
): ParameterValues {
  return Object.fromEntries(
    parameters.map((parameter) => [
      parameter.name,
      chosen[parameter.name] ?? normalValue(parameter, seed),
    ]),
  );
}

/**
 * Gives only the values that change the pattern of the model. A name of another
 * model has no effect. A bad value gives undefined.
 */
export function checkParameters(
  parameters: ModelParameter[],
  chosen: Partial<ParameterValues> = {},
): ParameterValues | undefined {
  const checked: ParameterValues = {};
  for (const { name, min, max, step, normal } of parameters) {
    const value = chosen[name];
    if (value === undefined) continue;
    const isOnStep = Number.isInteger((value - min) / step);
    if (!isOnStep || value < min || value > max) return undefined;
    if (value !== normal) checked[name] = value;
  }
  return checked;
}
