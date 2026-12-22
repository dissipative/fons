# 011: Preview without dark strips

**Area:** `src/ui/styles.css`, `src/ui/components/Preview.tsx`. **Depends on:** 008, because the height of the panel changes.

## Goal

The user opens the page in a window with a width of 1440 px. The preview area is higher than 16:9, because it stretches with the panel "Settings". So an image of 5120 × 2880 has a dark strip of about 28 px above and below. In a window of 900 px, each strip is about 151 px high. In a window of 1773 px, the strips are at the sides, about 11 px each.

The frame of the preview fits the image, so there are no dark strips.

## Scope

- Change: the preview area takes the aspect ratio of the selected resolution, inside the available width and height.
- Do not change: the image, the full screen view, the panel "Settings".
- Open: in a narrow window, the preview becomes lower than the panel. The free space below it can stay empty, or the panel can move below the preview at a larger width than now. Now this occurs at 760 px.

## Plan

Fill this section before the first change.

## Validation

`make check`, and measurements in Chrome at widths of 1773, 1440, 900 and 390 px.

## Done when

1. `make check` passes.
2. In Chrome at widths of 1773, 1440, 900 and 390 px, the image touches the frame on all four sides for 5120 × 2880, maximum difference 1 px.
3. The same is true for 3440 × 1440. For 1320 × 2868, the frame is not higher than the window.
4. A change of the resolution does not move the panel "Settings" horizontally.
5. The page has no horizontal scroll at these widths.
6. The full screen view shows the full image.

## Needs a person

- A look at the page in Safari and Firefox.

## Changes
