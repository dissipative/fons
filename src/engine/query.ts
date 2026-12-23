import { models } from "./models/index.ts";
import {
  checkOptions,
  isModelId,
  type Adjustments,
  type RenderOptions,
} from "./options.ts";

/** The names of the adjustments in a link. */
const adjustmentNames: [name: string, setting: keyof Adjustments][] = [
  ["hue", "hue"],
  ["range", "hueRange"],
  ["saturation", "saturation"],
  ["glow", "glow"],
  ["zoom", "zoom"],
  ["weight", "lineWeight"],
  ["rotation", "rotation"],
];

/** The parameters and the adjustments that are set, with their names in a link. */
function listSettings(options: RenderOptions): [name: string, value: number][] {
  const { id, parameters = {} } = options;
  const names = models[id].parameters.map(({ name }) => name);
  const values = new Map<string, number | undefined>([
    ...names.map((name) => [name, parameters[name]] as const),
    ...adjustmentNames.map(
      ([name, setting]) => [name, options[setting]] as const,
    ),
  ]);
  return [...values].flatMap(([name, value]) =>
    value === undefined ? [] : [[name, value]],
  );
}

/** Reads options from a link or a request. Bad options give undefined. */
export function parseQuery(query: string): RenderOptions | undefined {
  const parameters = Object.fromEntries(new URLSearchParams(query));
  const text = (name: string) => parameters[name] ?? "";
  const number = (name: string) => (text(name) ? Number(text(name)) : NaN);
  const adjustments = adjustmentNames
    .filter(([name]) => name in parameters)
    .map(([name, setting]) => [setting, number(name)]);
  const id = text("id");
  const parameterNames = isModelId(id)
    ? models[id].parameters.map(({ name }) => name)
    : [];
  return checkOptions({
    id,
    palette: text("palette"),
    seed: number("seed"),
    width: number("w"),
    height: number("h"),
    ...Object.fromEntries(adjustments),
    parameters: Object.fromEntries(
      parameterNames
        .filter((name) => name in parameters)
        .map((name) => [name, number(name)]),
    ),
  });
}

export function formatQuery(options: RenderOptions): string {
  const { id, palette, seed, width, height } = options;
  const query = new URLSearchParams({
    id,
    palette,
    seed: String(seed),
    w: String(width),
    h: String(height),
  });
  // Old links have no such settings, so a link has only the ones that are set.
  for (const [name, value] of listSettings(options))
    query.set(name, String(value));
  return query.toString();
}

export function pngFileName(options: RenderOptions): string {
  const { id, palette, seed, width, height } = options;
  const settings = listSettings(options).map(([name, value]) => name + value);
  const look = [id, palette, ...settings, seed].join("-");
  return `Fons-${look}-${width}x${height}.png`;
}
