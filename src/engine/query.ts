import { checkOptions, type RenderOptions } from "./options.ts";

/** Reads options from a link or a request. Bad options give undefined. */
export function parseQuery(query: string): RenderOptions | undefined {
  const parameters = Object.fromEntries(new URLSearchParams(query));
  const text = (name: string) => parameters[name] ?? "";
  const number = (name: string) => (text(name) ? Number(text(name)) : NaN);
  return checkOptions({
    id: text("id"),
    palette: text("palette"),
    seed: number("seed"),
    width: number("w"),
    height: number("h"),
  });
}

export function formatQuery(options: RenderOptions): string {
  const { id, palette, seed, width, height } = options;
  return new URLSearchParams({
    id,
    palette,
    seed: String(seed),
    w: String(width),
    h: String(height),
  }).toString();
}

export function pngFileName(options: RenderOptions): string {
  const { id, palette, seed, width, height } = options;
  return `Fons-${id}-${palette}-${seed}-${width}x${height}.png`;
}
