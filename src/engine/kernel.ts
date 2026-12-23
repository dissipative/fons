import type { JobResult } from "./levels.ts";

/** The functions of kernel.wasm. */
export interface Kernel {
  memory: WebAssembly.Memory;
  /** Writes 16-bit results from address 0. */
  bathymetry(
    width: number,
    height: number,
    fromRow: number,
    toRow: number,
    scale: number,
    turnCos: number,
    turnSin: number,
    angleA: number,
    angleB: number,
    lineWidth: number,
    contours: number,
    folds: number,
  ): void;
  /** Adds to the 16-bit results from address 0. */
  clifford(
    width: number,
    height: number,
    scale: number,
    turnCos: number,
    turnSin: number,
    u: number,
    v: number,
    orbitPair: number,
  ): void;
  /** Works on four grids from address 0, and gives the address of the result. */
  react(
    width: number,
    height: number,
    steps: number,
    feedRate: number,
    removalRate: number,
  ): number;
}

const MEMORY_PAGE_BYTES = 65536;

/**
 * Prepares kernel.wasm. Without WebAssembly SIMD the result is undefined, and
 * the engine then runs its own version of the same formulas.
 */
export function loadKernel(bytes: BufferSource): Kernel | undefined {
  if (typeof WebAssembly === "undefined" || !WebAssembly.validate(bytes)) {
    return undefined;
  }
  const { exports } = new WebAssembly.Instance(new WebAssembly.Module(bytes));
  return exports as unknown as Kernel;
}

/** Makes room for `length` results. The view shows the memory of the kernel. */
export function reserveResults({ memory }: Kernel, length: number): JobResult {
  growMemory(memory, length * Uint16Array.BYTES_PER_ELEMENT);
  return new Uint16Array(memory.buffer, 0, length);
}

export function growMemory(memory: WebAssembly.Memory, bytes: number) {
  const missingBytes = bytes - memory.buffer.byteLength;
  if (missingBytes > 0)
    memory.grow(Math.ceil(missingBytes / MEMORY_PAGE_BYTES));
}
