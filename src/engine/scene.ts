import { createColors, toCss, type Colors, type Rgb } from "./colors.ts";
import {
  createFrame,
  sceneCenter,
  type Frame,
  type ImageSize,
} from "./frame.ts";
import type { Palette, RenderOptions } from "./options.ts";
import type { ModelParameter } from "./parameters.ts";

interface PixelData {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

type SharedContext = Pick<
  CanvasRenderingContext2D,
  | "arc"
  | "beginPath"
  | "bezierCurveTo"
  | "closePath"
  | "createRadialGradient"
  | "ellipse"
  | "fill"
  | "fillRect"
  | "fillStyle"
  | "globalCompositeOperation"
  | "lineCap"
  | "lineTo"
  | "lineWidth"
  | "moveTo"
  | "rotate"
  | "scale"
  | "setTransform"
  | "stroke"
  | "strokeStyle"
  | "translate"
>;

/** The part of the canvas API that a page, a Web Worker and the server share. */
export interface DrawingContext extends SharedContext {
  createImageData(width: number, height: number): PixelData;
  putImageData(pixels: PixelData, x: number, y: number): void;
}

export interface DrawingCanvas {
  width: number;
  height: number;
  getContext(type: "2d"): DrawingContext | null;
}

export type Point = [x: number, y: number];

export interface CurveStyle {
  segments: number;
  color: string;
  /** In scene units, for a line weight of 100 percent. */
  lineWidth: number;
  /** Fills the area inside the curve before the line. */
  fill?: string;
}

/** The contrast of the light at its center. */
export const HALO_CONTRAST = 0.115;

/** Light that fades to nothing at `radius`, in scene units. */
interface Glow {
  x: number;
  y: number;
  radius: number;
  color: Rgb;
  opacity: number;
}

export interface Background {
  color: Rgb;
  glows: Glow[];
}

export interface Scene extends Frame, Colors {
  palette: Palette;
  /** The strength of the background and its light. Normally 1. */
  glow: number;
  context: DrawingContext;
  /** Draws a line through the points for `t` from 0 to 1. */
  drawCurve(style: CurveStyle, pointAt: (t: number) => Point): void;
}

/** The options of a render without the size, because the canvas has it. */
export type SceneOptions = Omit<RenderOptions, keyof ImageSize>;

interface SceneModel {
  /** The main color of the model, in degrees. */
  hue: number;
  hidesBackground?: boolean;
  /** Replaces the background of the dark palette. */
  darkBackground?: Background;
  parameters: ModelParameter[];
}

export function createScene(
  canvas: DrawingCanvas,
  options: SceneOptions,
  model: SceneModel,
): Scene {
  const { palette } = options;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The canvas has no 2D context");
  const { width, height } = canvas;
  const frame = createFrame({ ...options, width, height }, model);
  const seedTurn = frame.shift * 42;
  const colors = createColors(palette, model.hue, options, seedTurn);
  const scene: Scene = {
    ...frame,
    ...colors,
    palette,
    // A covered background is still visible at the edges of the columns of
    // Interference, so the glow must not change it.
    glow: model.hidesBackground ? 1 : (options.glow ?? 100) / 100,
    context,
    drawCurve(style, pointAt) {
      const lineWidth = style.lineWidth * frame.lineWeight;
      drawCurve(context, { ...style, lineWidth }, pointAt);
    },
  };
  const background = palette === "dark" ? model.darkBackground : undefined;
  paintBackground(scene, background);
  context.globalCompositeOperation =
    palette === "light" ? "multiply" : "screen";
  return scene;
}

function drawCurve(
  context: DrawingContext,
  { segments, color, lineWidth, fill }: CurveStyle,
  pointAt: (t: number) => Point,
) {
  context.beginPath();
  context.moveTo(...pointAt(0));
  for (let i = 1; i <= segments; i++) context.lineTo(...pointAt(i / segments));
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  context.lineWidth = lineWidth;
  context.strokeStyle = color;
  context.stroke();
}

/**
 * The background color for a weak glow. At 0 it is black, or white in the light
 * palette.
 */
export function fadeBackground({ palette, glow }: Scene, color: Rgb): Rgb {
  const end = palette === "light" ? 255 : 0;
  const strength = Math.min(1, glow);
  return color.map((value) => end + (value - end) * strength) as Rgb;
}

/** Fills the image, and moves the context to scene units. */
function paintBackground(scene: Scene, background?: Background) {
  const { context, image, scale, glow, rgb, ink, adjust } = scene;
  context.setTransform(1, 0, 0, 1, 0, 0);
  const color = background ? adjust(background.color) : rgb(0.5, 0.014);
  context.fillStyle = toCss(fadeBackground(scene, color), 1);
  context.fillRect(0, 0, image.width, image.height);

  context.translate(image.width / 2, image.height / 2);
  const turn = scene.rotation.angle + (scene.isPortrait ? Math.PI / 2 : 0);
  if (turn !== 0) context.rotate(turn);
  context.scale(scale, scale);
  context.translate(-sceneCenter.x, -sceneCenter.y);

  if (background) {
    for (const light of background.glows) paintGlow(scene, light);
    return;
  }
  const halo = context.createRadialGradient(705, 440, 10, 705, 440, 850);
  // A weak glow is transparent, and a strong one has more contrast.
  const alpha = Math.min(1, glow);
  halo.addColorStop(0, ink(0.28, HALO_CONTRAST * Math.max(1, glow), alpha));
  halo.addColorStop(1, ink(0.68, 0.006, alpha));
  fillVisiblePart(scene, halo);
}

function paintGlow(scene: Scene, { x, y, radius, color, opacity }: Glow) {
  const light = scene.context.createRadialGradient(x, y, 0, x, y, radius);
  const adjusted = scene.adjust(color);
  light.addColorStop(0, toCss(adjusted, Math.min(1, opacity * scene.glow)));
  light.addColorStop(1, toCss(adjusted, 0));
  fillVisiblePart(scene, light);
}

function fillVisiblePart(scene: Scene, gradient: CanvasGradient) {
  const { context, visibleWidth, visibleHeight } = scene;
  context.fillStyle = gradient;
  // One more unit on each side hides the edge.
  context.fillRect(
    sceneCenter.x - 1 - visibleWidth / 2,
    sceneCenter.y - 1 - visibleHeight / 2,
    visibleWidth + 2,
    visibleHeight + 2,
  );
}
