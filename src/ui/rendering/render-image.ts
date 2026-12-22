import {
  draw,
  splitIntoJobs,
  type JobResult,
  type RenderOptions,
} from "../../engine/index.ts";
import { readPixels } from "./pixels.ts";
import type { Output, RenderRequest } from "./render-worker.ts";
import RenderWorker from "./render-worker.ts?worker&inline";

const WORKER_TIMEOUT_MS = 90_000;
const MAX_THREADS = 6;
/** A smaller image is ready before six workers can start. */
const MIN_PARALLEL_PIXELS = 500_000;

export function renderPixels(options: RenderOptions): Promise<ImageData> {
  return renderImage(options, "pixels", readPixels);
}

export function renderPng(options: RenderOptions): Promise<Blob> {
  return renderImage(options, "png", canvasToPng);
}

/** Renders in Web Workers, or on the page if the workers fail. */
async function renderImage<Result>(
  options: RenderOptions,
  output: Output,
  readCanvas: (canvas: HTMLCanvasElement) => Result | Promise<Result>,
): Promise<Result> {
  if (window.Worker && window.OffscreenCanvas) {
    try {
      return await renderInWorkers<Result>(options, output);
    } catch (error) {
      console.error(error);
    }
  }
  const canvas = document.createElement("canvas");
  canvas.width = options.width;
  canvas.height = options.height;
  draw(canvas, options);
  return readCanvas(canvas);
}

async function renderInWorkers<Result>(
  options: RenderOptions,
  output: Output,
): Promise<Result> {
  const isSmall = options.width * options.height < MIN_PARALLEL_PIXELS;
  const threads = Math.min(MAX_THREADS, navigator.hardwareConcurrency || 1);
  const jobs = isSmall ? [] : splitIntoJobs(options, threads);
  const parts = await Promise.all(
    jobs.map((job) => runWorker<JobResult>({ task: "compute", options, job })),
  );
  const buffers = parts.map((part) => part.buffer);
  return runWorker<Result>({ task: "draw", options, parts, output }, buffers);
}

/** Sends one request to a new Web Worker. */
function runWorker<Answer>(
  request: RenderRequest,
  transfer: Transferable[] = [],
): Promise<Answer> {
  const worker = new RenderWorker();
  let timer: ReturnType<typeof setTimeout>;
  return new Promise<Answer>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<Answer>) => resolve(event.data);
    worker.onerror = reject;
    timer = setTimeout(() => reject(new Error("timeout")), WORKER_TIMEOUT_MS);
    worker.postMessage(request, transfer);
  }).finally(() => {
    clearTimeout(timer);
    worker.terminate();
  });
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The browser cannot create the PNG"));
    });
  });
}
