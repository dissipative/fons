# 009: Parameters of each model — report

**Task:** [009-model-parameters.md](009-model-parameters.md). **Date:** 2026-12-23. **Commit:** not committed.

**Outcome:** `done`

## Summary

Each model describes one or two parameters of its pattern in its own file, 24 in total. The panel shows their sliders below the list "Algorithm", with a button "Reset pattern". A frame contains a value for each parameter: the value of the user, the normal value, or for Resonance the value from the seed. The link, the `/render` request and the file name contain only the values that are not normal. A change of the model removes the parameters of the old model.

## Plan changes

- `src/ui/components/ModelPicker.tsx` contains the list and the sliders. The plan named `PatternSliders.tsx`, but the list and the sliders are one part of the panel.
- The 12 shapes of Clifford and two shapes of Julia are not the first selection. See "Review", findings 1 and 6.
- The maximum of `growth` of Canopy is 105, not 110. See "Review", finding 2.
- `src/engine/models/resonance.ts` calculates the edge of the disk with one more term for more than 16 rays. See "Review", finding 3.
- `src/engine/patterns.test.ts` has the tests with images, `src/engine/geometry.test.ts` has the tests of the geometry, and `src/engine/parameters.test.ts` has the others. Vitest runs the files at the same time.
- `src/ui/styles.css` gives 38 px to the value of a slider, because "12000" did not fit in 34 px.

## Changed files

- `src/engine/parameters.ts` — new. The description of a parameter, its check, and the full set of values.
- `src/engine/frame.ts`, `src/engine/scene.ts`, `src/engine/render.ts`, `src/engine/models/model.ts` — a frame gets the options and the model, and contains the values.
- `src/engine/models/` — all 13 models have parameters.
- `assembly/kernel.ts`, `src/engine/kernel.ts`, `src/engine/kernel.wasm` — four new arguments: contours, folds, feed rate, removal rate.
- `src/engine/options.ts`, `src/engine/query.ts`, `src/engine/index.ts` — check, link and file name.
- `src/ui/components/ModelPicker.tsx`, `src/ui/components/SliderRow.tsx` — new. `Adjustments.tsx`, `SettingsForm.tsx`, `src/ui/hooks/useSettings.ts` and `src/ui/styles.css` use them.
- `src/engine/parameters.test.ts`, `src/engine/patterns.test.ts`, `src/engine/geometry.test.ts` — new. `src/engine/fake-canvas.ts` — new, only for tests. It records the calls of a model without pixels. `src/engine/scale.test.ts`, `src/server/server.test.ts`, `src/ui/App.test.tsx` — tests.
- `README.md` — a table with the parameters.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 239 passed, 0 failed. Before the change: 170. Line coverage is 97.1 percent, before 96.9.
- Build: `dist/index.html`, 89.0 kB.
- Criteria:
  1. Passed. `make lint` and `make test` gave exit code 0. The tests had a memory peak of 3.2 GB.
  2. Passed. 312 of 312 hashes are the same.
  3. Passed. `src/engine/parameters.test.ts`, "each model has one or two parameters", and `src/engine/patterns.test.ts`, "the limits change the image, and it is not empty", 24 parameters.
  4. Passed. The same test with seeds 42, 7 and 123456. For Clifford and Julia, one more test draws all 12 shapes with these seeds.
  5. Passed. `src/engine/parameters.test.ts`, "the kernel and TypeScript give the same levels", six cases.
  6. Passed. `src/engine/parameters.test.ts` and `src/server/server.test.ts`. The parameter of another model has no effect, as each unknown name.
  7. Passed. `src/ui/App.test.tsx`, three new tests.
  8. Passed. The slowest export is Clifford with `shape=6` and `zoom=300`, 31 s. Without a zoom, eight exports with extreme values took 2 to 8 s.
- More: 16 planted defects, one at a time, each made a test in `src/engine/geometry.test.ts` fail. One of them was in the kernel.
- More: 700 seeds that are far apart, with orbits of 921,600 points, for each of the 11 new shapes of Clifford. 8 of 7700 images were almost empty, maximum 2 for one shape. The original shape had 3 of 200 in the same test.
- More: 250 seeds that are far apart for each shape of Julia. The flat area inside the set was maximum 4.7 percent of the image.
- More, in the Browser pane of the Claude app (Chromium 156): links with parameters gave the correct image and sliders. The preview took 0.2 to 0.9 s with extreme values. All labels and values fit at 1440, 900 and 390 px. The console had no errors.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- The selection of the parameters and their names, from sample images: open. The owner got three sheets with sample images.

## Review

One round, by an agent with a fresh context. It confirmed all eight criteria with its own measurements. Findings:

1. Must fix: two shapes of Clifford gave almost empty images for 4 to 5 percent of the seeds. The first selection used seeds that follow each other, and these have almost the same random values. It also used small images, and only long orbits show a short cycle. Fixed: a new selection with long orbits and seeds that are far apart. A new test also uses such seeds.
2. Minor: Canopy with a growth of 110 percent had 27.5 percent of its leaves outside the image. Fixed: the maximum is 105.
3. Minor: Resonance with 22 or more rays and few rings had one ring too many. Fixed. A test counts the rings for all 224 combinations. The image for up to 16 rays is the same.
4. Minor: this report named the wrong export as the slowest one. Fixed.
5. Minor: the tests proved that a parameter changes the image, but not that it changes the correct thing. Ten planted defects passed. Fixed: `src/engine/geometry.test.ts` checks the meaning of each parameter, and the normal geometry of the nine drawn models. Its numbers come from the engine before this task.
6. Minor: two shapes of Julia had large flat areas for some seeds. Fixed: other constants replace them.
7. Nit: a comment in `src/engine/models/gray.ts` was out of date. Fixed.
8. Nit: the parameter `shape` and the reset button existed two times. Fixed.

After the fixes, all checks ran again. The numbers in "Checks" are from this run, except the eight exports without a zoom and the checks in the browser.

## Known limitations

- Clifford and Julia have a list of shapes, not a free number. Between good constants of Clifford there are many that give an almost empty image. For the new shapes, this still occurs for about 0.1 percent of the seeds.
- With a growth of 130 percent and a high feed rate, the pattern of Gray–Scott comes close to the top and the bottom of the image.
- A part of the image is outside the frame for a large tree of Canopy, for the highest columns of Interference, and for Accretion with two extreme values.
- The panel is 56 px higher, or 28 px for Clifford and Julia. At a width of 1440 px, a 16:9 image has a dark strip of about 58 px above and below. Task 011 removes the strips.

## Follow-ups

- Tasks 010 and 011.
