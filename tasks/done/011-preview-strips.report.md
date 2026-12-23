# 011: Preview without dark strips — report

**Task:** [011-preview-strips.md](011-preview-strips.md). **Date:** 2026-12-23. **Commit:** not committed.

**Outcome:** `done`

## Summary

The frame of the preview now has the ratio of the image that it shows. `Preview.tsx` gives this ratio to the styles as `--ratio`, and `styles.css` limits the height to 670 px and to the height of the window minus 60 px. In a window that is wider than 1000 px, the collection is below the preview and beside the panel. In a smaller window, the order is preview, panel, collection.

## Plan changes

- The line around the preview is a `box-shadow`, not a border. A border is a part of the ratio, and an image of 3440 × 1440 had strips of 1.4 px at the sides.
- The page always keeps the space for a scroll bar, with `scrollbar-gutter: stable`. See "Review", finding 1.
- The height of the window is `100svh`, not `100vh`, so a phone does not count the area behind its toolbars.
- The two fields of a custom size fill the row. See "Review", finding 7.
- The text in the preview has a maximum width. In the narrowest frame, 1:4, the hint about the size touched the right edge.

## Changed files

- `src/ui/components/Preview.tsx` — the ratio of the shown image.
- `src/ui/App.tsx` — `Gallery` is in the same grid as the preview and the panel.
- `src/ui/styles.css` — the frame, the grid, the change at 1000 px, the maximum width of the text, the space for a scroll bar, and the fields of a custom size.
- `src/ui/App.test.tsx` — a test of the ratio.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 242 passed, 0 failed. Before the change: 241. Line coverage is 97.1 percent.
- Build: `dist/index.html`, 89.2 kB.
- Criteria:
  1. Passed. `make lint` and `make test` gave exit code 0. The tests had a memory peak of 3.5 GB.
  2. Passed. The largest strip is 0.01 px.
  3. Passed. The largest strip is 0.02 px. For 1320 × 2868, the frame is 308 × 670 px, and 166 × 360 px in the window of 1440 × 420 px. It is always lower than the window.
  4. Passed. The left edge of the panel is the same for the three resolutions at each width. With scroll bars that are always visible, this is also true at 1440 × 1000 and 1200 × 950 px.
  5. Passed.
  6. Passed. In the full screen view, the image of 1320 × 2868 and the image of 5120 × 2880 are fully visible, and the frame has its old size after the exit.
  7. Passed.
  8. Passed. `src/ui/App.test.tsx`, "the frame of the preview has the ratio of the shown image".

The measurements are from a hidden Chrome 159 with a temporary profile, at 1773, 1440, 1100, 1001, 1000, 900 and 390 px, and at 1440 × 420 px. Each one had the three resolutions. A hidden view of WebKit, the engine of Safari, had strips of maximum 0.01 px at 1773, 1440, 900 and 390 px.

| Window | Frame before | Strips before | Frame now | Collection now |
| --- | --- | --- | --- | --- |
| 1773 × 1041 | 1106 × 676 | 27 px above and below | 1106 × 622 | Beside the panel |
| 1440 × 900 | 985 × 676 | 61 px above and below | 985 × 554 | Beside the panel |
| 900 × 900 | 529 × 666 | 184 px above and below | 837 × 471 | Below the panel |
| 390 × 844 | 363 × 204 | 1 px at the sides | 363 × 204 | Below the panel |

The table is for 5120 × 2880. The values "before" are from the page of commit `67fb3cb`, with the same script.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- A look at the page in Safari and Firefox: open. Only the layout ran in the engine of Safari.

## Review

One round, by an agent with a fresh context. It confirmed all criteria in Chrome 159 at 16 window sizes, criterion 4 only for scroll bars that take no space. Findings:

1. Minor: with scroll bars that are always visible, a higher preview added a scroll bar, and the panel moved by 14.5 px. Fixed with `scrollbar-gutter: stable`.
2. Minor: in a window of 1000 px or less, a change to a portrait resolution moves the list of resolutions down, because the preview above it becomes higher. Recorded in "Known limitations".
3. Minor: in WebKit, the image had strips of 1 px at the sides. Fixed: a `box-shadow` replaces the border.
4. Minor: two limitations in this report were not exact. Fixed.
5. Nit: a wrong frame size in this report. Fixed.
6. Nit: four declarations in `src/ui/styles.css` had no effect. Deleted.
7. Nit: in a wide panel, the fields of a custom size ended 66 px before the right edge. Fixed.

After the fixes, all checks and measurements ran again.

## Known limitations

- An empty space can stay below the collection, because the panel is higher. For 5120 × 2880, it is 142 px at a width of 1001 px and 38 px at 1200 px, and there is none from 1300 px. For 3440 × 1440, it is 54 px at 1440 px.
- From 1001 to about 1500 px, the collection shows fewer models at the same time: 6 in place of 7 at 1440 px, and 3 in place of 6 at 1001 px.
- In a window of 1000 px or less, a change to a portrait resolution moves the controls below the preview down, by up to 467 px on a phone.
- The full screen test ran in a hidden Chrome with a screen of 800 × 600 px.

## Follow-ups

- Task 010.
