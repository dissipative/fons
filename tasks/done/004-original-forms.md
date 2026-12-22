# 004: Original look of Phase, Trefoil and Bathymetry

**Area:** `src/engine/`, `assembly/kernel.ts`. **Depends on:** 001, 003.

## Goal

The owner opens Phase in the `dark` palette, and the image does not look like the original `Phase.png`. The wave has a different shape, and the background is a wide green glow in place of near-black.

The three models that come from the script `Form.swift` give the original images again. Other seeds give variations of the originals.

## Scope

- Change: the formulas of Phase, Trefoil and Bathymetry are the formulas of `Form.swift`, in all palettes.
- Change: in the `dark` palette, these three models have the original colors, for each seed.
- Change: seed 42, the default, gives the original composition.
- Do not change: the images of the other 10 models.
- Do not change: the color function of the palettes `light`, `color` and `mono`.
- Do not change: the links, the `/render` parameters, the interface.

Old links to the three models open a different image after this change. The owner agreed to this.

## Plan

### Current mechanism

`Form.swift` draws with the Y axis up, and a canvas has the Y axis down. The port turned the axis in most terms, but not in all:

1. `src/engine/models/phase.ts` adds `42 * sin(z * 11 + t * 4)`. The correct sign is minus.
2. `src/engine/models/trefoil.ts` calculates `445 + 106 * y`. The correct form is `435 - 113 * y`, so the knot is a mirror image.

The port also changed constants: centers, amplitudes, line counts and line widths. Each seed adds `angleA`, `angleB` and `shift` to the formulas, and no seed from 0 to 999999 gives the original wave.

`createColors` in `src/engine/colors.ts` makes all colors of a model from one hue. `paintBackground` in `src/engine/scene.ts` draws one glow with this hue. The original has fixed colors: two glows of different hues in Phase, a color from the depth in Trefoil, and separate colors for the relief and the lines in Bathymetry.

`computeJob` gives one brightness, 0 to 1023, for each pixel of Bathymetry. The original color needs three values: the shade of the relief, the strength of the line, and the type of the line.

### Defaults and risks

- Default chosen: seed 42 gives the original, because it is the default of the interface and of the thumbnails. The three models use the difference between the random values of a frame and those of seed 42.
- Default chosen: in the `dark` palette, a seed changes only the shape of these models, not the colors.
- Default chosen: Bathymetry packs its three values into the same 16-bit result: 8 bits for the shade, 7 for the line, 1 for the type. The jobs and the memory stay the same.
- Default chosen: in the other palettes, Bathymetry calculates its brightness from the packed values. The factors keep the brightness near the current one.
- Default chosen: the film grain of the original stays out. It is 1 to 2 levels of 255, it needs one more pass over the image, and it makes the PNG up to 5 times larger.
- Risk: `Form.swift` gives the ring colors of Trefoil in the Generic RGB color space. The code must have the sRGB values: (201, 58, 40) for the far rings and (255, 196, 141) for the near rings.
- Risk: the TypeScript and the WebAssembly version of Bathymetry can differ. The test in `src/engine/kernel.test.ts` compares them.

### Steps

1. `src/engine/frame.ts`: the seed of the originals, and the difference from it.
2. `src/engine/scene.ts`, `src/engine/models/model.ts`, `src/engine/colors.ts`: an optional background for the `dark` palette.
3. `src/engine/models/phase.ts`, `src/engine/models/trefoil.ts`: formulas and colors.
4. `src/engine/levels.ts`, `src/engine/models/bathymetry.ts`, `assembly/kernel.ts`, `src/engine/kernel.wasm`: formulas, packed values and colors.
5. Tests with small copies of the originals, and `README.md`.

## Validation

`make check`, a comparison with the PNG files of the owner, and a comparison of pixel hashes before and after the change.

## Done when

1. `make check` passes.
2. At 5120 × 2880, `dark`, seed 42, each of the three images has a root mean square difference of maximum 2 levels of 255 from the original PNG. Both images are first reduced to 1280 × 720. Before the change, the differences are in the report.
3. The pixel hashes of the other 10 models are the same as before the change, for four palettes, three seeds and two sizes.
4. A test compares the three models with small copies of the originals, and fails for the engine before the change.
5. A test proves that the kernel and the TypeScript version give the same packed values for Bathymetry.
6. A test proves that `kernel.wasm` is the compiled form of `assembly/kernel.ts`.

## Needs a person

- A look at the three models in the page, in all palettes and with some other seeds.

## Changes
