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
/** How long a worker can continue after an abort. */
const ABORT_TIMEOUT_MS = 2000;
const MAX_THREADS = 6;
/** A smaller image is ready before six workers can start. */
const MIN_PARALLEL_PIXELS = 500_000;

/**
 * After an abort, this starts no new worker, and it ends when the running workers
 * end. It does not terminate them before, because Chrome lets a busy worker
 * continue for up to 2 seconds, and then nobody knows when the processor is free.
 */
export function renderPixels(
  options: RenderOptions,
  signal?: AbortSignal,
): Promise<ImageData> {
  return renderImage(options, "pixels", readPixels, signal);
}

export function renderPng(options: RenderOptions): Promise<Blob> {
  return renderImage(options, "png", canvasToPng);
}

/** Renders in Web Workers, or on the page if the workers fail. */
async function renderImage<Result>(
  options: RenderOptions,
  output: Output,
  readCanvas: (canvas: HTMLCanvasElement) => Result | Promise<Result>,
  signal?: AbortSignal,
): Promise<Result> {
  if (window.Worker && window.OffscreenCanvas) {
    try {
      return await renderInWorkers<Result>(options, output, signal);
    } catch (error) {
      // Nobody waits for this image, so the page must not draw it itself.
      signal?.throwIfAborted();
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
  signal?: AbortSignal,
): Promise<Result> {
  const isSmall = options.width * options.height < MIN_PARALLEL_PIXELS;
  const threads = Math.min(MAX_THREADS, navigator.hardwareConcurrency || 1);
  const jobs = isSmall ? [] : splitIntoJobs(options, threads);
  const parts = await Promise.all(
    jobs.map((job) =>
      runWorker<JobResult>({ task: "compute", options, job }, { signal }),
    ),
  );
  const transfer = parts.map((part) => part.buffer);
  const request = { task: "draw", options, parts, output } as const;
  return runWorker<Result>(request, { transfer, signal });
}

interface WorkerOptions {
  transfer?: Transferable[];
  signal?: AbortSignal;
}

/** Sends one request to a new Web Worker. */
async function runWorker<Answer>(
  request: RenderRequest,
  { transfer = [], signal }: WorkerOptions,
): Promise<Answer> {
  signal?.throwIfAborted();
  const worker = new RenderWorker();
  let timer: ReturnType<typeof setTimeout>;
  let onAbort = () => {};
  return new Promise<Answer>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<Answer>) => resolve(event.data);
    worker.onerror = reject;
    onAbort = () => {
      clearTimeout(timer);
      timer = setTimeout(() => reject(signal?.reason), ABORT_TIMEOUT_MS);
    };
    signal?.addEventListener("abort", onAbort);
    timer = setTimeout(() => reject(new Error("timeout")), WORKER_TIMEOUT_MS);
    worker.postMessage(request, transfer);
  }).finally(() => {
    signal?.removeEventListener("abort", onAbort);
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
