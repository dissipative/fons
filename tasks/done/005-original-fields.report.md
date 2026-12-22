# 005: Original look of Clifford, Julia, Bipolar, Vogel and Gray–Scott — report

**Task:** [005-original-fields.md](005-original-fields.md). **Date:** 2026-12-22. **Commit:** not committed.

**Outcome:** `done`

## Summary

The five models use the formulas of `Fields.swift` again. With the default palette `dark` and the default seed 42, they give the original images. Other seeds change the shape, as in task 004. The reaction of Gray–Scott runs in the WebAssembly kernel, and the browser divides its image between Web Workers.

## Plan changes

- `src/engine/models/julia.ts` moves the constant of the set only in one direction from the original. In the other directions, large parts of the set are flat. Before, 50 percent of 300 seeds gave an image with more than 8 percent of flat area. Now, 0 percent do.
- `src/engine/models/gray.ts` moves the pattern to the right in an image that is narrower than 16:9. Without this, the pattern touched the left edge at the sizes of the MacBook Pro.
- `react` in `src/engine/models/gray.ts` has the sum of the neighbors two times, not in a function. With test coverage, this takes 8 s in place of 15 s.
- `src/engine/levels.ts` lost `sampleField` and `Field`, because no model uses them now.

## Changed files

- `src/engine/levels.ts`, `src/engine/models/model.ts`, `src/engine/render.ts` — `LevelStyle` with an optional soft light.
- `src/engine/scene.ts` — `bezierCurveTo` in the drawing context.
- `src/engine/frame.ts` — a comment.
- `src/engine/models/bipolar.ts`, `src/engine/models/vogel.ts`, `src/engine/models/julia.ts`, `src/engine/models/clifford.ts`, `src/engine/models/gray.ts` — formulas and colors.
- `src/engine/kernel.ts`, `assembly/kernel.ts`, `src/engine/kernel.wasm` — the reaction, and the new position of Clifford.
- `src/engine/originals/` — five more copies of originals at 320 × 180. The folder has 552 KB.
- `src/engine/originals.test.ts`, `src/engine/kernel.test.ts`, `src/engine/engine.test.ts` — tests. The last one now uses the kernel, as the server does.
- `README.md` — the list of originals, the grid of `gray`, and the kernel.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 78 passed, 0 failed.
- Build: `npm run build` passed.
- Criterion 1, `make check`: passed. `make lint` and `make test` ran at the same time.
- Criterion 2, difference from the original PNG in levels of 255: passed.

| Model | Before | After | Limit |
| --- | --- | --- | --- |
| Clifford | 36.0 | 1.2 | 2 |
| Julia | 38.6 | 0.4 | 2 |
| Bipolar | 27.1 | 1.0 | 2 |
| Vogel | 49.2 | 0.7 | 2 |
| Gray–Scott | 47.4 | 0.4 | 2 |

- Criterion 3, hashes of the other 8 models: passed, 192 of 192 are the same.
- Criterion 4, `src/engine/originals.test.ts`: passed. With the engine of task 004, the test fails for all five models, with differences from 14.3 to 39.4. The limit is 3.
- Criterion 5, levels of the kernel and TypeScript: passed in `src/engine/kernel.test.ts`.
- Criterion 6, the compiled form: passed in `src/engine/kernel.test.ts`.
- Criterion 7, export of Gray–Scott at 5120 × 2880: passed, 3.80 s in three runs. The compression of the PNG takes 2.0 s of this time.
- More: the server exports 5120 × 2880 in 2.8 s for Clifford, 3.5 s for Julia, 1.2 s for Bipolar and 0.8 s for Vogel.
- More: the page showed Gray–Scott at 5120 × 2880, Julia at 5120 × 2880 with seed 7 and Clifford at 1320 × 2868, all 13 thumbnails, and no errors in the console.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- A look at the five models in the page, in all palettes and with some other seeds: open.

## Review

One round, by a reviewer with a fresh context. The reviewer confirmed all seven criteria with separate measurements, compared each term with `Fields.swift`, and found no bug in the code. The reviewer reported five findings, and all are fixed.

1. Minor: no test protected the other palettes from the soft light. The test without color in `src/engine/engine.test.ts` now runs for each model. With the defect that the reviewer planted, it fails for `clifford` and `gray`. A new test compares a portrait image with the turned landscape image.
2. Minor: `sampleField`, `Field` and the default of `levelColor` had no use. They are deleted.
3. Minor: this report gave the wrong direction for the shift of Gray–Scott. The text is correct now.
4. Nit: the test of the left margin looked at the first column, where the level is always 0. It now looks at column 10.
5. Nit: the header of `assembly/kernel.ts` did not describe `react`. The text is correct now, and the bytes of `kernel.wasm` are the same.

The reviewer also measured the export of Gray–Scott at 3.93 to 4.04 s on a busy machine. `src/engine/models/gray.ts` now skips the second sample in the empty area. The PNG has the same bytes, and the export takes 3.80 s.

After the fixes, `make check` passed again: 78 passed, 0 failed. The hashes of the other 8 models are the same, 192 of 192.

## Known limitations

- The noise of the original is not in the image. In a dark gradient, steps of 1 level can be visible.
- Without WebAssembly SIMD, the reaction of Gray–Scott takes 4 s, and each Web Worker runs it again.
- At 7680 × 4320, Julia takes 7.5 s (before: 5.7 s) and Gray–Scott takes 7.8 s (before: 5.6 s).
- The mean brightness in the palettes `light`, `color` and `mono` changed by maximum 25 percent for Gray–Scott and 20 percent for Julia, and by maximum 9 percent for the other three models. The patterns fill more of the image. The color function is the same.
- The speed on x86 processors is not measured. About 16 percent of the cells of Gray–Scott hold very small numbers, and many x86 processors calculate with them slowly.
- About 0.3 percent of the seeds give an almost empty Clifford image, for example 892708. The rate was the same before.
- An old link to one of the five models opens a different image.

## Follow-ups

None.
