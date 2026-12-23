# 014: Share sheet for the PNG on an iPhone

**Area:** `src/ui/rendering/export.ts`, `src/ui/hooks/`, `src/ui/App.tsx`, `src/ui/components/SettingsForm.tsx`. **Depends on:** none.

## Goal

The owner opens the published page in the browser of Telegram on an iPhone and touches "Download PNG". The image opens as a page with the address `blob:https://dissipative.github.io/12f82e1f-…`. Then the owner shares it, and Telegram sends this address. The address is useless on each other device.

On an iPhone, the button gives the PNG file itself to the share sheet of iOS. There, the user can save the image in Photos or in Files, or send it to an app.

## Scope

- Change: on an iPhone, in Safari and in the browser of an app, the button opens the share sheet with the PNG file.
- Change: if the render is too slow for this, the page keeps the PNG, and a second touch opens the share sheet without a new render.
- Do not change: the download in all other browsers. This includes an iPad and Android.
- Do not change: the image, the link, the engine and the server.

The owner tried a test version in the iOS Simulator and selected this solution for all browsers on an iPhone, not only for Telegram.

## Plan

### Current mechanism

`download` in `src/ui/App.tsx` calls `exportPng`, and then `saveFile` in `src/ui/rendering/export.ts`. `saveFile` clicks a link to a `blob:` address with the attribute `download`. Safari downloads this file.

Telegram for iOS shows the page in a `WKWebView`. In `BrowserWebContent.swift` of its public source, the function `decidePolicyFor navigationAction` handles a download with the scheme `blob` as a usual navigation. So the image replaces the page. The share button of Telegram then sends the address of the open page.

A test app with a `WKWebView` and the same policy showed this in the iOS Simulator (iPhone 18 Pro, iOS 27.2):

- After the click, the address of the view was `blob:https://dissipative.github.io/…`.
- `navigator.canShare({ files })` gave `true`, and `navigator.share({ files })` opened the share sheet with the PNG.
- WebKit accepts this call only for a short time after a touch. It opened the sheet after 4 seconds, and gave `NotAllowedError` after 6 seconds.

### Solution

A new hook `usePngExport` contains the state of the export. After the render, it gives the file to the share sheet on two conditions. The browser is on an iPhone, and `navigator.canShare` accepts the file. In all other cases, it downloads the file as before.

The hook keeps the file until the settings change. During this time, the button has the text "Share PNG" and an icon of iOS, and it opens the share sheet immediately.

### Defaults and risks

- Default chosen: the page finds an iPhone in `navigator.userAgent`. `canShare` alone is not sufficient, because Chrome and Safari on a computer also have it, and there the direct download is better.
- Default chosen: if WebKit refuses the share sheet after a slow render, a message tells the user to touch "Share PNG".
- Default chosen: if the user changes the settings during a slow render, the page does not keep the old image, and the message tells the user to touch "Download PNG" again.
- Default chosen: a closed share sheet is not an error, and shows no message.
- Risk: the share sheet opens some time after the touch, so the user can touch the button two times. The second call must not show an error.
- Risk: a page without HTTPS on a network address has no `navigator.canShare`. The page then downloads the file as before.

### Steps

1. `src/ui/rendering/export.ts`: a function that finds out if the share sheet accepts the file, a function that opens it, and the old download.
2. `src/ui/hooks/usePngExport.ts`: the state of the export, moved from `src/ui/App.tsx`.
3. `src/ui/components/SettingsForm.tsx`, `src/ui/components/Icon.tsx`: the text and the icon of the button.
4. `src/ui/App.test.tsx`: the cases in "Done when".
5. `README.md`: one line about the iPhone.
6. Checks in the iOS Simulator, in Safari and in the test app.

## Validation

`make check`, tests through the button of the page, and checks in the iOS Simulator with the built page.

## Done when

1. `make check` passes.
2. A test proves that, on an iPhone, the share sheet gets one PNG file with the correct name and type, and that no download starts.
3. A test proves that, after `NotAllowedError`, a second touch opens the share sheet with no second render. It also proves that a change of the settings removes the kept file.
4. A test changes the settings during the render, and then the sheet gives `NotAllowedError`. It proves that the message does not name the button "Share PNG".
5. A test proves that a closed share sheet shows no message. The same is true for a second touch before the sheet opens. A different error shows a message.
6. A test proves that the page downloads the file in a browser that has `canShare` and is not on an iPhone. The same is true on an iPhone without `canShare`.
7. In the iOS Simulator, a touch on the button opens the share sheet with the PNG, and the address of the page stays the same. This is true in Safari and in a `WKWebView` with the policy of Telegram.
8. In the iOS Simulator, after a render of more than 6 seconds, the button "Share PNG" opens the share sheet.
9. In the iOS Simulator, the action to save the image puts a PNG with the selected size in Photos. The share sheet also has an action to save it in Files.

## Needs a person

- A check in Telegram on the iPhone of the owner, after the change is on the published page.

## Changes
