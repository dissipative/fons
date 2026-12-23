# 011: Preview without dark strips

**Area:** `src/ui/styles.css`, `src/ui/components/Preview.tsx`. **Depends on:** 008, because the height of the panel changes.

## Goal

The user opens the page in a window with a width of 1440 px. The preview area is higher than 16:9, because it stretches with the panel "Settings". So an image of 5120 × 2880 has a dark strip of about 28 px above and below. In a window of 900 px, each strip is about 151 px high. In a window of 1773 px, the strips are at the sides, about 11 px each. With the sliders of task 009, the strips at 1440 px are about 58 px high.

The frame of the preview fits the image, so there are no dark strips.

## Scope

- Change: the preview area takes the aspect ratio of the selected resolution, inside the available width and height.
- Do not change: the image, the full screen view, the panel "Settings".
- Change: in a window that is wider than 1000 px, the collection moves below the preview, beside the panel. So the space below the preview is not empty.
- Change: in a window of 1000 px or less, the panel moves below the preview. Before, this occurred at 760 px.

## Plan

### Current mechanism

`.main` in `src/ui/styles.css` is a grid with two columns. The grid makes the preview column as high as the panel, and `.stage` fills the rest of this height with `flex: 1`. The canvas has `object-fit: contain`, so the image keeps its ratio, and the dark background of `.stage` is visible around it. Below 760 px, `.stage` always has the ratio 16:9, also for a portrait image.

`Gallery` is below `.main`, over the full width.

### Defaults and risks

- Default chosen: the frame gets the ratio of the image that it shows, not of the new settings. So the frame and the image change at the same time.
- Default chosen: the frame has a maximum height of 670 px, and it is always 60 px lower than the window. A portrait image is in the center of the column.
- Default chosen: while the settings are not valid, the frame keeps its ratio.
- Risk: the frame has a border of 1 px, so the inner area does not have the exact ratio. The difference must stay below 1 px.
- Risk: in the full screen view, the ratio and the maximum height must not apply.

### Steps

1. `src/ui/components/Preview.tsx`: the ratio of the shown image, as a CSS variable.
2. `src/ui/App.tsx`: `Gallery` moves into `.main`.
3. `src/ui/styles.css`: the frame, the grid, and the change at 1000 px.
4. Tests, and measurements in the browser.

## Validation

`make check`, and measurements in Chrome at widths of 1773, 1440, 900 and 390 px.

## Done when

1. `make check` passes.
2. In Chrome at widths of 1773, 1440, 900 and 390 px, the image touches the frame on all four sides for 5120 × 2880, maximum difference 1 px.
3. The same is true for 3440 × 1440. For 1320 × 2868, the frame is not higher than the window.
4. A change of the resolution does not move the panel "Settings" horizontally.
5. The page has no horizontal scroll at these widths.
6. The full screen view shows the full image.
7. In Chrome at widths of 1773, 1440 and 1100 px, the collection is below the preview and beside the panel, and its right edge is not past the right edge of the preview column. At 900 and 390 px, the order is preview, panel, collection.
8. A test proves that the frame gets the ratio of the shown image, and keeps it while the settings are not valid.

## Needs a person

- A look at the page in Safari and Firefox.

## Changes

- 2026-12-23: The owner selected the position of the collection below the preview, before the work started.
