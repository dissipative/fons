import { createFrame, type ImageSize } from "./frame.ts";
import type { Kernel } from "./kernel.ts";
import { paintLevels, type JobRange, type JobResult } from "./levels.ts";
import { models, type ModelId } from "./models/index.ts";
import { isParallel } from "./models/model.ts";
import type { RenderOptions } from "./options.ts";
import { createScene, type DrawingCanvas } from "./scene.ts";

/**
 * Splits the slow part of a render into jobs for `computeJob`. The list is
 * empty for a model that cannot run in parallel.
 */
export function splitIntoJobs(
  { id, width, height }: ImageSize & { id: ModelId },
  threads: number,
): JobRange[] {
  const model = models[id];
  if (!isParallel(model)) return [];
  const total = model.countUnits(Math.min(width, height));
  const length = Math.min(threads, total);
  return Array.from({ length }, (_, job) => ({
    from: Math.floor((job * total) / length),
    to: Math.floor(((job + 1) * total) / length),
  }));
}

export function computeJob(
  { id, seed, width, height }: RenderOptions,
  job: JobRange,
  kernel?: Kernel,
): JobResult {
  const model = models[id];
  if (!isParallel(model)) throw new Error(`The model ${id} has no jobs`);
  return model.compute(createFrame(seed, { width, height }), job, kernel);
}

export interface FinishedWork {
  kernel?: Kernel;
  /** The results of all jobs. Without them, `draw` runs the jobs itself. */
  parts?: JobResult[];
}

/** Draws an image. The size of the canvas sets the size of the image. */
export function draw(
  canvas: DrawingCanvas,
  options: Omit<RenderOptions, keyof ImageSize>,
  { kernel, parts = [] }: FinishedWork = {},
) {
  const { id, palette, seed, hue, hueRange, saturation } = options;
  const model = models[id];
  const scene = createScene(canvas, {
    palette,
    seed,
    modelHue: model.hue,
    colorSettings: { hue, hueRange, saturation },
    darkBackground: model.darkBackground,
  });
  if (!isParallel(model)) return model.draw(scene);
  const { width, height } = canvas;
  const jobOptions = { id, palette, seed, width, height };
  const results = parts.length
    ? parts
    : splitIntoJobs(jobOptions, 1).map((job) =>
        computeJob(jobOptions, job, kernel),
      );
  paintLevels(scene, model.merge(results), model);
}
