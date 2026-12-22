import type { JobResult } from "./levels.ts";

/** The functions of kernel.wasm. They write 16-bit results from address 0. */
export interface Kernel {
  memory: WebAssembly.Memory;
  bathymetry(
    width: number,
    height: number,
    fromRow: number,
    toRow: number,
    scale: number,
    angleA: number,
    angleB: number,
  ): void;
  clifford(
    width: number,
    height: number,
    scale: number,
    u: number,
    v: number,
    orbitPair: number,
  ): void;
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
  const missingBytes =
    length * Uint16Array.BYTES_PER_ELEMENT - memory.buffer.byteLength;
  if (missingBytes > 0)
    memory.grow(Math.ceil(missingBytes / MEMORY_PAGE_BYTES));
  return new Uint16Array(memory.buffer, 0, length);
}
