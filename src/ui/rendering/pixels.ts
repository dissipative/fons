/** The part of the canvas API that the page and a Web Worker share. */
interface ReadableCanvas {
  width: number;
  height: number;
  getContext(type: "2d"): Pick<CanvasImageData, "getImageData"> | null;
}

/** Copies the image from the canvas, or from the GPU, to plain memory. */
export function readPixels(canvas: ReadableCanvas): ImageData {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The canvas has no 2D context");
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** Resizes the canvas to the image, and shows the image on it. */
export function showPixels(canvas: HTMLCanvasElement, pixels: ImageData) {
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  canvas.getContext("2d")?.putImageData(pixels, 0, 0);
}
