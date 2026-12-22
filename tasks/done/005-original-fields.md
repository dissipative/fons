# 005: Original look of Clifford, Julia, Bipolar, Vogel and Gray–Scott

**Area:** `src/engine/`, `assembly/kernel.ts`. **Depends on:** 001, 003, 004.

## Goal

The owner opens Vogel in the `dark` palette. The light comes from below and the dots are red, but in the original `Vogel.png` the light comes from above and the dots go from wine red to gold.

The five models that come from the script `Fields.swift` give the original images again. Other seeds give variations of the originals.

## Scope

- Change: the formulas of the five models are the formulas of `Fields.swift`, in all palettes.
- Change: in the `dark` palette, these models have the original colors, for each seed.
- Change: seed 42 gives the original composition, as in task 004.
- Change: the reaction of Gray–Scott runs in the WebAssembly kernel, and its image is divided between Web Workers.
- Do not change: the images of the other 8 models.
- Do not change: the color function of the palettes `light`, `color` and `mono`.
- Do not change: the links, the `/render` parameters, the interface.

Old links to the five models open a different image after this change. The owner agreed to this.

## Plan

### Current mechanism

Five differences are visible, one for each model:

1. `src/engine/models/clifford.ts` puts a point at `224 * y + 5` below the center. The original puts it at `17 - 241 * y`, so the current image is upside down.
2. `src/engine/models/julia.ts` adds up to 0.008 and 0.011 to the constant of the set. Seed 42 gives -0.792 + 0.165i, and the original has -0.8 + 0.156i.
3. `src/engine/models/bipolar.ts` turns the grid by -0.17 radians for seed 42. The original has 0.27 on a canvas, in the other direction.
4. `src/engine/models/vogel.ts` keeps the sign of `y`, so the light comes from below.
5. `src/engine/models/gray.ts` has a grid of 420 × 250 with random drops and 1550 steps. The original has 640 × 360, drops on a spiral and 2400 steps.

All five take their colors from one hue. Task 004 added `darkBackground`, `levelColor` and `differenceFromOriginal`, and these five models can use them.

Clifford and Gray–Scott have a soft light behind the image. It depends on the position of the pixel, but `paintLevels` gets its color only from the level.

### Defaults and risks

- Default chosen: `paintLevels` adds an optional soft light to the color of the level.
- Default chosen: a level of Clifford is the number of hits, and a level of Julia is the closeness to the set. A level of Gray–Scott has 9 bits for the amount and 7 bits for the shade.
- Default chosen: six Clifford orbits stay, because three threads share them. The original has one orbit with 7 points for each pixel, so the color function multiplies the hits by 7/6.
- Default chosen: each job of Gray–Scott runs the full reaction, and then calculates its own rows. The reaction takes less time than a transfer between two phases of jobs is worth in code.
- Default chosen: Bipolar draws a circle from four Bézier curves, as Core Graphics does. With true circles, the largest ones are up to 3 units away from the original.
- Default chosen: the noise of the original stays out, as in task 004.
- Risk: the reaction in TypeScript and in the kernel must give equal bits. Both use 32-bit numbers and the same order of operations. TypeScript needs `Math.fround` for this, and is slower. It runs only if WebAssembly SIMD is not available.
- Risk: `Fields.swift` gives the dot colors of Vogel in the Generic RGB color space. The code must have the sRGB values.

### Steps

1. `src/engine/levels.ts`, `src/engine/models/model.ts`, `src/engine/render.ts`: the soft light.
2. `src/engine/models/bipolar.ts`, `src/engine/models/vogel.ts`, `src/engine/models/julia.ts`: formulas and colors.
3. `src/engine/models/clifford.ts`, `src/engine/models/gray.ts`, `assembly/kernel.ts`, `src/engine/kernel.ts`, `src/engine/kernel.wasm`: formulas, colors and the reaction.
4. `src/engine/originals/`, the tests and `README.md`.

## Validation

`make check`, a comparison with the PNG files of the owner, and a comparison of pixel hashes before and after the change.

## Done when

1. `make check` passes.
2. At 5120 × 2880, `dark`, seed 42, each of the five images has a root mean square difference of maximum 2 levels of 255 from the original PNG. Both images are first reduced to 1280 × 720.
3. The pixel hashes of the other 8 models are the same as before the change, for four palettes, three seeds and two sizes.
4. A test compares the five models with small copies of the originals, and fails for the engine before the change.
5. A test proves that the kernel and the TypeScript version give the same levels for Clifford and for Gray–Scott.
6. A test proves that `kernel.wasm` is the compiled form of `assembly/kernel.ts`.
7. The server exports Gray–Scott at 5120 × 2880 in maximum 4 seconds on the machine of the owner.

## Needs a person

- A look at the five models in the page, in all palettes and with some other seeds.

## Changes
