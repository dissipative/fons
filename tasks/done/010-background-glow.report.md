# 010: Strength of the background glow — report

**Task:** [010-background-glow.md](010-background-glow.md). **Date:** 2026-12-23. **Commit:** not committed.

**Outcome:** `done`

## Summary

The panel has a slider "Glow", 0 to 200 percent. Below 100 percent, the light and the base color of the background become weaker together. At 0 percent, the background is black, or white in the `light` palette. Above 100 percent, only the light becomes stronger. The slider is disabled for Julia, Bathymetry and Interference.

## Plan changes

- `createScene` uses a glow of 100 percent for the three models that cover the background. The plan only disabled the slider. The background is a little visible at the edges of the columns of Interference, and a link with `glow=0` changed the image.
- `normalScale` in `src/engine/options.ts` is now `normalAdjustments`, because it also contains the glow.

## Changed files

- `src/engine/options.ts`, `src/engine/query.ts`, `src/engine/index.ts` — the setting, its limits, the link and the file name.
- `src/engine/scene.ts` — `glow` in a scene, `fadeBackground`, the halo and the glows.
- `src/engine/levels.ts` — the base color and the light of Clifford and Gray–Scott.
- `src/engine/models/model.ts`, `src/engine/models/julia.ts`, `src/engine/models/bathymetry.ts`, `src/engine/models/interference.ts` — the mark `hidesBackground`.
- `src/ui/components/Adjustments.tsx` — the slider.
- `src/engine/glow.test.ts` — new. `src/engine/engine.test.ts`, `src/engine/parameters.test.ts`, `src/server/server.test.ts`, `src/ui/App.test.tsx` — tests.
- `README.md` — the new parameter.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 282 passed, 0 failed. Before the change: 242. Line coverage is 97.2 percent, before 97.1.
- Build: `dist/index.html`, 90.4 kB.
- Criteria:
  1. Passed. `make lint` and `make test` gave exit code 0. The memory peak of the tests was from 3.2 to 4.2 GB in different runs.
  2. Passed. 312 of 312 hashes are the same.
  3. Passed. `src/engine/glow.test.ts`, "without a glow, the background is black, or white in light", ten models, four palettes, with and without a hue.
  4. Passed. `src/engine/glow.test.ts`, "a glow of 100 percent changes nothing". The test also proves that 0 and 200 percent change the ten models, and do not change the other three.
  5. Passed. `src/engine/engine.test.ts` and `src/server/server.test.ts`.
  6. Passed. `src/ui/App.test.tsx`, "the glow changes the link, and has no use for a covered background".
- More: 11 planted defects, one at a time, each made a test fail. Two of them are from the review.
- More: an export at 7680 × 4320 takes 8 s for Clifford with `glow=200` and for Gray–Scott with `glow=0`.
- More, in the Browser pane of the Claude app (Chromium 156): with `glow=0`, the four corners of Hopf, Clifford in `mono` and Gray–Scott are 0, 0, 0, and the corners of Phase in `light` are 255, 255, 255. The console had no errors.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- A look at the weakest and the strongest glow of the models: open. The owner saw sample images of nine cases.

## Review

One round, by an agent with a fresh context. It confirmed all six criteria with its own measurements, and found no defect in the behavior. In a hidden Chrome 159, 416 of 416 images without the setting were equal to the images before the change. Findings:

1. Minor: this task also limited the tests to four workers, to use less memory. In three runs of the reviewer for each version, the memory peaks overlapped, and the tests took about 3 s longer. The limit is removed.
2. Minor: this report was wrong about the darker pattern of Clifford and Gray–Scott. Fixed, see "Known limitations".
3. Minor: no test accepted the upper limit of 200. Fixed: a new test accepts both limits of each adjustment.
4. Minor: no test proved that a strong glow does not change the base color. Fixed.
5. Minor: two lights stop below 200 percent. Recorded in "Known limitations".
6. Nit: the specification did not say who extended the scope to all palettes of Clifford and Gray–Scott. Fixed in "Changes".

After the fixes, lint, tests and build ran again. The code of the engine and the page did not change after the review, only the tests and `vite.config.ts`.

## Known limitations

- The dark area inside the tube of Trefoil stays dark red, because it is a part of the knot.
- Julia and Bathymetry have no black background. Their dark areas are a part of the pattern.
- Below 100 percent, the pattern of Clifford and Gray–Scott also changes, because the base color and the light are a part of each pixel. In the `dark` palette, the pattern of Gray–Scott becomes darker and moves from blue toward teal: at 0 percent, its mean color is 37, 81, 117 in place of 47, 98, 155. In the `light` palette, the pattern becomes a little lighter.
- In the `dark` palette, the light of Vogel does not grow above 193 percent, and the second light of Bipolar does not grow above 173 percent. They are fully opaque there.
- The panel is 28 px higher.

## Follow-ups

None.
