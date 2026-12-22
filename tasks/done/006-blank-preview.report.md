# 006: Blank preview after a load — report

**Task:** [006-blank-preview.md](006-blank-preview.md). **Date:** 2026-12-22. **Commit:** not committed.

**Outcome:** `done`.

## Summary

The worker now reads the finished image with `getImageData` and transfers the pixels as plain memory. The page puts them on the canvas with `putImageData`. Before, the worker sent an `ImageBitmap`. With the GPU, that is a texture of the worker, and the page stopped the worker before the GPU drew it. `runWorker` did not change: it still stops each worker immediately after an answer, an error or 90 seconds.

## Plan changes

- The two canvas functions, `readPixels` and `showPixels`, are in a new file `pixels.ts`. The worker and the page both use the first, and the preview and the thumbnails both use the second.

## Changed files

- `src/ui/rendering/pixels.ts` — new. Reads the pixels of a canvas, and shows pixels on a canvas.
- `src/ui/rendering/render-worker.ts` — the output `pixels` replaces `bitmap`.
- `src/ui/rendering/render-image.ts` — `renderPixels` replaces `renderBitmap`.
- `src/ui/rendering/thumbnail.ts`, `src/ui/components/Preview.tsx` — show pixels, and close no bitmap.
- `src/ui/rendering/render-image.test.ts` — new, 5 tests.
- `src/ui/App.test.tsx` — the new name of the function, and a test that the preview puts the image on its canvas.

## Checks

All counts are from Chrome 159.0.8154.113 on macOS with 8 cores. A script opened the built page as a local file with Trefoil and Hopf in turn, at 2560 × 1440. It read all pixels of the preview 300 ms after the status text disappeared. A preview is blank if it has fewer than 3 colors. The blank previews that the script recorded in detail had only the value 0, 0, 0, 0. The count runs had no error in the console.

Local:

- Format and lint: passed.
- Tests: 56 of 56 passed. Before the change: 50. Line coverage is 96 percent.
- Build: `dist/index.html`, 67.0 kB. Before the change: 66.8 kB.
- Criteria:
  1. Passed. Headless with the GPU: 0 blank in 120 loads. The old build in the same run: 2 blank in 60 loads. The old build in all runs: 15 blank in 220 loads. The reviewer counted again, also with a different script: 0 blank in 140 loads, and 7 blank in 140 loads of the old build. The old build in all headless runs together: 22 blank in 360 loads. At that rate, 260 good loads by chance have a probability far below 0.01 percent. At the lowest rate of one run, 1 in 60, the probability is 1.3 percent.
  2. Passed. Normal window with a temporary profile: 0 blank in 60 loads. The old build beside it: 1 blank in 60 loads, so the defect is not only in headless Chrome.
  3. Passed. Tests "a worker stops after its answer", "a worker stops after an error, and the page draws the image" and "a silent worker stops after 90 seconds, and the page draws". The clock of the last test is simulated.
  4. Passed. The debugger of Chrome reported 14 workers started and 14 stopped, 0 alive. Two copies of the page with a changed worker gave the same counts: one worker throws an error, the other runs an endless loop with a timeout of 500 ms. In both, the page drew the preview and the 13 thumbnails itself.
  5. Passed. 26 of 26 previews have the same pixel hash in the old and the new page: 13 models at 2560 × 1440 `dark` and 1320 × 2868 `light`, seed 7. A run can also give 25 of 26, see "Known limitations".
  6. Passed. `make check` gave exit code 0.
- Time from the start of the load to the end of the check, median: 547 and 551 ms, old build 547 ms. The value contains the 300 ms wait and the check of the thumbnails, so it shows only a large difference.

Live (deploy, production, real device):

- None.

Skipped:

- The timeout of 90 seconds in a real browser. The endless loop ran with 500 ms.
- The export of the PNG in the browser. Its code did not change.

Needs a person:

- A look at the page in Safari and Firefox: not done. Include a private window, see "Known limitations".

## Review

One round, by an agent with a fresh context. It found no defect in the change, and it repeated the counts, `make check`, the worker counts and the pixel hashes. Findings:

1. No test covered the page half: without `putImageData`, all tests passed. Fixed: two new tests, for the preview and for a thumbnail. In copies of the source, each of the three mutations of the reviewer now makes a test fail.
2. The pixel hash of `trefoil` `light` is not stable in either build. Recorded in "Known limitations".
3. The probability used the more favorable rate. Fixed: the report gives the probability for all runs together and for the lowest rate of one run.
4. A browser with fingerprint protection can change the result of `getImageData`. Not tested. Recorded in "Known limitations".
5. Four small inaccuracies in this report. Fixed.

## Known limitations

- The counts show where the race is, but not which part of Chrome loses the texture. The source of Chrome was not examined.
- In headless Chrome with the GPU, `trefoil` `light` at 1320 × 2868 sometimes has slightly different pixels. The reviewer saw this in 9 of 138 renders of the old build and in 2 of 273 of the new one. The maximum difference is 17 of 255. The cause is not known, and this change does not cause it.
- Some browsers add noise to `getImageData`, or replace its result, as a protection against fingerprints: for example a private window of Safari or Firefox. The preview can then look different. The thumbnails already had this risk, because they use `toDataURL`. This was not tested.

## Follow-ups

None.
