# 007: Color settings and a straight panel — report

**Task:** [007-color-settings.md](007-color-settings.md). **Date:** 2026-12-22. **Commit:** not committed.

**Outcome:** `done`

## Summary

The panel has three new sliders: "Hue", "Color range" and "Saturation". They show "Auto" until the user moves them, and a button removes all three settings. `createColors` in `src/engine/colors.ts` uses the settings for the calculated colors. Its new function `adjust` applies them to the fixed colors of the eight originals in the `dark` palette. The link, the `/render` request and the file name contain only the settings that are set. The parts of the panel are in line, and the samples of the palettes show the colors of the selected model.

## Plan changes

- `src/ui/styles.css` gives a `select` the same left padding as an `input`, 13 px. The 4 px that Chrome adds disappear together with its arrow, so no correction is necessary.
- `src/ui/App.test.tsx` waits 300 ms before it reads the link, because the page now writes the link after a pause. The expected links in the old tests did not change.
- The test of the main color measures the 5 percent of the pixels with the most contrast. The first version measured all pixels and failed for Trefoil. The dark background of the originals of Trefoil, Vogel and Julia is about 70° away from the main color, and it keeps this distance.

- The planned file `src/ui/components/ColorSettings.tsx` is `ColorSliders.tsx`, because `ColorSettings` is the name of the type.
- `src/engine/engine.test.ts` and `src/engine/kernel.test.ts` compare images with `Buffer.equals` in place of `assert.deepEqual`. The owner asked for this after a test run used about 180 GB of memory. If two arrays are different, `deepEqual` describes the difference, and its memory grows with the square of the length: 43 MB for 1000 numbers, 299 MB for 3000. A small image has 230,400 numbers. With a planted defect, the two tests now fail in 2 seconds with a peak of 403 MB.

## Changed files

- `src/engine/colors.ts` — `ColorSettings`, `automaticColors`, `adjust`, and the conversion to HSL.
- `src/engine/scene.ts`, `src/engine/levels.ts`, `src/engine/render.ts` — pass the settings, and adjust the backgrounds and the soft light.
- `src/engine/models/` — `bathymetry.ts`, `bipolar.ts`, `clifford.ts`, `gray.ts`, `julia.ts`, `phase.ts`, `trefoil.ts` and `vogel.ts` adjust their original colors.
- `src/engine/options.ts`, `src/engine/query.ts`, `src/engine/index.ts` — limits, check, link and file name.
- `src/ui/components/ColorSliders.tsx` — new. The three sliders and the button.
- `src/ui/components/PalettePicker.tsx`, `src/ui/components/SettingsForm.tsx` — the samples and the new part of the panel.
- `src/ui/hooks/useSettings.ts` — writes the link 300 ms after the last valid change.
- `src/ui/styles.css` — the positions in the panel, and the sliders.
- `src/engine/colors.test.ts` — new. `src/engine/engine.test.ts`, `src/engine/kernel.test.ts`, `src/server/server.test.ts`, `src/ui/App.test.tsx` — tests.
- `README.md` — the new parameters.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 133 passed, 0 failed. Before the change: 84. Line coverage is 96.8 percent, before 96.5.
- Build: `dist/index.html`, 81.3 kB.
- Criteria:
  1. Passed. `make lint` and `make test` ran at the same time, and both gave exit code 0.
  2. Passed. 312 of 312 hashes are the same. These renders use `@napi-rs/canvas`. In Chromium 156, 17 more comparisons of the old and the new engine in the `dark` palette also have no different value: 13 models at 1280 × 720, and Trefoil at 1700 × 956 and 5120 × 2880 with seeds 42 and 7.
  3. Passed. `src/engine/colors.test.ts`, "gets the main color of the user", 13 models.
  4. Passed. `src/engine/colors.test.ts`, "has no color with a saturation of 0", 13 models.
  5. Passed. `src/engine/colors.test.ts`, "keeps its original colors with the automatic values", the eight models with original colors. All pixels are equal. With a wrong lightness, hue or saturation in `adjust`, all eight tests fail.
  6. Passed. `src/engine/engine.test.ts` and `src/server/server.test.ts`.
  7. Passed. `src/ui/App.test.tsx`, six new tests.
  8. Passed. In the Browser pane of the Claude app (Chromium 156), 200 changes in about 2 seconds gave one change of the link, with the last value.
  9. Passed in Chrome 159 and in Chromium 156. Chrome had the three widths in frames, minus 4 px for the frame border.

| Width | Between the parts | Sample: side, top | Reset icon to the edge | Left padding: list, seed |
| --- | --- | --- | --- | --- |
| 1773 | 18 px | 6 px, 6 px | 0.3 px | 13 px, 13 px |
| 900 | 18 px | 6 px, 6 px | 0.3 px | 13 px, 13 px |
| 390 | 14 px | 6 px, 6 px | 0.3 px | 13 px, 13 px |

The arrow is 13 px from the frame. This value and the equal text positions are also visible in a screenshot of Chrome 159.

- More: before the review, four planted defects, one at a time, each made 2 to 25 tests in `src/engine/colors.test.ts` fail.
- More: a drag with the mouse, a click and an arrow key changed the sliders in the page. The palette `mono` disabled them. The console had no errors.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- A look at the colors of the 13 models with some values of the sliders: open.
- A look at the panel in Safari and Firefox: open.
- A decision about the size of the preview area: done. The owner keeps the higher area.

## Review

One round, by an agent with a fresh context. It confirmed criteria 1 to 4 and 6 to 9 with its own measurements, and did not confirm criterion 5. Findings:

1. Must fix: `draw` passed the width and the height together with the color settings, so `adjust` calculated each original color also without settings. In the browser, Trefoil had up to 1618 values with a difference of 1 level. Fixed: `createColors` reads only its three settings. A new test fails for the old code.
2. Must fix: because of finding 1, the test of criterion 5 compared two calculated images and could not fail. Fixed together with finding 1. The three defects of the reviewer now make all eight tests fail.
3. Must fix, or the owner decides: the panel is 114 px higher, and the preview area stretches with it. The scope forbade a change of its size. The owner accepted the change on 2026-12-22. At a width of 1440 px, the area is now 985 × 554 px, which is 16:9, and the dark strips are gone. At 900 px, it is 529 × 544 px, and the dark strips above and below the image grow from about 66 to 123 px. At 1773 and 390 px, the size is the same.
4. Minor: a bad value within 300 ms after a valid change removed the valid change from the link. Fixed, with a new test that fails for the old code.
5. Nit: the test of a fast slider also passed without a pause. Fixed: the clock of the test moves 10 ms between the changes.
6. Nit: two inaccuracies in this report. Fixed.
7. Nit: the automatic position of the hue slider ignores the turn of the seed. Recorded in "Known limitations".

After the fixes, all checks ran again. The numbers in "Checks" are from this run.

## Known limitations

- In the `dark` palette, the backgrounds of Trefoil, Vogel and Julia keep their distance of about 70° from the main color. For example, a blue Trefoil has a dark green background at the edge. A smaller color range brings the two colors together.
- The original colors of Bathymetry are all near one hue. There, a wider color range moves the full image to a different hue, and it adds few new colors.
- Many original colors are already near the maximum saturation, so a value above 65 changes them only a little.
- The thumbnails keep the automatic colors, as they already keep the `dark` palette.
- The preview changes when the slider stops for 90 ms, not during a continuous movement. The samples of the palettes change immediately.

- Without a hue of the user, each seed turns the calculated colors by up to 21°. The slider and the samples of the palettes show the color without this turn, so the first touch of the slider can move the color a little.

## Follow-ups

- At a width of 1773 px, the preview area is wider than 16:9, so an image has a dark strip of about 60 px on each side.
