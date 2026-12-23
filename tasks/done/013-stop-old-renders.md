# 013: Stop the render of old settings

**Area:** `src/ui/rendering/render-image.ts`, `src/ui/components/Preview.tsx`. **Depends on:** 006.

## Goal

The owner touches the button "Random" many times in a row, and the page uses the full processor. The owner proposed to lock the button during a render.

A new change of the settings stops the render of the old settings. So only one render of the preview uses the processor, for the button and also for the sliders. The button does not need a lock.

## Scope

- Change: the preview stops all Web Workers of the old render when the settings change, or when they become bad.
- Do not change: the image, the export of the PNG, the thumbnails, the server.
- Do not add: a lock of the button.

## Plan

### Current mechanism

`usePreviewImage` in `src/ui/components/Preview.tsx` waits 90 ms after a change and then calls `renderPixels`. A new change sets `isOutdated`, and the page ignores the result of the old render. But the workers of the old render continue to the end. In Chrome 159 with 8 cores, ten clicks with a pause of 150 ms on Gray–Scott had 29 workers at the same time. One render has maximum 6.

### Defaults and risks

- Default chosen: a stop in place of a lock. A lock helps only for one button, and a slider has the same problem. With a lock, the user must also wait for each image.
- Default chosen: `renderPixels` gets an `AbortSignal`, the standard way to stop work in a browser.
- Risk: after an error in a worker, the page draws the image itself. It must not do this after a stop.
- Risk: a stop is not an error, so the console and the status must not show one.

### Steps

1. `src/ui/rendering/render-image.ts`: the signal goes to each worker.
2. `src/ui/components/Preview.tsx`: one `AbortController` for each change.
3. Tests.

## Validation

`make check`, and the number of workers in Chrome during fast clicks, before and after the change.

## Done when

1. `make check` passes.
2. A test proves that a stop ends all workers of a render, starts no new one, does not draw on the page and writes nothing to the console.
3. A test of the page proves that a new change stops the old render, and that the new image appears without an error.
4. In Chrome, ten clicks on "Random" with a pause of 150 ms never have more workers at the same time than one click, for Gray–Scott, Clifford and Julia.

## Needs a person

- None.

## Changes
