import {
  checkOptions,
  type Adjustments,
  type RenderOptions,
} from "./options.ts";

/** The names of the adjustments in a link. */
const adjustmentNames: [name: string, setting: keyof Adjustments][] = [
  ["hue", "hue"],
  ["range", "hueRange"],
  ["saturation", "saturation"],
  ["zoom", "zoom"],
  ["weight", "lineWeight"],
];

/** The adjustments that are set, with their names in a link. */
function listAdjustments(
  options: RenderOptions,
): [name: string, value: number][] {
  return adjustmentNames.flatMap(([name, setting]) => {
    const value = options[setting];
    return value === undefined ? [] : [[name, value]];
  });
}

/** Reads options from a link or a request. Bad options give undefined. */
export function parseQuery(query: string): RenderOptions | undefined {
  const parameters = Object.fromEntries(new URLSearchParams(query));
  const text = (name: string) => parameters[name] ?? "";
  const number = (name: string) => (text(name) ? Number(text(name)) : NaN);
  const adjustments = adjustmentNames
    .filter(([name]) => name in parameters)
    .map(([name, setting]) => [setting, number(name)]);
  return checkOptions({
    id: text("id"),
    palette: text("palette"),
    seed: number("seed"),
    width: number("w"),
    height: number("h"),
    ...Object.fromEntries(adjustments),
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
  // Old links have no adjustments, so a link has only the ones that are set.
  for (const [name, value] of listAdjustments(options))
    query.set(name, String(value));
  return query.toString();
}

export function pngFileName(options: RenderOptions): string {
  const { id, palette, seed, width, height } = options;
  const adjustments = listAdjustments(options).map(
    ([name, value]) => name + value,
  );
  const look = [id, palette, ...adjustments, seed].join("-");
  return `Fons-${look}-${width}x${height}.png`;
}
