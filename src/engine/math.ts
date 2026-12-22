export const TAU = Math.PI * 2;

/** Gives the next number from 0 to 1. The same seed always gives the same numbers. */
export type Random = () => number;

export function createRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
