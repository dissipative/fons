import type { Frame } from "../frame.ts";
import type { Kernel } from "../kernel.ts";
import type { JobResult, Levels, JobRange } from "../levels.ts";
import type { Scene } from "../scene.ts";

interface ModelInfo {
  name: string;
  description: string;
  /** The main color, in degrees. */
  hue: number;
}

/** Draws the full image in one step. */
export interface DrawnModel extends ModelInfo {
  draw(scene: Scene): void;
}

/** Has a slow part that can run in parallel jobs. */
export interface ParallelModel extends ModelInfo {
  /** The number of units that the jobs share, for example rows. */
  countUnits(height: number): number;
  compute(frame: Frame, job: JobRange, kernel?: Kernel): JobResult;
  merge(parts: JobResult[]): Levels;
}

export type Model = DrawnModel | ParallelModel;

export function isParallel(model: Model): model is ParallelModel {
  return "compute" in model;
}
