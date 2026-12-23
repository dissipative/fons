import { createRandom, TAU, type Random } from "./math.ts";
import {
  completeParameters,
  type ModelParameter,
  type ParameterValues,
} from "./parameters.ts";

/** Models draw in a space of 1600 x 900 units around this point. */
export const sceneCenter = { x: 800, y: 450 };

export interface ImageSize {
  width: number;
  height: number;
}

/** The random values that give each seed its own shape. */
export interface Variation {
  /** Two random angles, 0 to TAU. */
  angleA: number;
  angleB: number;
  /** A random number, -0.5 to 0.5. */
  shift: number;
}

/** The choice of the user. Each one is optional. */
export interface ViewSettings {
  /** Makes the image larger or smaller around its center. Normally 100 percent. */
  zoom?: number;
  /** The width of the lines. Normally 100 percent. */
  lineWeight?: number;
  /** Turns the drawing clockwise around the center of the image, in degrees. */
  rotation?: number;
}

/** A clockwise turn. The angle is in radians. */
export interface Rotation {
  angle: number;
  cos: number;
  sin: number;
}

/** Size, scale and random values of one render. */
export interface Frame extends Variation {
  /** The real size of the image. */
  image: ImageSize;
  /** A portrait image is a landscape image that is turned by 90 degrees. */
  isPortrait: boolean;
  /** Size in pixels before the portrait turn, so the width is the long side. */
  width: number;
  height: number;
  /** Pixels in one scene unit. The zoom is a part of it. */
  scale: number;
  /** Factors, normally 1. */
  zoom: number;
  lineWeight: number;
  /** The turn of the drawing. The turn of a portrait image is not a part of it. */
  rotation: Rotation;
  /**
   * The size of the visible part of the scene, in scene units. For a turned
   * drawing, it is the size of the box around this part.
   */
  visibleWidth: number;
  visibleHeight: number;
  seed: number;
  random: Random;
  /** The numbers of the pattern, one for each parameter of the model. */
  parameters: ParameterValues;
}

/** With this seed, the models that come from Form give the original images. */
export const ORIGINAL_SEED = 42;

const original = createVariation(createRandom(ORIGINAL_SEED));

/** How far a frame is from the originals: with `ORIGINAL_SEED`, all values are 0. */
export function differenceFromOriginal(variation: Variation): Variation {
  return {
    angleA: variation.angleA - original.angleA,
    angleB: variation.angleB - original.angleB,
    shift: variation.shift - original.shift,
  };
}

function createVariation(random: Random): Variation {
  // The order of the random numbers is part of the output: a change alters each seed.
  const angleA = random() * TAU;
  const angleB = random() * TAU;
  const shift = random() - 0.5;
  return { angleA, angleB, shift };
}

function createRotation(degrees: number): Rotation {
  const angle = (degrees * Math.PI) / 180;
  return { angle, cos: Math.cos(angle), sin: Math.sin(angle) };
}

/** The options of a render that a frame needs. */
export interface FrameOptions extends ImageSize, ViewSettings {
  seed: number;
  /** The numbers of the pattern that the user changed. */
  parameters?: Partial<ParameterValues>;
}

export function createFrame(
  options: FrameOptions,
  model: { parameters: ModelParameter[] },
): Frame {
  const { seed } = options;
  const image = { width: options.width, height: options.height };
  const random = createRandom(seed);
  const variation = createVariation(random);
  const isPortrait = image.height > image.width;
  const width = isPortrait ? image.height : image.width;
  const height = isPortrait ? image.width : image.height;
  const zoom = (options.zoom ?? 100) / 100;
  const lineWeight = (options.lineWeight ?? 100) / 100;
  const scale = Math.min(width / 1470, height / 900) * zoom;
  const rotation = createRotation(options.rotation ?? 0);
  const [cos, sin] = [Math.abs(rotation.cos), Math.abs(rotation.sin)];
  return {
    image,
    isPortrait,
    width,
    height,
    scale,
    zoom,
    lineWeight,
    rotation,
    visibleWidth: (width * cos + height * sin) / scale,
    visibleHeight: (height * cos + width * sin) / scale,
    seed,
    random,
    parameters: completeParameters(model.parameters, options.parameters, seed),
    ...variation,
  };
}

/**
 * Gives functions that change a pixel to the point of the scene at its center.
 * The pixel is in the image before the portrait turn.
 */
export function createPixelMap({ width, height, scale, rotation }: Frame) {
  const { cos, sin } = rotation;
  const right = (column: number) => column + 0.5 - width / 2;
  const down = (row: number) => row + 0.5 - height / 2;
  return {
    xAt: (column: number, row: number) =>
      sceneCenter.x + (right(column) * cos + down(row) * sin) / scale,
    yAt: (column: number, row: number) =>
      sceneCenter.y + (down(row) * cos - right(column) * sin) / scale,
  };
}
