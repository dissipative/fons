# 003: TypeScript source and Preact components — report

**Task:** [003-typescript.md](003-typescript.md). **Date:** 2026-12-22. **Commit:** 77bcdec.

**Outcome:** `done`.

## Summary

All code in `src/` is TypeScript. Node.js runs the server files directly, and Vite builds the page. The interface consists of Preact components with one state in `useSettings`. The engine has one file for each model. The browser and the server share the parse of the parameters and the name of the PNG in `src/engine/query.ts`. The images, the links and the look of the page did not change.

## Plan changes

- `defaultOptions`, `limits` and the format of a link moved to the engine, because the interface, the server and the tests use them.
- `npm run dev` is new. It is the Vite development server.
- `engines` is `^22.18 || >=24`, not `>=22.18`. The first versions of Node.js 23 do not run `.ts` files without a flag.
- The page contains the license text of Preact, because it contains the code of Preact.
- Behavior that is different from the old code:
  - A link with an empty `seed` gives the default settings. Before, it gave seed 0. The server rejected this value before and rejects it now.
  - The preview does not render again after a change to or from full screen. The image was the same.
  - The algorithm name changes also while the size is not valid.
  - If a client disconnects during a render, the server accepts the next render immediately, not after the end of the stopped process.
  - The PNG response has a `Content-Length` header.
  - The gallery scrolls to the selected tile only after a change of the model. Before, it did this after each change.
- `eslint.config.mjs` is the only JavaScript file, as planned.

## Changed files

- `src/engine/` — replaces `src/engine.js`. `models/` has one file for each model. `kernel.wasm` moved here without a change.
- `src/server/` — replaces `src/server.js` and `src/worker.js`. `main.ts` is the entry point.
- `src/ui/` — replaces `src/app.js`, `src/browser-worker.js` and `src/page.html`.
- `index.html`, `vite.config.ts` — replace `src/build.js` and `vitest.config.js`.
- `src/build.test.ts`, `src/engine/*.test.ts`, `src/server/server.test.ts`, `src/ui/App.test.tsx` — the tests. The tests of the interface are new.
- `assembly/kernel.ts`, `asconfig.json` — new paths only.
- `package.json`, `package-lock.json` — new scripts, `preact`, `vite`, `happy-dom`, Node.js 22.18.
- `tsconfig.json`, `Dockerfile`, `.dockerignore`, `.github/workflows/quality.yml`, `README.md` — the new structure and build.

## Checks

Local:

- Format and lint: passed. `npm run lint` reads 55 files, 11 of them `.tsx`.
- Tests: 50 of 50 passed. Before the change: 27 of 27. Line coverage is 90 percent, before 67 percent.
- Build: `dist/index.html`, 66.8 kB. Before the change: 85.2 kB.
- Criteria:
  1. Passed. `make check` on macOS with Node.js 24.24.0, and from a clean `npm ci` in a `node:24-bookworm` container. The run in the container was before the fixes of the review.
  2. Passed. The new file list has no `.js` file. A search for the word `any` in `src/` finds nothing.
  3. Passed. 637 of 637 SHA-256 hashes of pixels are the same. This check ran again after the fixes of the review.
  4. Passed. 26 of 26 exports are the same: 13 models at 1920 × 1080 `color` and 700 × 1500 `light`. Clifford, Bathymetry and Julia are also the same at 5120 × 2880. See the first item in "Known limitations". This check was before the fixes of the review, which changed no drawing code.
  5. Passed. Test "the build gives one file that loads no other file". The names of XML formats, `http://www.w3.org/...`, are in the script, but the browser does not open them.
  6. Passed. 12 tests in `src/ui/App.test.tsx`.
  7. Passed. The container gave the page in server mode, a PNG of 5120 × 2880, and status 400 for bad parameters.
  8. Passed. The test compiles the source. The SHA-256 hash of `kernel.wasm` starts with `74c6bb82` before and after the change.
- Look of the page: position, size, colors and text of about 100 elements are the same in the old and the new page, at widths of 1500, 900 and 375 pixels, with a standard and a custom size.
- Export time at 5120 × 2880, old and new: Clifford 1225 and 1263 ms, Bathymetry 623 and 637 ms, Julia 577 and 583 ms. One measurement each.
- Node.js 22.18.0 in a container: the build passed, and the server gave a PNG.
- `actionlint` in a container: no problem in `quality.yml`.
- In the built-in browser: the page as a local file, from the server, and from `npm run dev`. There were no errors in the console.

Live (deploy, production, real device):

- GitHub run 51139243629 for commit 77bcdec: the jobs `checks` and `publish` passed.
- <https://dissipative.github.io/fons/> gives status 200. Its SHA-256 hash is the same as the hash of the local `dist/index.html`.
- In Chrome, a link with parameters opened Julia with the correct palette, seed and size. The page showed the preview and 13 thumbnails, with no errors in the console.
- In Chrome, the export of Julia at 1920 × 1080 gave the same pixels as the page before the change. The other 12 models were not exported from the published page.

Skipped:

- None.

Needs a person:

- A look at the published page after the push: not done by a person. An agent opened the page in Chrome.
- An export in Safari and on a phone: not done.

## Review

One round, by an agent with a fresh context. It repeated 608 pixel comparisons, the build from a clean copy and the container. Findings:

1. An edit of the first digit in a number field gave a wrong number: `1080` became `802`, not `2080`. Fixed: `NumberInput` keeps the typed text. A test covers this, and real key presses in the browser gave `2080`.
2. The full-screen button had a different color under the pointer, because a class has a lower weight than an `id`. Fixed with the selector `.stage .expand`. The color in the browser is `rgba(16, 18, 21, 0.667)` again.
3. A failed render and a disconnect had no test. Fixed: two tests in `src/server/server.test.ts`.
4. The comment of `Levels` was false for Clifford. Fixed: jobs give the type `JobResult`.
5. For a repeated parameter, the first value counted. Fixed: the last value counts, as before. A test covers this.
6. The type checker gave `any` to three parameters in tests. Fixed.
7. The report did not list the scroll of the gallery. Added to "Plan changes".
8. Opinions of the reviewer, all accepted: the exact Node.js versions, the license of Preact, `JobRange` in place of `Range`, no `useCallback`, one import in `Preview.tsx`.

## Known limitations

- In the browser, lines can have different pixels if two renders run at the same time. The first comparison exported from the old and the new page together, and 4 of 26 exports were different. The old page alone also gave two different results for the same options. One export after the other gave equal pixels in each of 6 repetitions.
- The test DOM has no canvas and no Web Workers. `render-image.ts`, `render-worker.ts` and `thumbnail.ts` have no automatic test, as before. The comparison in the browser used them.

## Follow-ups

None.
