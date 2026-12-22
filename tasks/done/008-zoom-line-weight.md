# 008: Zoom and line weight

**Area:** `src/engine/`, `assembly/kernel.ts`, `src/ui/`. **Depends on:** 007.

## Goal

The user likes the center of Interference and wants it over the full screen, and no setting can give it. The user also sees the thin lines of Phase disappear on a screen with a low resolution, and cannot make them thicker.

The user can make the image larger or smaller, and the lines thicker or thinner. Without these settings, each image stays the same.

## Scope

- Change: two settings, `zoom` and `weight`, in the engine, the link, the `/render` request, the file name and the panel.
- Change: the line weight applies to the models that consist of lines: Phase, Hopf, Accretion, Bipolar, Trefoil, Canopy, Interference and Bathymetry.
- Do not change: an image without these settings, and its link and file name.
- Do not change: the position of the composition. The center of the zoom is the center of the image.
- Do not change: the thumbnails.

## Plan

### Current mechanism

`createFrame` in `src/engine/frame.ts` calculates `scale`, the pixels in one scene unit. All models use this scale: the drawn models through the canvas, and Julia, Bathymetry and Gray–Scott through `sampleLevels` or the kernel. A zoom of 200 percent is thus the center of an image with double width and height.

Three models also use other values:

1. Clifford counts how often an orbit hits a pixel. The number of points depends on the size of the image. With a zoom of 200 percent, each pixel gets a quarter of the hits, so the image becomes dark and has more noise.
2. Gray–Scott moves its pattern to the right if the visible part is narrower than 16:9. A zoom also makes the visible part narrower.
3. Interference draws 110 fixed rows. With a zoom of 50 percent, they do not fill the height.

The line widths are in scene units. `drawCurve` in `src/engine/scene.ts` sets the width for five models, and `bipolar.ts` and `interference.ts` set it themselves. Bathymetry calculates its lines in `assembly/kernel.ts` and in `bathymetry.ts`.

### Defaults and risks

- Default chosen: both settings are integers in percent. `zoom` is from 50 to 300, and `weight` is from 25 to 400. The normal value is 100.
- Default chosen: a value of 100 is the same as no setting, so the link and the file name do not contain it.
- Default chosen: a zoom also makes the lines thicker, as a larger image does. The user can compensate for this with the line weight.
- Default chosen: Clifford calculates more orbits for a zoom above 100, up to four times the current number. A factor for the hits keeps the brightness.
- Default chosen: for a thin line, Bathymetry makes the line weaker when it is thinner than one pixel. It already does this in a small image.
- Default chosen: the panel has one group "Adjustments" with five sliders and one reset button. A second group would make the panel 81 px higher, and two more sliders make it 48 px higher.
- Default chosen: the slider of the line weight is disabled for the five models without lines, as the color sliders are in the `mono` palette.
- Risk: the export of Clifford becomes slower with a zoom. The server stops a render after 90 seconds. The largest image must stay far below this limit.
- Risk: the TypeScript and the WebAssembly version of Bathymetry can differ. The test in `src/engine/kernel.test.ts` compares them.

### Steps

1. `src/engine/frame.ts`, `src/engine/scene.ts`, `src/engine/render.ts`: the two factors, and their use in the scale and in `drawCurve`.
2. `src/engine/models/`: Clifford, Gray–Scott, Interference, Bipolar and Bathymetry. `model.ts` gets a mark for models with lines.
3. `assembly/kernel.ts`, `src/engine/kernel.ts`, `src/engine/kernel.wasm`: the line weight of Bathymetry.
4. `src/engine/options.ts`, `src/engine/query.ts`: limits, check, link and file name.
5. `src/ui/components/ColorSliders.tsx` becomes `Adjustments.tsx`, with changes in `SettingsForm.tsx` and `styles.css`.
6. Tests and `README.md`.

## Validation

`make check`, a comparison of pixel hashes before and after the change, a comparison of a zoomed image with the center of a larger image, and measurements in the browser.

## Done when

1. `make check` passes.
2. Without the two settings, the pixel hashes are the same as before the change: 13 models, four palettes, seeds 0, 42 and 999999, sizes 640 × 360 and 330 × 717.
3. A test proves for the 12 models without Clifford that a zoom of 200 percent gives the center of an image with double width and height. The root mean square difference is maximum 3 levels of 255.
4. A test proves that the mean brightness of Clifford with a zoom of 200 and 300 percent differs by maximum 10 percent from the center of a larger image.
5. A test proves that the line weight changes each model with lines, and does not change the other five models.
6. A test proves that the kernel and the TypeScript version give the same levels for Bathymetry with a line weight of 25, 100 and 400 percent.
7. Tests prove that the link, the `/render` request and the file name keep the settings, that a value of 100 is not in them, and that bad values are rejected.
8. Tests of the page prove that the two sliders change the link, that the reset button removes all five settings, and that the line weight is disabled for a model without lines.
9. The export of Clifford at 7680 × 4320 with a zoom of 300 percent takes maximum 45 seconds.

## Needs a person

- A look at the 13 models with a zoom of 50 and 300 percent, and at the models with lines with a line weight of 25 and 400 percent.

## Changes
