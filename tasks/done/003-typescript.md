# 003: TypeScript source and Preact components

**Area:** all of `src/`, the build, CI, Docker. **Depends on:** 001, 002.

## Goal

A developer opens `src/app.js` to change the palette buttons. The markup of a button is the string `"<i></i>" + colors[i]`, the swatch comes from a second array with the same order, and the pressed state is set in a different function. The type check does not help, because `$("colors")` has the type `any`.

The owner wants the repository in TypeScript, and code that a person understands without more comments. The owner selected Preact components with a Vite build.

## Scope

- Change: all source, test and build files in `src/` are TypeScript.
- Change: the interface consists of Preact components.
- Change: the engine has one file for each model, and names that tell the meaning of a value.
- Change: Vite builds the page. The build now needs `npm ci`. This replaces criterion 2 of task 002, "without installed packages".
- Change: `npm start` builds the page first. The minimum version is Node.js 22.18, which runs `.ts` files without a flag.
- Change: `preact` and `vite` are development dependencies, because the page contains the bundled code.
- Do not change: the pixels of the images, the links, the `/render` parameters, the file names of the PNG, the look of the page, the page as one file with no external address.
- Do not change: the code of `assembly/kernel.ts`. Only the paths in its comments change.

## Plan

### Current mechanism

`src/build.js` makes the page from text. It deletes each `import` line and each word `export`, and puts `engine.js`, `browser-worker.js` and `app.js` into `page.html`. There is no compiler, so the source must be JavaScript, and all files share one scope.

`src/app.js` finds an element by its `id` in about 60 places. `update()` copies the state to about ten elements after each change. `src/engine.js` holds 13 models, the colors, the job system and the WebAssembly loader in 884 lines. The types are in JSDoc comments.

`src/server.js` calls `html(true)` at the start, so the server makes the page from the same text. The parse of `id`, `palette`, `seed`, `w`, `h` and the name of the PNG exist two times: in `app.js` and in `server.js`.

### Defaults and risks

- Default chosen: a small Vite plugin in `vite.config.ts` puts the script and the styles into the HTML file. This needs no additional package.
- Default chosen: one build for both modes. The page has `<meta name="renderer" content="browser">`, and the server changes the value to `server`.
- Default chosen: the server gets the page as a parameter, so a test can start it without `dist/`.
- Default chosen: `happy-dom` as a development dependency. The interface had no tests, and the components need a DOM to run in Vitest.
- Default chosen: the publish job runs `npm ci --ignore-scripts` before the build. No install script runs in the job that can publish.
- Default chosen: `eslint.config.mjs` stays JavaScript. ESLint needs one more package to load a TypeScript configuration.
- Default chosen: letters from the formulas (`x`, `y`, `t`) stay. Names of sizes, colors and random values become words.
- Risk: a changed order of floating-point operations changes pixels. Pixel hashes of the old and the new engine find this.
- Risk: the minifier changes the engine in the browser. A comparison of the old and the new page in one browser finds this.

### Steps

1. `src/engine/`: options, colors, frame, scene, levels, kernel, jobs, and `models/` with one file for each model.
2. `src/server/`: the HTTP server, the page and the render process.
3. `index.html`, `vite.config.ts`, `src/ui/`: the components, the render client and the Web Worker.
4. Tests next to the code that they test.
5. `package.json`, `tsconfig.json`, `asconfig.json`, `eslint.config.mjs`, `Dockerfile`, `.dockerignore`, `quality.yml`, `README.md`.

## Validation

`make check`, the comparison of pixel hashes, a Docker build, and a check of the page in a browser as a local file and from the server.

## Done when

1. `make check` passes.
2. `git ls-files` shows no `.js` file, and no code in `src/` has the type `any`.
3. For all 13 models, four palettes, three seeds and two sizes, with and without the kernel, and for 13 exports at 5120 × 2880, the pixel hashes are the same as before the change.
4. In one browser, the old and the new page give the same PNG pixels for all 13 models.
5. A test proves that the build gives one HTML file with no external address and no other files.
6. Tests prove that the interface reads a link, updates the link after a change, rejects a bad size, and copies the link.
7. `docker build` passes, and the container serves the page and a PNG.
8. A test proves that `kernel.wasm` is the compiled form of `assembly/kernel.ts`, and the bytes of the file are the same as before the change.

## Needs a person

- A look at the published page after the push.
- An export in Safari and on a phone.

## Changes
