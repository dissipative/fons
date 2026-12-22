import { useEffect, useRef, useState } from "preact/hooks";
import {
  limits,
  models,
  type ModelId,
  type RenderOptions,
} from "../../engine/index.ts";
import { renderBitmap } from "../rendering/render-image.ts";
import { Icon } from "./Icon.tsx";

const PREVIEW_SIDE = 1700;
/** A fast change of the settings starts only one render. */
const RENDER_DELAY_MS = 90;
const SIZE_HINT = `${limits.side.min}–${limits.side.max} px · up to 8K UHD · aspect ratio up to ${limits.aspectRatio}:1`;

interface PreviewProps {
  modelId: ModelId;
  /** Undefined while the settings are not valid. */
  options?: RenderOptions;
}

export function Preview({ modelId, options }: PreviewProps) {
  const stage = useRef<HTMLDivElement>(null);
  const { canvas, status } = usePreviewImage(options);
  const { name, description } = models[modelId];

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else stage.current?.requestFullscreen();
  }

  return (
    <section class="workspace">
      <div class="stage" ref={stage}>
        <canvas ref={canvas} />
        <div class="status" hidden={!status}>
          {status}
        </div>
        <button
          type="button"
          class="expand"
          title="Full screen"
          onClick={toggleFullscreen}
        >
          <Icon name="expand" />
        </button>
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

/** Draws a small version of the image after each change of the options. */
function usePreviewImage(options?: RenderOptions) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<string>();

  useEffect(() => {
    if (!options) return setStatus(SIZE_HINT);
    setStatus("Rendering…");
    let isOutdated = false;

    async function update(options: RenderOptions) {
      try {
        const bitmap = await renderBitmap(fitPreview(options));
        if (!isOutdated) {
          showBitmap(canvas.current, bitmap);
          setStatus(undefined);
        }
        bitmap.close();
      } catch (error) {
        console.error(error);
        if (!isOutdated) setStatus("Render failed");
      }
    }

    const timer = setTimeout(update, RENDER_DELAY_MS, options);
    return () => {
      isOutdated = true;
      clearTimeout(timer);
    };
  }, [options]);

  return { canvas, status };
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

function showBitmap(canvas: HTMLCanvasElement | null, bitmap: ImageBitmap) {
  if (!canvas) return;
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
}
