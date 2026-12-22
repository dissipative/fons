# 001: Faster heavy models with WebAssembly and threads — report

**Task:** [001-wasm-kernel.md](001-wasm-kernel.md). **Date:** 2026-12-22. **Commit:** not committed.

**Outcome:** `done`

## Summary

Bathymetry and Clifford run in a WebAssembly kernel that calculates two values in each instruction. The browser divides Bathymetry, Clifford and Julia into jobs, runs each job in a Web Worker, and draws the image from the results. The server uses the same kernel in one thread. If WebAssembly SIMD is not available, the same jobs run in JavaScript and give the same pixels.

## Plan changes

- `asconfig.json` holds the compiler options, so the build command and the test use the same options.
- `render()` in `src/app.js` now writes an error to the console before it falls back to the main thread. Before, it hid the error.
- An image below 500,000 pixels uses one worker. The start of six workers takes longer than such a render.

## Changed files

- `assembly/kernel.ts`, `assembly/tsconfig.json`, `asconfig.json` — the kernel source and the compiler options.
- `src/kernel.wasm` — the compiled kernel, 7 KB.
- `src/engine.js` — `loadKernel`, `split` and `compute`. `draw` accepts a kernel or the results of the jobs. Six Clifford orbits replace one.
- `src/browser-worker.js` — new code of the Web Worker. Before, it was a string in `src/app.js`.
- `src/app.js` — `runWorker`, and jobs in `render`.
- `src/build.js` — puts the worker and the kernel into the page.
- `src/worker.js` — loads the kernel on the server.
- `src/kernel.test.js`, `src/build.test.js` — tests.
- `package.json`, `package-lock.json` — `assemblyscript` and `build:kernel`. The format check and ESLint include `assembly`.
- `README.md` — the new files and the build command.

## Checks

Local, on an Apple M1 Pro with macOS and Node.js 24.24.0:

- Format and lint: passed.
- Tests: 26 passed, 0 failed.
- Build: `npm run build` and the Docker image passed.
- Criterion 1, `make check`: passed.
- Criterion 2, reference hashes: passed. 300 of 300 renders of the other 12 models are identical. Bathymetry with the kernel: 25 of 25 identical.
- Criterion 3, same pixels with the kernel, without it, and for 1, 2 and 6 jobs: passed in `src/kernel.test.js`, for two sizes and three seeds.
- Criterion 4, the compiled form: passed in `src/kernel.test.js`, on macOS and on Linux.
- Criterion 5, export of 5120 × 2880 from a static HTTP server in the Chromium browser of the Claude app: passed. Each time includes the PNG file.

| Model | Before | After | Limit |
| --- | --- | --- | --- |
| Bathymetry | 4.80 s | 0.62–0.64 s | 1.0 s |
| Julia | 1.33 s | 0.58–0.64 s | 1.0 s |
| Clifford | 5.06 s | 1.33–1.34 s | 1.5 s |

- Criterion 6, clean `npm ci` and all checks in `node:24-bookworm-slim`: passed, 26 tests.
- More: the page with a damaged kernel gave the same PNG hashes in JavaScript, in 1.1 s for Bathymetry and 1.9 s for Clifford.
- More: the lit area of Clifford changed by maximum 0.26 percent in 40 seeds.
- More: the server process renders 5120 × 2880 in 3.3 s for Bathymetry and 2.6 s for Clifford.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- A look at the new Clifford image: open.
- An export in Safari and on a phone: open.

## Review

One round, by a reviewer with a fresh context. The reviewer confirmed all six criteria and reported two findings. Both are fixed.

1. Must fix: an exception in a Web Worker reached the page only after the 90-second timeout, because the message handler was `async`. The reviewer limited the kernel memory and got the PNG after 94.2 s. Fix: `src/browser-worker.js` sends the error to the page with `reportError`. The same test now gives the PNG after 4.3 s, and the console shows the `RangeError`.
2. Minor: no test ran several jobs in JavaScript. Fix: `src/kernel.test.js` runs each number of jobs with the kernel and without it. With the defect that the reviewer planted in `src/engine.js`, the test now fails.

After the fixes, `make check` passed again with 26 tests, on macOS and in the Linux container. The export times stayed within the limits of criterion 5: Bathymetry 0.64 s, Julia 0.58 s, Clifford 1.27 s.

## Known limitations

- Clifford uses one 16-bit counter for each pixel in each of three threads. At 7680 × 4320 this is about 200 MB, and a copy for a short time.
- The tests do not cover `src/app.js` and `src/browser-worker.js`. The checks in the browser were manual.
- The kernel and `src/engine.js` hold the same two formulas. The tests compare their pixels.

## Follow-ups

- Publication on GitHub Pages: `index.html`, a working "Copy link" button, and a deploy workflow.
