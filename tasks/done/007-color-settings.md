# 007: Color settings and a straight panel

**Area:** `src/engine/`, `src/ui/`. **Depends on:** 003, 004, 005.

## Goal

The user wants a blue Trefoil, and no setting can give it. The palette changes only the background, the brightness and the range of colors. The main color is fixed in each model.

The user can set the main color, the range of colors and the saturation. Without these settings, each image stays the same.

The panel "Settings" also looks crooked. For example, the arrow of a list touches the frame: the distance is 2 px. The parts of the panel are in line after this task.

## Scope

- Change: three color settings, `hue`, `range` and `saturation`, in the engine, the link, the `/render` request, the file name and the panel.
- Change: the settings also apply to the fixed colors of the originals in the `dark` palette.
- Change: the samples of the palettes show the colors of the selected model.
- Change: the positions in the panel "Settings". The preview area can become higher together with the panel.
- Do not change: an image without color settings, and its link and file name.
- Do not change: the shapes of the models, `assembly/kernel.ts`, the thumbnails.

## Plan

### Current mechanism

Two sources give the colors of an image:

1. `createColors` in `src/engine/colors.ts` calculates a color from the hue of the model. The palette `color` has a hue range of 260° and a saturation of 0.9. The other palettes have 36° and 0.65. Each seed also moves the hue by up to 21°.
2. In the `dark` palette, eight models have the fixed colors of the originals: `darkColor`, `darkBackground`, `darkLight` and `levelColor` in `src/engine/models/`. `createColors` does not touch them.

The crooked parts of the panel come from `src/ui/styles.css`. The values are from Chrome at a width of 1773 px:

1. Chrome draws the arrow of a `select` without the padding: 2 px from the frame.
2. Chrome adds 4 px inside a `select`. Its text starts at 18 px, and the text of the seed field starts at 14 px.
3. The buttons of the palette have the padding `7px 3px 6px`. A sample is 4 px from the side and 8 px from the top.
4. The icon of the reset button ends 7 px before the right edge of the fields.
5. `.panel` is a grid that stretches its rows. In a large window, the distance between the parts grows from 18 to 37 px.

### Defaults and risks

- Default chosen: a color setting that is not set is `undefined`, and the interface shows "Auto". Then the engine uses its current colors without a calculation.
- Default chosen: for a fixed color of an original, `hue` turns the color by the difference from the hue of the model. `range` moves the hue closer to the main color or away from it, and 36 keeps it. `saturation` multiplies the saturation, and 65 keeps it. So the originals keep their two-color structure, and a slider that starts at the automatic value gives no jump.
- Default chosen: with `hue`, a seed does not move the hue. The user gets the selected color.
- Default chosen: limits are 0 to 359 for `hue`, 0 to 360 for `range`, 0 to 100 for `saturation`. All values are integers.
- Default chosen: the link and the file name contain a color setting only if it is set. A bad value makes the link bad, as for the other parameters.
- Default chosen: in the `mono` palette the settings have no effect, and the sliders are disabled. The link keeps the values.
- Risk: a slider changes the settings many times each second, and browsers limit `history.replaceState`. Safari permits 100 calls in 30 seconds. The page must write the link after a short pause.
- Risk: Bathymetry, Clifford and Vogel have channels above 255, and the canvas limits them. The calculation must limit them first.

### Steps

1. `src/engine/colors.ts`: the settings, the automatic values, and `adjust` for a fixed color.
2. `src/engine/scene.ts`, `src/engine/levels.ts`, `src/engine/render.ts` and the eight models: use `adjust` for each fixed color.
3. `src/engine/options.ts`, `src/engine/query.ts`, `src/engine/index.ts`: limits, check, link and file name.
4. `src/ui/components/ColorSettings.tsx`, `src/ui/components/PalettePicker.tsx`, `src/ui/components/SettingsForm.tsx`, `src/ui/hooks/useSettings.ts`, `src/ui/styles.css`: the panel.
5. Tests and `README.md`.

## Validation

`make check`, a comparison of pixel hashes before and after the change, and measurements of the panel in Chrome.

## Done when

1. `make check` passes.
2. Without color settings, the pixel hashes are the same as before the change: 13 models, four palettes, seeds 0, 42 and 999999, sizes 640 × 360 and 330 × 717.
3. A test proves for each model that `hue` gives an image with this main color in the palettes `dark` and `light`.
4. A test proves for each model that `saturation` 0 gives an image without color in the palettes `dark`, `light` and `color`.
5. A test proves for each model that the automatic values, set as numbers, do not change the original colors of the `dark` palette.
6. Tests prove that the link, the `/render` request and the file name keep the settings, that old links stay the same, and that bad values are rejected.
7. Tests of the page prove that a slider changes the link, that "Automatic colors" removes the settings, and that the sliders are disabled in `mono`.
8. In Chrome, 200 fast changes of a slider give maximum 5 changes of the link, and the last link has the last value.
9. In Chrome at widths of 1773, 900 and 390 px:
   - The arrow of a list is 10 to 14 px from the frame.
   - The text of a list and of the seed field start at the same position, maximum difference 1 px.
   - A sample of a palette has the same distance to the side and to the top.
   - The icon of the reset button ends at the right edge of the fields, maximum difference 1 px.
   - All parts of the panel have the same distance, maximum difference 1 px.

## Needs a person

- A look at the colors of the 13 models with some values of the sliders.
- A look at the panel in Safari and Firefox.

## Changes

- 2026-12-22: The scope forbade a change of the size of the preview area. The owner accepts that the area becomes higher together with the panel.
