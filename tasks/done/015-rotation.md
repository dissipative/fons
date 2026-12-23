# 015: Rotation of the drawing

**Area:** `src/engine/`, `assembly/kernel.ts`, `src/ui/`. **Depends on:** 008.

## Goal

The user likes Trefoil, but wants the knot turned by 30 degrees, and no setting can do it. For a turn by 90 degrees, the user must save the PNG and turn it in a different program, and then the image has the wrong shape for the screen.

The user can turn the drawing by each full number of degrees with a slider, and by 90 degrees to the left or to the right with two buttons on the preview. The size of the image stays, and the drawing fills the corners. Without this setting, each image stays the same.

The owner saw a mockup with two layouts and selected layout B: the slider is a row of "Adjustments", and the two buttons are on the preview, beside the button "Full screen".

## Scope

- Change: one setting, `rotation`, in the engine, the link, the `/render` request, the file name and the panel.
- Change: two buttons on the preview. Each click adds 90 degrees to the current angle, or subtracts them.
- Do not change: an image without this setting, and its link and file name.
- Do not change: the size of the image, the center of the composition and the thumbnails.

## Plan

### Current mechanism

`createFrame` in `src/engine/frame.ts` calculates `scale`, `visibleWidth` and `visibleHeight`. The models then use the scene in two ways:

1. The nine drawn models use the canvas. `paintBackground` in `src/engine/scene.ts` moves the context to scene units. A portrait image already has a turn by 90 degrees there.
2. Bathymetry, Julia, Clifford and Gray–Scott calculate one level for each pixel, in a landscape grid. `sampleLevels` in `src/engine/levels.ts` and the kernel change a pixel to a point of the scene. `paintLevels` turns the grid for a portrait image.

A canvas can turn the models of the first group. Five places depend on a scene that has no turn:

1. `sampleLevels`, and `bathymetry` in the kernel, use one `y` for a full row.
2. `clifford` in the kernel and `addOrbit` change a point of the scene to a pixel without a turn.
3. `lightStrength` in `src/engine/levels.ts` calculates the light as one factor for the column and one for the row. The light is an ellipse, so this is not possible after a turn.
4. Phase draws its lines over `visibleWidth`, Interference draws its columns over `visibleWidth` and `visibleHeight`, and `fillVisiblePart` fills this area. A turned image shows a larger part: at 16:9 and 90 degrees, 1600 units of height in place of 900.
5. Gray–Scott uses `visibleWidth` for its left margin. The rotation must not move the pattern.

### Defaults and risks

- Default chosen: an integer from -180 to 180 degrees, clockwise. The normal value is 0, and the link and the file name do not contain it.
- Default chosen: the center of the rotation is the center of the image, as for the zoom.
- Default chosen: in a portrait image, the rotation is added to the turn by 90 degrees that the image already has.
- Default chosen: the buttons keep the angle from -179 to 180, so 120 and 90 degrees give -150.
- Default chosen: the slider has marks at -90, 0 and 90 degrees. The button "Reset adjustments" also removes the rotation.
- Default chosen: the drawing does not become smaller after a turn. At 90 degrees, a landscape image cuts the top and the bottom of a wide drawing. The user can use the zoom.
- Risk: the light of Clifford and Gray–Scott now needs `Math.exp` for each pixel, so a large export becomes slower. Measure it.
- Risk: the TypeScript and the WebAssembly version can differ. Tests compare them with a rotation.

### Steps

1. `src/engine/frame.ts`: the setting, the angle with its cosine and sine in a frame, and the visible part as the box around the turned image.
2. `src/engine/levels.ts`, `src/engine/scene.ts`: the turned pixels, light and context.
3. `assembly/kernel.ts`, `src/engine/kernel.ts`, `src/engine/kernel.wasm`, `src/engine/models/bathymetry.ts`, `src/engine/models/clifford.ts`: the turn in the kernel and in its TypeScript version.
4. `src/engine/models/interference.ts`, `src/engine/models/gray.ts`: the rows and the left margin.
5. `src/engine/options.ts`, `src/engine/query.ts`: limits, check, link and file name.
6. `src/ui/components/`: the slider in `Adjustments.tsx`, the buttons in `Preview.tsx`, two icons, and `styles.css`.
7. Tests and `README.md`.

## Validation

`make check`, a comparison of pixel hashes before and after the change, a comparison of turned images with the pixels of images without a turn, time measurements of the largest export, and checks in the browser.

## Done when

1. `make check` passes.
2. Without the setting, the pixel hashes are the same as before the change: 13 models, four palettes, seeds 0, 42 and 999999, sizes 640 × 360 and 330 × 717. They are also the same for each model with a zoom of 50 and 200 percent.
3. A test proves for the 13 models that a rotation of 90 degrees gives a square image with its pixels turned clockwise. The root mean square difference is maximum 3 levels of 255.
4. A test proves for the 12 models without Clifford that a landscape image with a rotation of 90, 180 and -37 degrees is the same as the center of a larger image that a canvas turned. So the corners contain the drawing.
5. A test proves that a portrait image with a rotation has the pixels of the landscape image with the same rotation.
6. A test proves that the kernel and the TypeScript version give the same levels for Bathymetry and Clifford with a rotation.
7. Tests prove that the link, the `/render` request and the file name keep the setting, that 0 is not in them, and that bad values are rejected.
8. Tests of the page prove that the slider and the two buttons change the link and the preview, that an angle above 180 continues at -180, and that the reset button removes the rotation.
9. The export at 7680 × 4320 with a rotation of 45 degrees takes maximum 45 seconds for each model, and Clifford with a zoom of 300 percent also does.

## Needs a person

- A look at the 13 models with a rotation of 45 and 90 degrees.
- A check of the buttons in the full screen view on an iPhone.

## Changes
