# 001: Faster heavy models with WebAssembly and threads

**Area:** `src/engine.js`, the browser renderer, the build. **Depends on:** none.

## Goal

A user exports Bathymetry at 5120 × 2880 and waits 4.8 seconds. Clifford takes 5.1 seconds. The other 11 models take 1.4 seconds or less.

The user wants the heavy models to export in about one second, with no backend, so that the page can run on GitHub Pages.

## Scope

- Change: Bathymetry uses WebAssembly with SIMD in parallel threads.
- Change: Clifford uses WebAssembly with SIMD in three threads. The owner accepted that its points move.
- Change: Julia uses JavaScript in parallel threads.
- Change: the server uses the same WebAssembly code in its render process.
- Do not change: the images of the other 12 models, the user interface, the `/render` parameters.

## Plan

### Current mechanism

`draw()` in `src/engine.js` draws a model on a canvas in one thread. Bathymetry, Clifford, Julia and Gray–Scott go through `paintField()`, which calls a function for each pixel. `render()` in `src/app.js` starts one Web Worker for each image. `src/build.js` puts all code into one HTML page as text.

Clifford calculates each point from the previous point, so one orbit cannot run in two threads.

### Defaults and risks

- Default chosen: AssemblyScript, because its syntax is TypeScript and it installs from npm.
- Default chosen: `src/kernel.wasm` is in the repository. Then `npm start` and the Docker image need no compiler. A test compiles the source and compares the bytes.
- Default chosen: Clifford always has six orbits, for each number of threads. The image must not depend on the machine.
- Default chosen: the JavaScript fallback for Clifford uses the same sine polynomial as the WebAssembly code, so both give the same points.
- Default chosen: 16-bit point counters. A pixel is white from about 400 points, and the counters stop at 65535. This halves the memory.
- Risk: GitHub Pages cannot set the headers for `SharedArrayBuffer`. Each thread has its own memory, and the results are transferred.
- Risk: a browser without WebAssembly SIMD. The engine then uses JavaScript.

### Steps

1. `assembly/kernel.ts`, `package.json`: the kernel and its build command.
2. `src/engine.js`: split a render into jobs, compute a job, draw from the results.
3. `src/browser-worker.js`, `src/app.js`, `src/build.js`: run jobs in Web Workers.
4. `src/worker.js`: use the kernel on the server.
5. Tests, README.

## Validation

`make check`, a comparison of pixel hashes with the code before the change, and timed exports in a browser.

## Done when

1. `make check` passes.
2. For the 12 models other than Clifford, the hashes of all 300 reference renders are the same as before the change. For Bathymetry this is also true with the kernel.
3. Tests prove that Clifford, Bathymetry and Julia give the same pixels with the kernel, without it, and for different numbers of jobs.
4. A test proves that `src/kernel.wasm` is the compiled form of `assembly/kernel.ts`.
5. In the offline page on an Apple M1 Pro, a 5120 × 2880 export takes less than 1.0 second for Bathymetry and Julia, and less than 1.5 seconds for Clifford.
6. The checks pass from a clean `npm ci` in a Linux container with Node.js 24.

## Needs a person

- A look at the new Clifford image.
- An export in Safari and on a phone.

## Changes
