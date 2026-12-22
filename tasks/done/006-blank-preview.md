# 006: Blank preview after a load

**Area:** `src/ui/rendering/`, `src/ui/components/Preview.tsx`. **Depends on:** none.

## Goal

The user opens the page with Trefoil, and the preview stays black. The status text is gone, the console has no error, and the 13 thumbnails are correct. A second load usually shows the image.

The user wants the preview on each load.

## Scope

- Change: how the worker gives the finished image to the page.
- Change: tests for the end of a worker: after an answer, an error and the timeout.
- Do not change: `src/engine/`, `assembly/`, the server, the images, the export of the PNG.

## Plan

### Current mechanism

`runWorker` in `src/ui/rendering/render-image.ts` starts one Web Worker for each request. It calls `worker.terminate()` in `finally`, after an answer, an error or 90 seconds.

For an image, `src/ui/rendering/render-worker.ts` draws on an `OffscreenCanvas` and calls `transferToImageBitmap()`. With the GPU, the bitmap is a reference to a texture that the worker made. It is not a copy of the pixels.

The page draws the bitmap after `terminate()`: `showBitmap` in `Preview.tsx`, and `renderThumbnail` in `thumbnail.ts`. For the preview, the browser sends this draw to the GPU later, with the next frame. A thumbnail reads its pixels immediately with `toDataURL`.

Counts before the plan, in headless Chrome 159 with the GPU, on the built page or on a copy with one changed line:

| Order of events | Blank previews |
| --- | --- |
| `terminate()`, draw (current code) | 13 of 160 loads |
| 50 ms, `terminate()`, draw | 4 of 72 loads |
| `terminate()`, 50 ms, draw | 1 of 12 loads |
| Draw, `terminate()` in the next task | 0 of 72 loads |
| `terminate()`, draw, immediate read of one pixel | 0 of 60 loads |
| The worker sends pixels, `terminate()`, draw | 0 of 60 loads |
| Current code, a new seed on a loaded page, no thumbnail work | 0 of 120 renders |

One sentence holds the cause: the page draws a texture whose owner, the worker, is already stopped. The preview is blank if the stop of the worker wins the race against the GPU.

### Defaults and risks

- Default chosen: the worker reads the pixels with `getImageData` and transfers their buffer. The page puts them on the canvas with `putImageData`. The buffer is plain memory, so the life of the worker has no effect on it.
- Not chosen: `terminate()` after the draw. The page can tell when it called `drawImage`, but not when the GPU read the texture. The count of 0 in 72 loads shows a better order, not a guarantee.
- Not chosen: a fixed delay before `terminate()`. It keeps workers alive and only makes the race less probable.
- Risk: the read of the pixels takes time. Measure the time to the preview before and after.
- Risk: the pixels change. Compare the preview pixels of the two builds.

### Steps

1. `render-worker.ts`: the output `pixels` replaces `bitmap`.
2. `render-image.ts`: `renderPixels` replaces `renderBitmap`, also for the draw on the page without workers.
3. `Preview.tsx`, `thumbnail.ts`: `putImageData`, and no `close()`.
4. `App.test.tsx`: the new name. New `render-image.test.ts`: the answer of the worker, and the end of the worker.

## Validation

`make check`, and a script that loads `dist/index.html` in Chrome, reads the pixels of the preview, and counts the blank ones.

## Done when

1. In headless Chrome with the GPU, 0 of at least 40 loads of `dist/index.html` give a blank preview. In the same run, the build before the change gives at least one.
2. In a normal Chrome window, 0 of at least 40 loads give a blank preview.
3. A test proves that the worker stops after an answer, after an error and after 90 seconds.
4. In Chrome, no worker is alive after the preview and the 13 thumbnails are ready.
5. For the 13 models, the preview pixels are the same before and after the change.
6. `make check` passes.

## Needs a person

- A look at the page in Safari and Firefox.

## Changes
