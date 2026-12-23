# 010: Strength of the background glow

**Area:** `src/engine/`, `src/ui/`. **Depends on:** 008.

## Goal

The user wants Phase on a black background for an OLED screen. The background always has a glow behind the wave, and no setting can remove it.

The user can make the glow weaker, down to a black background, or stronger. In the `light` palette, the background becomes white. Without this setting, each image stays the same.

## Scope

- Change: one setting for the strength of the glow, in the engine, the link, the `/render` request, the file name and the panel.
- Change: the setting applies to the halo that `paintBackground` in `src/engine/scene.ts` draws, to the `darkBackground` of the originals, and to the `darkLight` of Clifford and Gray–Scott.
- Do not change: an image without this setting, and its link and file name.
- Change: at 0 percent, the background is black, or white in the `light` palette. For Clifford and Gray–Scott, this is true in all palettes.
- Do not change: Julia, Bathymetry and Interference. Their pixels cover the background, so the slider is disabled for them.

## Plan

### Current mechanism

`paintBackground` in `src/engine/scene.ts` fills the image with a dark base color. Then it draws the light: one halo from the colors of the palette, or the glows of the original in the `dark` palette. Clifford and Gray–Scott do not use this background. `paintLevels` in `src/engine/levels.ts` gives a color to each pixel, and adds `darkLight` in the `dark` palette. Their base color is the color of level 0. In the other palettes, they have no light.

### Defaults and risks

- Default chosen: `glow` is an integer from 0 to 200 percent, and 100 is the normal value. It is not in the link and the file name.
- Default chosen: below 100 percent, the light and the base color become weaker together. So the change to black has no jump.
- Default chosen: above 100 percent, only the light becomes stronger. In the palettes `light`, `color` and `mono`, Clifford and Gray–Scott then get a light like the halo of the other models.
- Default chosen: the slider "Glow" is after "Saturation", in the group "Adjustments".
- Default chosen: the dark area inside the tube of Trefoil is a part of the knot, so it does not become black.
- Risk: at 100 percent, each color must have the same bits as before.

### Steps

1. `src/engine/options.ts`, `src/engine/query.ts`, `src/engine/index.ts`: the setting, its limits, the link and the file name.
2. `src/engine/scene.ts`, `src/engine/levels.ts`: the light and the base color.
3. `src/engine/models/model.ts` and three models: a mark for a model that covers the background.
4. `src/ui/components/Adjustments.tsx`: the slider.
5. Tests and `README.md`.

## Validation

`make check`, a comparison of pixel hashes before and after the change, and sample images.

## Done when

1. `make check` passes.
2. Without the setting, the pixel hashes of all models are the same as before the change.
3. A test proves that, at 0 percent, each pixel of an empty background is black, or white in the `light` palette, for each palette and each model that does not cover the background.
4. A test proves for each model that the setting changes the image, or that its slider is disabled.
5. Tests prove that the link, the `/render` request and the file name keep the setting, and that bad values are rejected.
6. A test of the page proves that the slider changes the link, and that the reset button removes the setting.

## Needs a person

- A look at the weakest and the strongest glow of the models.

## Changes

- 2026-12-23: Before the work started, the owner selected a black background for 0 percent, from sample images.
- 2026-12-23: Before the work started, the agent extended the scope: the glow also works for Clifford and Gray–Scott in the palettes `light`, `color` and `mono`. Without this, these palettes have no black background. The agent told the owner.
