# 012: Full screen preview on an iPhone — report

**Task:** [012-iphone-full-screen.md](012-iphone-full-screen.md). **Date:** 2026-12-23. **Commit:** not committed.

**Outcome:** `done`

## Summary

The button "Full screen" now works in Safari on an iPhone. `useFullscreen` in `src/ui/components/Preview.tsx` calls `requestFullscreen` in `try`. If this function does not exist, or the browser refuses it, the page shows the preview over the full window. The same button, now a cross at the top right, or the Escape key closes this view. Then the page gets its old scroll position. In a browser that permits full screen, nothing changed.

The cause is proven. In Safari on an iPhone 18 Pro (iOS 27.2, simulator), `Element.prototype.requestFullscreen` is `undefined`. A touch on the button of the old page gave `TypeError: n.current?.requestFullscreen is not a function`, and nothing else.

## Plan changes

- In the normal page, the new element has `display: contents`, so it has no box. With a box, Safari continued to paint the background of the closed view behind its toolbars. A test page with 11 variants showed that Safari removes this color only when the box does not exist.
- The page also stores its scroll position and restores it after the close. If the user zooms in the view with two fingers and then moves the image, Safari scrolls the page behind it, although the page has `overflow: hidden`. Without this step, the position changed from 102 to 0.
- There is no `touch-action` rule. `overflow: hidden` is sufficient in Safari 27, and `touch-action: pinch-zoom` stops the movement of a zoomed image with one finger.
- `.stage` is not a grid now, because the grid put the canvas at a wrong position in the new element. The canvas has `inset: 0`.
- While the view is open, `scrollbar-gutter` is `auto`. Without this, a browser with scroll bars that are always visible keeps an empty strip for them at the right of the view.
- The text in the preview is narrower in the view, so it does not go below the button.
- On a touch screen, the text fields have a font of 16 px in place of 14 px. This is a visible change of the panel "Settings". See "Review", finding 1.

## Changed files

- `src/ui/components/Preview.tsx` — the hook `useFullscreen`, and one new element around the canvas, the status and the button.
- `src/ui/components/Icon.tsx` — the icon `close`.
- `src/ui/styles.css` — the view over the full window, no scroll of the page behind it, and the font of the fields on a touch screen.
- `src/ui/App.test.tsx` — four tests.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 286 passed, 0 failed. Before the change: 282. Line coverage is 97.4 percent.
- Build: `dist/index.html`, 91.3 kB. Before the change: 90.4 kB.
- Broken code: each of nine wrong versions of `useFullscreen` fails at least one test, for example without the restored scroll position, without `catch`, or without Escape.
- Criteria:
  1. Passed. `make check` gave exit code 0.
  2. Passed. "the button uses the full screen function of the browser".
  3. Passed. "without this function, the page has its own full view".
  4. Passed. "a refusal of the browser opens the view of the page". Vitest fails for an unhandled error.
  5. Passed in Safari in the iOS Simulator. See the table.
  6. Passed in Safari in the iOS Simulator. Fast swipes in the open view did not change the scroll position. After the close, the frame had its old size, and the scroll position was the old one: 102 and 102, 93 and 93. This is also true after a turn to landscape and back, and after a zoom with two fingers.
  7. Passed. In a hidden Chrome, all measurements are the same for the page before and after the change: at the start, in the full screen view and after the exit. The windows were 1440 × 900 and 500 × 844 px, for both images.

| Image | Orientation | Window | View | Close button |
| --- | --- | --- | --- | --- |
| 1320 × 2868 | Portrait | 402 × 754 | 402 × 754 | 34 × 34 at 360, 14 |
| 1320 × 2868 | Landscape | 750 × 292 | 750 × 292 | 34 × 34 at 708, 14 |
| 5120 × 2880 | Portrait | 402 × 754 | 402 × 754 | 34 × 34 at 360, 14 |
| 5120 × 2880 | Landscape | 750 × 292 | 750 × 292 | 34 × 34 at 708, 14 |

Safari keeps the page inside the safe area at the left and right in landscape orientation, and paints the color of the view in the rest of the screen.

A refusal in a real browser: in Chrome, a page in a frame with `allow="fullscreen 'none'"` opened the view of the page, with no error. PageDown, Tab and the wheel did not scroll the page behind it, and Escape closed it. This is true with and without scroll bars that are always visible.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- A check on the iPhone of the owner, after the change is on the published page: open.

## Review

One round, by an agent with a fresh context. It confirmed the criteria 2 to 7 with its own checks, in the simulator and in Chrome, and criterion 1 from the logs. It confirmed criterion 5 only for a page without zoom, see finding 1. Findings:

1. Major: after a touch on the field "Seed", Safari kept the page zoomed to 1.14. With an image of 1320 × 2868, the button "Full screen" was then visible, but the cross of the opened view was outside of the screen. Fixed: the fields have a font of 16 px on a touch screen, so Safari does not zoom. In the simulator, after a new seed, the zoom was 1 and the cross was visible. The lists do not zoom the page, and they keep their font.
2. Minor: this report described that limitation incorrectly. Fixed.
3. Minor: the page behind the view can also move without a new touch. Recorded in "Known limitations".
4. Nit: the tests permitted a view that blocks all keys. Fixed: the test now also uses Enter.
5. Nit: a sentence in the summary was too broad. Fixed.
6. Nit: two sentences used words that the writing rules ban. Fixed.

After the fixes, `make check`, the Chrome checks and the check with the field in the simulator ran again, and all passed.

## Known limitations

- The browser pane of the Claude app does not refuse the function. After a click, its promise never ends, and the page cannot know this. So the button does nothing there, the same as before.
- If the user zooms the page with two fingers and then opens the view, a part of the view, or its button, can be outside of the screen. The user can move the view with one finger, or zoom out.
- If a swipe starts in the first moment after the touch on the button, the page behind the view scrolls. This occurred at 17 ms and did not occur at 82 ms. A slow scroll that did not end before the touch can also move the page by some pixels. The close restores the position.
- A screen reader can read the controls behind the view.
- In Chrome, the exit from the full screen view of the browser can change the scroll position. This was the same before the change.
- The checks ran only in iOS 27.2. A Safari older than version 15.4 does not know `:has`, so the page behind the view can scroll there.

## Follow-ups

None.
