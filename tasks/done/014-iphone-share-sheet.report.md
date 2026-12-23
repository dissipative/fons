# 014: Share sheet for the PNG on an iPhone — report

**Task:** [014-iphone-share-sheet.md](014-iphone-share-sheet.md). **Date:** 2026-12-23. **Commit:** not committed.

**Outcome:** `done`

## Summary

On an iPhone, the button "Download PNG" now opens the share sheet of iOS with the PNG file. The new hook `usePngExport` in `src/ui/hooks/usePngExport.ts` renders the file and calls `navigator.share`. So the browser of Telegram gets a file and does not open a `blob:` page. The page keeps the file until the settings change, and the button "Share PNG" opens the share sheet again without a render. In all other browsers, the page downloads the PNG as before.

The cause is proven with a test app that has a `WKWebView` and the navigation policy from the public source of Telegram. The check in Telegram itself is open.

## Plan changes

- The hook removes the kept file in `useLayoutEffect`, not in `useEffect`. See "Review", finding 4.

## Changed files

- `src/ui/rendering/export.ts` — `exportPng` gives a `File` with its name. `canShareFile` and `shareFile` are new. `saveFile` is now `downloadFile`.
- `src/ui/hooks/usePngExport.ts` — the state of the export, the kept file and the messages. A part of this code was in `src/ui/App.tsx`.
- `src/ui/App.tsx` — uses the hook.
- `src/ui/components/SettingsForm.tsx` — the component `SaveButton` with the two texts.
- `src/ui/components/Icon.tsx` — the icon `share`.
- `src/ui/App.test.tsx` — eight tests, which give 12 results with their variants.
- `README.md` — one line about the iPhone.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 305 passed, 0 failed. Before the change: 293. Line coverage is 97.49 percent.
- Build: `dist/index.html`, 92.6 kB. Before the change: 91.7 kB.
- Broken code: each of 19 wrong versions of the change fails at least one test. Examples: no check for an iPhone, no kept file, an error for a closed sheet.
- Criteria:
  1. Passed. `make -j2 check` gave exit code 0.
  2. Passed. "on an iPhone, the share sheet gets the PNG file".
  3. Passed. "after a slow render, a second touch opens the share sheet".
  4. Passed. "a change during a slow render does not keep the old PNG".
  5. Passed. "a closed share sheet and a second touch show no message" and "a failure of the share sheet shows a message".
  6. Passed. "the page downloads the PNG on …" for a Mac, Windows, an iPad and Android, and "an iPhone that … downloads the PNG" for two cases.
  7. Passed in the iOS Simulator (iPhone 18 Pro, iOS 27.2). In the test app, the sheet had `Fons-phase-dark-42-5120x2880`, 11.1 MB, and the address of the page stayed the same. In Safari, the sheet had `Fons-hopf-dark-42-1320x2868`, 4.3 MB.
  8. Passed in Safari in the iOS Simulator, with a build that waits 7 seconds after the render. WebKit refused the first call, and the message was "The PNG is ready. Touch Share PNG." The button then opened the sheet. After a new seed during the render, the message was "The settings changed. Touch Download PNG again."
  9. Passed in the test app. "Save Image" put a PNG of 5120 × 2880 pixels and 11,120,178 bytes in Photos. The sheet also has "Save to Files".

More checks:

- WebKit gives `InvalidStateError` for a call while the sheet opens. A test page showed this with calls after 100 and 300 ms.
- In the browser pane of the Claude app on a Mac, the page downloads a PNG of 1320 × 2868 pixels, and the button keeps its text.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- A check in Telegram on the iPhone of the owner, after the change is on the published page: open.

## Review

One round, by an agent with a fresh context. It confirmed the criteria 2 to 6 with its own run, and criterion 1 from the log. It did not check the criteria 7 to 9, because it did not use the simulator. Findings:

1. Minor: no test failed for a version that opens the share sheet and also clicks the `blob:` link after a refusal. Fixed: the test of the slow render now also checks the downloads.
2. Minor: no test covered an iPad or Android, although their download must not change. Fixed: one test runs for a Mac, Windows, an iPad and Android.
3. Minor: the sentence in the README was too general for a page without HTTPS. Fixed, also in "Known limitations".
4. Nit: for a maximum of 35 ms after a change of the settings, the button still had the old file. Fixed with `useLayoutEffect`. No test covers this, because the test DOM runs both effects together.
5. Nit: three more wrong versions passed the tests. Fixed: the tests now refuse the file, change the zoom, and check that the sheet gets no link.
6. Nit: no test covered the message for a bad seed. Fixed.
7. Nit: the statement about an iPad was not proven. Fixed in "Known limitations".
8. Nit: some sentences were longer than 25 words. Fixed. The meaning of the criteria did not change.

After the fixes, `make check`, the 19 wrong versions and the check of the share sheet in the test app ran again, and all passed.

## Known limitations

- WebKit accepts the share sheet only for about five seconds after a touch. On an iPhone, a large image can need more time, and the user then touches the button two times.
- After a change of the settings during the render, the share sheet can still open with the image of the old settings. This occurs if the last touch is not older than five seconds. The download on a computer does the same.
- A page without HTTPS on a network address has no share sheet. An iPhone downloads the file there, as before.
- On an iPad, the page still downloads the file. The source of Telegram has no other path for an iPad, so the old problem probably stays there. No check ran on an iPad.
- In Telegram on Android, the public source ignores a download with a `blob:` address. The page does not show a message there. No check ran on Android.

## Follow-ups

- The same share sheet on an iPad.
- A message in Telegram on Android that tells the user to open the page in a browser.
