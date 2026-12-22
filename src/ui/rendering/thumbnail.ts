import { defaultOptions, type ModelId } from "../../engine/index.ts";
import { renderBitmap } from "./render-image.ts";

const SIZE = { width: 320, height: 180 };

/** Gives a small JPEG of the model as a data address. */
export async function renderThumbnail(id: ModelId): Promise<string> {
  const bitmap = await renderBitmap({ ...defaultOptions, ...SIZE, id });
  const canvas = document.createElement("canvas");
  canvas.width = SIZE.width;
  canvas.height = SIZE.height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.9);
}
