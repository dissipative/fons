import {
  formatQuery,
  pngFileName,
  type RenderOptions,
} from "../../engine/index.ts";
import { renderPng } from "./render-image.ts";

/** The server marks its page, and then it also renders the final PNG. */
export function isServerRenderer(): boolean {
  const mark = document.querySelector<HTMLMetaElement>('meta[name="renderer"]');
  return mark?.content === "server";
}

export async function exportPng(options: RenderOptions): Promise<File> {
  const render = isServerRenderer() ? requestPng : renderPng;
  const png = await render(options);
  return new File([png], pngFileName(options), { type: "image/png" });
}

async function requestPng(options: RenderOptions): Promise<Blob> {
  const response = await fetch(`/render?${formatQuery(options)}`);
  if (!response.ok) throw new Error(await response.text());
  return response.blob();
}

/**
 * On an iPhone, the browser of an app can open a `blob:` link as a page and not
 * save it. Telegram does this. The share sheet gets the file itself.
 */
export function canShareFile(file: File): boolean {
  if (!/iPhone/.test(navigator.userAgent)) return false;
  return navigator.canShare?.({ files: [file] }) ?? false;
}

/** Gives false if the browser wants a new touch before it opens the sheet. */
export async function shareFile(file: File): Promise<boolean> {
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    // Safari forgets a touch after about five seconds.
    if (name === "NotAllowedError") return false;
    // The user closed the sheet, or touched the button again before it opened.
    if (name !== "AbortError" && name !== "InvalidStateError") throw error;
  }
  return true;
}

export function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
