# 004: Original look of Phase, Trefoil and Bathymetry — report

**Task:** [004-original-forms.md](004-original-forms.md). **Date:** 2026-12-22. **Commit:** not committed.

**Outcome:** `done`

## Summary

Phase, Trefoil and Bathymetry use the formulas of `Form.swift` again. With the default palette `dark` and the default seed 42, they give the original images. Another seed changes the shape by the difference between its random values and those of seed 42. In the `dark` palette the colors are the fixed colors of the originals. The other palettes keep their color function.

## Plan changes

- `src/engine/models/trefoil.ts` now takes the direction of the tube from two points, one on each side. The old code used one point ahead, which moved the lines by a part of a pixel. The difference from the original went from 1.98 to 0.84.
- `src/engine/models/bathymetry.ts` and `assembly/kernel.ts` have the centers 680.16 and 450.16, not 680 and 450. The original samples the corner of a pixel, and Fons samples its center. The color also drops its fraction, as in the original. The difference went from 2.36 to 0.64.

## Changed files

- `src/engine/frame.ts` — `ORIGINAL_SEED`, `differenceFromOriginal` and the type `Variation`.
- `src/engine/options.ts` — the default seed is `ORIGINAL_SEED`. The value stays 42.
- `src/engine/colors.ts` — `toCss`, which `ink` also uses.
- `src/engine/scene.ts`, `src/engine/render.ts`, `src/engine/models/model.ts` — an optional background for the `dark` palette, and an optional `levelColor`.
- `src/engine/levels.ts` — `sampleLevels`, `brightnessColor`, and a color table for all 16-bit levels.
- `src/engine/models/phase.ts`, `src/engine/models/trefoil.ts`, `src/engine/models/bathymetry.ts` — formulas and colors.
- `assembly/kernel.ts`, `src/engine/kernel.wasm` — the same formula and packed levels for Bathymetry.
- `src/engine/originals/` — copies of the three originals at 320 × 180, 180 KB in total.
- `src/engine/originals.test.ts`, `src/engine/kernel.test.ts`, `src/engine/engine.test.ts` — tests.
- `.dockerignore` — the image of the server does not get the copies of the originals.
- `README.md` — the originals, and the new folder.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 54 passed, 0 failed.
- Build: `npm run build` passed.
- Criterion 1, `make check`: passed. `make lint` and `make test` ran at the same time.
- Criterion 2, difference from the original PNG in levels of 255: passed.

| Model | Before | After | Limit |
| --- | --- | --- | --- |
| Phase | 31.84 | 0.86 | 2 |
| Trefoil | 28.82 | 0.84 | 2 |
| Bathymetry | 21.54 | 0.64 | 2 |

- Criterion 3, hashes of the other 10 models: passed, 240 of 240 are the same.
- Criterion 4, `src/engine/originals.test.ts`: passed. In a checkout of commit `b4b4200`, the same test fails for all three models, with differences of 23.2, 12.3 and 17.0. The limit is 3.
- Criterion 5, packed levels of the kernel and TypeScript: passed in `src/engine/kernel.test.ts`. A separate run with four seeds and three sizes also found no difference.
- Criterion 6, the compiled form: passed in `src/engine/kernel.test.ts`.
- More: the page showed Phase at 5120 × 2880, Trefoil at 1320 × 2868 and Bathymetry at 3440 × 1440 with the original colors, and no errors in the console.
- More: the server exports 5120 × 2880 in 1.1 s for Phase, 0.9 s for Trefoil and 3.2 s for Bathymetry.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- A look at the three models in the page, in all palettes and with some other seeds: open.

## Review

One round, by a reviewer with a fresh context. The reviewer confirmed all six criteria with separate measurements and found no bug in the code. A test of six planted defects, one at a time, failed for each defect. The reviewer reported five findings, and all are fixed.

1. Must fix: this report said that the mean brightness in the other palettes changed by maximum 7 percent. The correct value is in "Known limitations".
2. Minor: `README.md` said that other seeds keep the colors. This is true only for the `dark` palette, and the text now says so.
3. Nit: the ring colors of Trefoil are exact only for the nearest and the farthest ring. The comment in `src/engine/models/trefoil.ts` now gives the error, maximum 5 levels.
4. Nit: no test ran Trefoil in the other palettes. The contrast test in `src/engine/engine.test.ts` now draws each model in each palette.
5. Nit: the Docker image got the copies of the originals. `.dockerignore` now excludes them.

After the fixes, `make check` passed again: 54 passed, 0 failed.

The reviewer also found an older defect outside this task. See "Follow-ups".

## Known limitations

- The film grain of the original is not in the image. In a dark gradient, steps of 1 level can be visible.
- The mean brightness of the three models in the palettes `light`, `color` and `mono` changed by maximum 11 percent at 1920 × 1080 in 45 renders, and by maximum 12 percent at 320 × 180. The lines are thinner and the relief is different.
- An old link to one of the three models opens a different image.

## Follow-ups

- The preview of the page is sometimes blank, without an error. In headless Chrome with a GPU, this occurred in 7 of 35 loads before this change and in 5 of 35 after it. The probable cause is `worker.terminate()` in `src/ui/rendering/render-image.ts`, which runs before the page draws the image of the worker.
