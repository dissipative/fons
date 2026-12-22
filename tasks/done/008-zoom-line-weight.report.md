# 008: Zoom and line weight — report

**Task:** [008-zoom-line-weight.md](008-zoom-line-weight.md). **Date:** 2026-12-22. **Commit:** not committed.

**Outcome:** `done`

## Summary

The panel has two more sliders: "Line weight", 25 to 400 percent, and "Zoom", 50 to 300 percent. All five sliders are in one group "Adjustments" with one reset button. `createFrame` in `src/engine/frame.ts` multiplies its scale by the zoom, so all models get it in the same way. `drawCurve`, Bipolar, Interference and Bathymetry multiply the width of their lines by the line weight. The link, the `/render` request and the file name contain the two settings only if they are not 100.

## Plan changes

- `createScene` in `src/engine/scene.ts` now gets the options of the render and the model. Before, `draw` copied each value into a separate object, and each new setting made this object longer.
- The kernel gets the width of a line in scene units, not the line weight. So the number 0.29 is only in `src/engine/models/bathymetry.ts`.
- The two sliders make the panel 56 px higher. The plan said 48 px.

## Changed files

- `src/engine/frame.ts` — the two settings, and the factors `zoom` and `lineWeight` in a frame.
- `src/engine/scene.ts`, `src/engine/render.ts` — pass the options, and use the line weight in `drawCurve`.
- `src/engine/models/model.ts` — `hasLines`, and `countUnits` gets the frame. Eight models have the mark `hasLines`.
- `src/engine/models/clifford.ts` — more orbits for a zoom above 100, and a factor for the hits.
- `src/engine/models/gray.ts` — the zoom does not move the pattern.
- `src/engine/models/interference.ts` — more rows for a zoom below 100, enough columns for a wide image, and the line weight.
- `src/engine/models/bipolar.ts`, `src/engine/models/bathymetry.ts` — the line weight.
- `assembly/kernel.ts`, `src/engine/kernel.ts`, `src/engine/kernel.wasm` — the line width of Bathymetry.
- `src/engine/options.ts`, `src/engine/query.ts`, `src/engine/index.ts` — limits, check, link and file name.
- `src/ui/components/Adjustments.tsx` — was `ColorSliders.tsx`. `src/ui/components/SettingsForm.tsx` uses it.
- `src/engine/scale.test.ts` — new. `src/engine/engine.test.ts`, `src/engine/kernel.test.ts`, `src/server/server.test.ts`, `src/ui/App.test.tsx` — tests.
- `README.md` — the new parameters.
- `tasks/todo/009-model-parameters.md`, `tasks/todo/010-background-glow.md`, `tasks/todo/011-preview-strips.md` — new tasks that the owner asked for.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 170 passed, 0 failed. Before the change: 133. Line coverage is 96.9 percent, before 96.8.
- Build: `dist/index.html`, 82.3 kB.
- Criteria:
  1. Passed. `make lint` and `make test` gave exit code 0. The tests had a memory peak of 2.2 GB.
  2. Passed. 312 of 312 hashes are the same. Interference is also the same in five more shapes and two palettes.
  3. Passed. `src/engine/scale.test.ts`, "a zoom of 200 percent gives the center of a larger image", 12 models.
  4. Passed. `src/engine/scale.test.ts`, "clifford: a zoom keeps the brightness".
  5. Passed. `src/engine/scale.test.ts`: "the line weight changes each line by the same factor" for the nine drawn models, and "the line weight changes only a model with lines" for the four parallel models.
  6. Passed. `src/engine/kernel.test.ts`, "bathymetry: the kernel and TypeScript have the same line weight".
  7. Passed. `src/engine/engine.test.ts` and `src/server/server.test.ts`.
  8. Passed. `src/ui/App.test.tsx`: "the zoom and the line weight change the link, except the normal value", "the line weight has no use for a model without lines" and "a slider sets a color, and a button removes all color settings".
  9. Passed. 34 s. With a zoom of 100 percent, the export takes 9 s.
- More: 15 planted defects, one at a time, each made a test fail. Eight of them are from the findings of the review.
- More, in the Browser pane of the Claude app (Chromium 156): a drag with the mouse changed the zoom, a click changed the line weight, and the link had both. The distances between the parts of the panel are 18 px. At 390 px, the page has no horizontal scroll. The console had no errors.
- More: the preview of Clifford needs 0.5 s with a zoom of 300 percent, and 0.3 s with 100 percent.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- A look at the 13 models with a zoom of 50 and 300 percent, and at the models with lines with a line weight of 25 and 400 percent: open.

## Review

One round, by an agent with a fresh context. It confirmed criteria 1 to 7 and 9 with its own measurements, and criterion 8 without the reset of the zoom. Findings:

1. Must fix, only a test: the test of the reset button set the zoom back to 100 before the click. Fixed: the zoom is 150 at the click. The button was correct.
2. Minor: with a small zoom, the columns of Interference did not reach the side edges of a wide image. The gap was 3 px at 3440 × 1440 and 25 px at 7680 × 1920. Fixed. A new test compares the positions of the columns with the visible part for four shapes.
3. Minor: no test failed for three planted defects: the brightness of Clifford with a zoom below 100, the position of Gray–Scott in a narrow image, and a line weight of 401. Fixed: each defect now makes a test fail.
4. Minor: task 011 had the numbers from before this change. Fixed.
5. Nit: the limitation of Interference in this report was not exact. Fixed.
6. Nit: the sliders have a step of 5, so a link with `zoom=123` shows the thumb at 125. Recorded in "Known limitations".
7. Nit: no test failed for a disabled zoom in the `mono` palette. Fixed.

After the fixes, all checks ran again. The numbers in "Checks" are from this run, except the export time of criterion 9, the preview times and the checks in the browser. The code of these parts did not change.

## Known limitations

- Above a zoom of 200 percent, Clifford has more noise, because the number of its points does not grow more.
- Canopy with a thick line has bright dots at the joints, because the ends of two lines overlap. With the normal line weight they are small.
- In an image that is clearly higher than 16:10, Interference has an empty strip at the top with a zoom from 100 to about 130 percent. At 1200 × 900 it has 34 rows, and at 1000 × 1000 it has 154 rows. The strip at 100 percent is the same as before this task. The screens in the list of resolutions do not have it.
- The two sliders have a step of 5. For a link with another value, for example `zoom=123`, the thumb is at 125. The text, the link and the image have the exact value.
- At a width of 1440 px, the preview area is now 985 × 610 px, so a 16:9 image has a dark strip of about 28 px above and below. Task 011 removes the strips.

## Follow-ups

- Tasks 009, 010 and 011.
