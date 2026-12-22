// A Web Worker that answers one request: a job of a model, or the final image.
import kernelUrl from "../../engine/kernel.wasm?url";
import {
  computeJob,
  draw,
  loadKernel,
  type JobResult,
  type JobRange,
  type RenderOptions,
} from "../../engine/index.ts";

export type RenderRequest =
  | { task: "compute"; options: RenderOptions; job: JobRange }
  | {
      task: "draw";
      options: RenderOptions;
      parts: JobResult[];
      output: Output;
    };

export type Output = "bitmap" | "png";

async function fetchKernel() {
  const response = await fetch(kernelUrl);
  return loadKernel(await response.arrayBuffer());
}

async function answer(request: RenderRequest) {
  const { options } = request;
  const kernel = await fetchKernel();
  if (request.task === "compute") {
    const levels = computeJob(options, request.job, kernel);
    return postMessage(levels, { transfer: [levels.buffer] });
  }
  const canvas = new OffscreenCanvas(options.width, options.height);
  draw(canvas, options, { kernel, parts: request.parts });
  if (request.output === "png")
    return postMessage(await canvas.convertToBlob());
  const bitmap = canvas.transferToImageBitmap();
  postMessage(bitmap, { transfer: [bitmap] });
}

// An error in a promise does not reach `worker.onerror` on the page.
// `reportError` sends it there, and the page then draws the image itself.
onmessage = ({ data }: MessageEvent<RenderRequest>) => {
  answer(data).catch(reportError);
};
