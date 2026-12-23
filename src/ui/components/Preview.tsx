import type { RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import {
  limits,
  models,
  type ModelId,
  type RenderOptions,
} from "../../engine/index.ts";
import { showPixels } from "../rendering/pixels.ts";
import { renderPixels } from "../rendering/render-image.ts";
import { Icon } from "./Icon.tsx";
import { RotateButtons } from "./RotateButtons.tsx";

const PREVIEW_SIDE = 1700;
/** A fast change of the settings starts only one render. */
const RENDER_DELAY_MS = 90;
const SIZE_HINT = `${limits.side.min}–${limits.side.max} px · up to 8K UHD · aspect ratio up to ${limits.aspectRatio}:1`;

interface PreviewProps {
  modelId: ModelId;
  /** Undefined while the settings are not valid. */
  options?: RenderOptions;
  /** The current angle in degrees. */
  rotation: number;
  onRotate: (rotation: number) => void;
}

export function Preview(props: PreviewProps) {
  const { modelId, options, rotation, onRotate } = props;
  const stage = useRef<HTMLDivElement>(null);
  const { canvas, status, ratio } = usePreviewImage(options);
  const { isFullView, toggleFullscreen } = useFullscreen(stage);
  const { name, description } = models[modelId];

  return (
    <section class="workspace">
      <div class="stage" ref={stage} style={`--ratio: ${ratio}`}>
        <div class={isFullView ? "full-view" : "view"}>
          <canvas ref={canvas} />
          <div class="status" hidden={!status}>
            {status}
          </div>
          <div class="stage-buttons">
            <RotateButtons rotation={rotation} onRotate={onRotate} />
            <button
              type="button"
              title={isFullView ? "Close full screen" : "Full screen"}
              onClick={toggleFullscreen}
            >
              <Icon name={isFullView ? "close" : "expand"} />
            </button>
          </div>
        </div>
      </div>
      <div class="row">
        <div class="caption">
          <h1>{name}</h1>
          <span>{description}</span>
        </div>
        <div class="tag">
          {options
            ? `${options.width} × ${options.height}`
            : "Check the settings"}
        </div>
      </div>
    </section>
  );
}

/** Uses the full screen view of the browser, or a view of the page itself. */
function useFullscreen(element: RefObject<HTMLElement | null>) {
  const [isFullView, setIsFullView] = useState(false);

  useLayoutEffect(() => {
    if (!isFullView) return;
    const { scrollX, scrollY } = window;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsFullView(false);
      // Focus on a hidden control scrolls the page behind the view.
      if (event.key === "Tab") event.preventDefault();
    }
    addEventListener("keydown", onKeyDown);
    return () => {
      removeEventListener("keydown", onKeyDown);
      // Safari on an iPhone moves the page when the user zooms in the view.
      scrollTo(scrollX, scrollY);
    };
  }, [isFullView]);

  async function toggleFullscreen() {
    if (isFullView) return setIsFullView(false);
    if (document.fullscreenElement) return document.exitFullscreen();
    try {
      await element.current?.requestFullscreen();
    } catch {
      // Safari on an iPhone does not have this function, and a browser can
      // refuse it.
      setIsFullView(true);
    }
  }

  return { isFullView, toggleFullscreen };
}

/** Draws a small version of the image after each change of the options. */
function usePreviewImage(options?: RenderOptions) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<string>();
  /** The width of the shown image divided by its height. */
  const [ratio, setRatio] = useState(options ? ratioOf(options) : 16 / 9);
  /** Ends when the last render does not use the processor. */
  const lastRender = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    if (!options) return setStatus(SIZE_HINT);
    setStatus("Rendering…");
    const change = new AbortController();
    const { signal } = change;

    async function update(options: RenderOptions) {
      // One render at a time. After fast changes, only the newest one starts.
      await lastRender.current;
      if (signal.aborted) return;
      const render = renderPixels(fitPreview(options), signal);
      lastRender.current = render.catch(() => {});
      try {
        const pixels = await render;
        if (signal.aborted) return;
        if (canvas.current) showPixels(canvas.current, pixels);
        setRatio(ratioOf(pixels));
        setStatus(undefined);
      } catch (error) {
        if (signal.aborted) return;
        console.error(error);
        setStatus("Render failed");
      }
    }

    const timer = setTimeout(update, RENDER_DELAY_MS, options);
    return () => {
      clearTimeout(timer);
      change.abort();
    };
  }, [options]);

  return { canvas, status, ratio };
}

function ratioOf({ width, height }: { width: number; height: number }) {
  return width / height;
}

function fitPreview(options: RenderOptions): RenderOptions {
  const { width, height } = options;
  const scale = Math.min(1, PREVIEW_SIDE / Math.max(width, height));
  return {
    ...options,
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}
