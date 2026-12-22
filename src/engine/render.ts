import { createFrame, type ImageSize, type ScaleSettings } from "./frame.ts";
import type { Kernel } from "./kernel.ts";
import { paintLevels, type JobRange, type JobResult } from "./levels.ts";
import { models, type ModelId } from "./models/index.ts";
import { isParallel } from "./models/model.ts";
import type { RenderOptions } from "./options.ts";
import { createScene, type DrawingCanvas, type SceneOptions } from "./scene.ts";

/**
 * Splits the slow part of a render into jobs for `computeJob`. The list is
 * empty for a model that cannot run in parallel.
 */
export function splitIntoJobs(
  options: ImageSize & ScaleSettings & { id: ModelId },
  threads: number,
): JobRange[] {
  const model = models[options.id];
  if (!isParallel(model)) return [];
  const total = model.countUnits(createFrame(0, options, options));
  const length = Math.min(threads, total);
  return Array.from({ length }, (_, job) => ({
    from: Math.floor((job * total) / length),
    to: Math.floor(((job + 1) * total) / length),
  }));
}

export function computeJob(
  options: RenderOptions,
  job: JobRange,
  kernel?: Kernel,
): JobResult {
  const model = models[options.id];
  if (!isParallel(model))
    throw new Error(`The model ${options.id} has no jobs`);
  return model.compute(
    createFrame(options.seed, options, options),
    job,
    kernel,
  );
}

export interface FinishedWork {
  kernel?: Kernel;
  /** The results of all jobs. Without them, `draw` runs the jobs itself. */
  parts?: JobResult[];
}

/** Draws an image. The size of the canvas sets the size of the image. */
export function draw(
  canvas: DrawingCanvas,
  options: SceneOptions,
  { kernel, parts = [] }: FinishedWork = {},
) {
  const model = models[options.id];
  const scene = createScene(canvas, options, model);
  if (!isParallel(model)) return model.draw(scene);
  const { width, height } = canvas;
  const jobOptions = { ...options, width, height };
  const results = parts.length
    ? parts
    : splitIntoJobs(jobOptions, 1).map((job) =>
        computeJob(jobOptions, job, kernel),
      );
  paintLevels(scene, model.merge(results), model);
}
