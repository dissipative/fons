import { useEffect, useRef, useState } from "preact/hooks";
import {
  limits,
  models,
  type ModelId,
  type RenderOptions,
} from "../../engine/index.ts";
import { showPixels } from "../rendering/pixels.ts";
import { renderPixels } from "../rendering/render-image.ts";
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
  const { canvas, status, ratio } = usePreviewImage(options);
  const { name, description } = models[modelId];

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else stage.current?.requestFullscreen();
  }

  return (
    <section class="workspace">
      <div class="stage" ref={stage} style={`--ratio: ${ratio}`}>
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
  /** The width of the shown image divided by its height. */
  const [ratio, setRatio] = useState(options ? ratioOf(options) : 16 / 9);

  useEffect(() => {
    if (!options) return setStatus(SIZE_HINT);
    setStatus("Rendering…");
    let isOutdated = false;

    async function update(options: RenderOptions) {
      try {
        const pixels = await renderPixels(fitPreview(options));
        if (isOutdated) return;
        if (canvas.current) showPixels(canvas.current, pixels);
        setRatio(ratioOf(pixels));
        setStatus(undefined);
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
