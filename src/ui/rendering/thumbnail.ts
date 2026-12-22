import { defaultOptions, type ModelId } from "../../engine/index.ts";
import { showPixels } from "./pixels.ts";
import { renderPixels } from "./render-image.ts";

const SIZE = { width: 320, height: 180 };

/** Gives a small JPEG of the model as a data address. */
export async function renderThumbnail(id: ModelId): Promise<string> {
  const pixels = await renderPixels({ ...defaultOptions, ...SIZE, id });
  const canvas = document.createElement("canvas");
  showPixels(canvas, pixels);
  return canvas.toDataURL("image/jpeg", 0.9);
}
