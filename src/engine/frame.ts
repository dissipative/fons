import { createRandom, TAU, type Random } from "./math.ts";

/** Models draw in a space of 1600 x 900 units around this point. */
export const sceneCenter = { x: 800, y: 450 };

export interface ImageSize {
  width: number;
  height: number;
}

/** Size, scale and random values of one render. */
export interface Frame {
  /** The real size of the image. */
  image: ImageSize;
  /** A portrait image is a landscape image that is turned by 90 degrees. */
  isPortrait: boolean;
  /** Size in pixels before the portrait turn, so the width is the long side. */
  width: number;
  height: number;
  /** Pixels in one scene unit. */
  scale: number;
  /** The part of the scene that is visible, in scene units. */
  visibleWidth: number;
  visibleHeight: number;
  seed: number;
  random: Random;
  /** Two random angles, 0 to TAU. */
  angleA: number;
  angleB: number;
  /** A random number, -0.5 to 0.5. */
  shift: number;
}

export function createFrame(seed: number, image: ImageSize): Frame {
  const random = createRandom(seed);
  // The order of the random numbers is part of the output: a change alters each seed.
  const angleA = random() * TAU;
  const angleB = random() * TAU;
  const shift = random() - 0.5;
  const isPortrait = image.height > image.width;
  const width = isPortrait ? image.height : image.width;
  const height = isPortrait ? image.width : image.height;
  const scale = Math.min(width / 1470, height / 900);
  return {
    image,
    isPortrait,
    width,
    height,
    scale,
    visibleWidth: width / scale,
    visibleHeight: height / scale,
    seed,
    random,
    angleA,
    angleB,
    shift,
  };
}
