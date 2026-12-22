# 010: Strength of the background glow

**Area:** `src/engine/`, `src/ui/`. **Depends on:** 008.

## Goal

The user wants Phase on a black background for an OLED screen. The background always has a glow behind the wave, and no setting can remove it.

The user can make the glow weaker, down to an even background, or stronger. Without this setting, each image stays the same.

## Scope

- Change: one setting for the strength of the glow, in the engine, the link, the `/render` request, the file name and the panel.
- Change: the setting applies to the halo that `paintBackground` in `src/engine/scene.ts` draws, to the `darkBackground` of the originals, and to the `darkLight` of Clifford and Gray–Scott.
- Do not change: an image without this setting, and its link and file name.
- Do not change: Julia, Bathymetry and Interference. Their pixels cover the background, so the slider is disabled for them. For Clifford and Gray–Scott, this is also true in the palettes `light`, `color` and `mono`.
- Open: with the weakest glow, the background is the dark base color, or it is black. Ask the owner before the first change.

## Plan

Fill this section before the first change.

## Validation

`make check`, a comparison of pixel hashes before and after the change, and sample images.

## Done when

1. `make check` passes.
2. Without the setting, the pixel hashes of all models are the same as before the change.
3. A test proves that, with the weakest glow, the four corners and the center of an empty background have the same color.
4. A test proves for each model that the setting changes the image, or that its slider is disabled.
5. Tests prove that the link, the `/render` request and the file name keep the setting, and that bad values are rejected.
6. A test of the page proves that the slider changes the link, and that the reset button removes the setting.

## Needs a person

- A look at the weakest and the strongest glow of the models.

## Changes
