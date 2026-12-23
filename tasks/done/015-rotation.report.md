# 015: Rotation of the drawing — report

**Task:** [015-rotation.md](015-rotation.md). **Date:** 2026-12-23. **Commit:** not committed.

**Outcome:** `done`

## Summary

The group "Adjustments" has one more slider, "Rotation", from -180 to 180 degrees with marks at -90, 0 and 90. The preview has two more buttons, "Rotate left 90°" and "Rotate right 90°", beside "Full screen". `createFrame` in `src/engine/frame.ts` gives each frame the angle with its cosine and sine, and the size of the box around the turned image. The drawn models turn through the canvas. The other four models turn through `createPixelMap`, or through the kernel. The link, the `/render` request and the file name contain `rotation` only if it is not 0.

## Plan changes

- `lightStrength` in `src/engine/levels.ts` now calculates each pixel in one way, with and without a rotation. The tables for columns and rows are removed. The hashes prove that the images did not change.
- The interface `ScaleSettings` is now `ViewSettings`, because the rotation is not a scale.
- The test for criterion 3 compares single pixels at 1440 × 1440. In a small image, Bipolar and Phase have a larger difference, because the canvas draws a line thinner than a pixel a little differently in each direction. See "Known limitations".
- The test for criteria 4 and 5 compares the mean color of blocks of 16 × 16 pixels, because the canvas blurs the larger image when it turns this image by -37 degrees.
- The test for criterion 4 also includes Clifford, a portrait image and a square image, so it also proves criterion 5.
- The two buttons are in a new file, `src/ui/components/RotateButtons.tsx`.

## Changed files

- `src/engine/frame.ts` — the setting, the rotation and the visible part of a frame, and `createPixelMap`.
- `src/engine/levels.ts`, `src/engine/scene.ts`, `src/engine/render.ts` — the turned pixels, light and context.
- `assembly/kernel.ts`, `src/engine/kernel.ts`, `src/engine/kernel.wasm` — the cosine and the sine for Bathymetry and Clifford.
- `src/engine/models/bathymetry.ts`, `src/engine/models/clifford.ts` — give them to the kernel. Clifford also has the turn in its TypeScript version.
- `src/engine/models/interference.ts` — more rows for a turned image.
- `src/engine/models/gray.ts` — the rotation does not move the pattern.
- `src/engine/options.ts`, `src/engine/query.ts` — limits, check, link and file name.
- `src/ui/components/RotateButtons.tsx` — new. `src/ui/components/Preview.tsx`, `src/ui/App.tsx`, `src/ui/components/Icon.tsx`, `src/ui/styles.css` — the buttons.
- `src/ui/components/Adjustments.tsx` — the slider with its marks.
- `src/engine/rotation.test.ts` — new. `src/engine/engine.test.ts`, `src/engine/kernel.test.ts`, `src/server/server.test.ts`, `src/ui/App.test.tsx` — tests.
- `README.md` — the new parameter.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 341 passed, 0 failed. Task 014 had 305. Line coverage is 97.54 percent.
- Build: passed, 94.4 kB.
- Criteria:
  1. Passed. `make lint` and `make test` gave exit code 0.
  2. Passed. 403 of 403 hashes are the same: the 312 cases of the criterion, 52 with a zoom of 50 and 200 percent, and 39 with a glow, a line weight and three more shapes.
  3. Passed. `src/engine/rotation.test.ts`, "90 degrees turn a square image clockwise", 13 models, single pixels. The largest difference is 2.6 levels, for Bipolar. It is 0 for the four pixel models.
  4. Passed. `src/engine/rotation.test.ts`, "a turned image shows the drawing up to its corners", 13 models. The test "the visible part is the box around the turned image" checks the size of the visible part for four shapes and seven angles. The largest difference in a measurement at 960 × 540 was 2.0 levels, for Trefoil at -37 degrees. Without a turn, the smallest difference was 8.9.
  5. Passed. The same test, with a portrait image and -37 degrees.
  6. Passed. `src/engine/kernel.test.ts`, "the kernel and TypeScript turn the drawing in the same way", with 30, 90 and -135 degrees.
  7. Passed. `src/engine/engine.test.ts` and `src/server/server.test.ts`.
  8. Passed. `src/ui/App.test.tsx`: "the slider and the two buttons turn the drawing", "a rotation of 0 is the normal value" and "the full view has the buttons for the rotation".
  9. Passed. With three exports at the same time, the slowest was Clifford with a zoom of 300 percent and 45 degrees: 30.5 s. The other 13 took from 1.4 to 8.9 s.
- More: the new light calculation costs about one second at 7680 × 4320. In the same run, Gray–Scott without a rotation took 7.8 s before and 8.8 s after the change, and Clifford 6.5 s and 8.2 s.
- More: 18 planted defects, one at a time, each made a test fail. Two of them are from finding 2 of the review.
- More, in the Browser pane of the Claude app: a click on the right button changed 30 to 120 degrees, a drag of the slider changed the angle to -82 degrees, and the link had both. At 375 × 812 in the full view of the page, the three buttons are at the top right, a click turned the drawing, and the page had no horizontal scroll. The console had no errors.
- More, in the same browser: the button "Download PNG" gave a PNG of Trefoil at 1320 × 2868 for 0, 30 and 90 degrees. The difference from the preview, in blocks, is 0.1 levels. For a wrong angle, it is 7 to 8.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- A look at the 13 models with a rotation of 45 and 90 degrees: open.
- A check of the buttons in the full screen view on an iPhone, also with two fast touches: open.

## Review

One round, by an agent with a fresh context. It found no wrong image. It compared 415 pairs of images without the setting, with 0 differences, and it measured all criteria again. Findings:

1. Must fix: the test for criterion 3 compared blocks of 4 × 4 pixels, but the criterion names pixels. With single pixels at 320 × 320, Bipolar has 5.7 levels and Phase 3.4. Fixed: the test compares single pixels at 1440 × 1440, and the limit of 3 levels is the same. The rotation is not the cause: before this change, a portrait image had 5.4 and 4.4 levels against a landscape image.
2. Must fix, only a test: no test failed for two planted defects, too few columns of Interference and a visible part that is too small. The code was correct. Fixed: a new case with a square image at 45 degrees, and a new test for the visible part. Both defects now make a test fail.
3. Minor: on a preview that is narrower than 150 px, a part of "Rotate left 90°" was outside. Fixed: the buttons use a second line. At 844 × 332 with a 1320 × 2868 image, the three buttons are fully inside.
4. Nit: for a 4:1 image on a phone, the buttons cover a corner of the hint for a wrong size. Recorded in "Known limitations".
5. The report gave a wrong number of planted defects. Fixed.
6. Not a finding, but a question of the reviewer: Safari on an iPhone can zoom the page after two fast touches. The buttons now have `touch-action: manipulation`. Not checked on an iPhone.

After the fixes, `make lint` and `make test` ran again. The numbers in "Checks" are from this run. The code of the engine did not change after the hashes, the export times and the review.

## Known limitations

- One pixel of the slider is about 2.6 degrees with a mouse. The arrow keys change the angle by one degree.
- In the full view of the page, the key Tab does nothing, as before. So a keyboard cannot reach the two buttons there. This view exists only in browsers without a full screen function.
- In an image smaller than about 1000 px, thin lines of Bipolar and Phase look a little different after a turn by 90 degrees.
- For a 4:1 image on a phone, the buttons cover a corner of the hint for a wrong size.
- In an image that is clearly higher than 16:10, Interference has an empty strip at the top with a zoom of 100 percent. This is a limitation from task 008. With a rotation, the strip does not exist.

## Follow-ups

None.
