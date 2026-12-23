# 012: Full screen preview on an iPhone

**Area:** `src/ui/components/Preview.tsx`, `src/ui/styles.css`. **Depends on:** 011.

## Goal

The owner opens the page in Safari on an iPhone and touches the button "Full screen" in the preview. Nothing happens, and there is no message.

The button shows the image over the full screen of the iPhone, and the user can close this view.

## Scope

- Change: if the browser cannot show the preview in its own full screen view, or refuses it, the page shows the preview over the full window.
- Change: this view has a visible button to close it, and it works on a touch screen.
- Do not change: the full screen view in a browser that supports it, for example Chrome and Safari on a Mac.
- Do not change: the image, the link, the engine and the server.

### Probable cause

`toggleFullscreen` in `src/ui/components/Preview.tsx` calls `stage.current?.requestFullscreen()`. Safari on an iPhone does not have this function for an element that is not a video, so the call throws an error and nothing else happens. Prove this before the change. The page also ignores a refusal: `requestFullscreen` can return a rejected promise.

## Plan

### Current mechanism

The button calls `stage.current?.requestFullscreen()`. In Safari on an iPhone 18 Pro (iOS 27.2, simulator), `Element.prototype.requestFullscreen` is `undefined`, and only a video has `webkitEnterFullscreen`. A touch on the button gives `TypeError: n.current?.requestFullscreen is not a function`. Nothing catches this error, and the page shows no message. So the probable cause is correct.

In a browser with this function, a refusal is a rejected promise. Nothing catches it either.

### Solution

`toggleFullscreen` calls the function of the browser in `try`. A missing function and a refusal both end in `catch`, and `catch` opens the view of the page.

A new element inside `.stage` contains the canvas, the status and the button. In the open view, this element gets the class `full-view` with `position: fixed`. The frame `.stage` stays in its place with its ratio, so the page behind the view does not change its height or its scroll position.

### Defaults and risks

- Default chosen: the same button closes the view. In the open view, it has the icon of a cross and the title "Close full screen", and it is at the top right. Safari can use a touch near the bottom edge for its own toolbar.
- Default chosen: the Escape key closes the view. The Tab key does nothing in the view, because focus on a hidden control scrolls the page behind it.
- Default chosen: zoom with two fingers stays possible in the view. Safari zooms the page when the user touches a small text field, and without this gesture, the user cannot go back to the full view.
- Default chosen: `viewport-fit` stays as it is, so Safari keeps the page inside the safe area.
- Risk: `overflow: hidden` on the page does not stop each scroll in Safari on an iPhone. Check it with a touch.
- Risk: the toolbar of Safari is transparent, so the page behind the view can be visible below it.

### Steps

1. `src/ui/components/Preview.tsx`: the call in `try`, the state of the view, and the keys. `src/ui/components/Icon.tsx`: the cross.
2. `src/ui/styles.css`: the view over the full window, and no scroll of the page behind it.
3. `src/ui/App.test.tsx`: the three cases, and the two ways to close the view.
4. Checks in Safari in the iOS Simulator, in Chrome, and in the browser pane of the Claude app, which refuses the function.

## Validation

`make check`, a test for each of the three cases (supported, not available, refused), and a check in Safari in the iOS Simulator, or in another view of WebKit without a full screen function.

## Done when

1. `make check` passes.
2. A test proves that the button uses the full screen function of the browser if it exists.
3. A test proves that, without this function, the button opens the view of the page, and that the user can close it with the button and with the Escape key.
4. A test proves that a refusal of the browser opens the same view, and leaves no unhandled error.
5. In the iOS Simulator with Safari, or in a WebKit view without the function, the opened view covers the full visible window in portrait and landscape orientation, for images of 1320 × 2868 and 5120 × 2880. The full image is visible, and the close button is inside the safe area of the screen.
6. While the view is open, the page behind it does not scroll. After the close, the preview has its old size, and the page has its old scroll position.
7. In Chrome, the full screen view and the size after the exit are the same as before.

## Needs a person

- A check on the iPhone of the owner, after the change is on the published page.

## Changes
