import type { Frame } from "../frame.ts";
import type { Kernel } from "../kernel.ts";
import type { JobResult, Levels, LevelStyle, JobRange } from "../levels.ts";
import type { ModelParameter } from "../parameters.ts";
import type { Background, Scene } from "../scene.ts";

interface ModelInfo {
  name: string;
  description: string;
  /** The main color, in degrees. */
  hue: number;
  /** The model consists of lines, so the line weight changes it. */
  hasLines?: boolean;
  /** The model covers the background, so the glow does not change it. */
  hidesBackground?: boolean;
  /** The numbers of the pattern that the user can change. */
  parameters: ModelParameter[];
  /** The background of the original image, for the dark palette. */
  darkBackground?: Background;
}

/** Draws the full image in one step. */
export interface DrawnModel extends ModelInfo {
  draw(scene: Scene): void;
}

/** Has a slow part that can run in parallel jobs. */
export interface ParallelModel extends ModelInfo, LevelStyle {
  /** The number of units that the jobs share, for example rows. */
  countUnits(frame: Frame): number;
  compute(frame: Frame, job: JobRange, kernel?: Kernel): JobResult;
  merge(parts: JobResult[]): Levels;
}

export type Model = DrawnModel | ParallelModel;

export function isParallel(model: Model): model is ParallelModel {
  return "compute" in model;
}
