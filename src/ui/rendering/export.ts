import { formatQuery, type RenderOptions } from "../../engine/index.ts";
import { renderPng } from "./render-image.ts";

/** The server marks its page, and then it also renders the final PNG. */
export function isServerRenderer(): boolean {
  const mark = document.querySelector<HTMLMetaElement>('meta[name="renderer"]');
  return mark?.content === "server";
}

export function exportPng(options: RenderOptions): Promise<Blob> {
  return isServerRenderer() ? requestPng(options) : renderPng(options);
}

async function requestPng(options: RenderOptions): Promise<Blob> {
  const response = await fetch(`/render?${formatQuery(options)}`);
  if (!response.ok) throw new Error(await response.text());
  return response.blob();
}

export function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
