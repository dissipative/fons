// Only for tests: the geometry of an image, without pixels.
import { defaultOptions, draw, type RenderOptions } from "./index.ts";
import type { DrawingCanvas } from "./scene.ts";

export interface CanvasCall {
  name: string;
  values: number[];
  lineWidth: number;
  fillStyle: string;
}

/** Runs a model without a real canvas. `onCall` gets each call of the canvas. */
export function drawWithoutCanvas(
  options: Partial<RenderOptions>,
  [width, height]: [number, number],
  onCall: (call: CanvasCall) => void,
) {
  const state: Record<string, unknown> = { lineWidth: 1, fillStyle: "" };
  const context = new Proxy(state, {
    get:
      (target, name: string) =>
      (...values: number[]) => {
        const lineWidth = target.lineWidth as number;
        const fillStyle = target.fillStyle as string;
        onCall({ name, values, lineWidth, fillStyle });
        return { addColorStop: () => {} };
      },
  });
  const canvas = { width, height, getContext: () => context };
  draw(canvas as unknown as DrawingCanvas, { ...defaultOptions, ...options });
}
