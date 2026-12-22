# 002: Publish on GitHub Pages

**Area:** `src/app.js`, `src/build.js`, CI. **Depends on:** 001.

## Goal

A user opens the built page on a web address and presses the share button. The button says "Copy code" and copies `#id=phase&…`, which is not a link that another person can open.

The user wants the page on `https://dissipative.github.io/fons/`, with a new version after each push to `main` that passes the checks.

## Scope

- Change: the build creates `dist/index.html`.
- Change: the share button copies a full link on each web address.
- Change: CI publishes the page.
- Do not change: the local server, the page as a local file, the images.

## Plan

### Current mechanism

`npm run build` runs `src/build.js`, which writes `dist/fons.html`. GitHub Pages opens `index.html` for a folder address.

The build sets the constant `server` in `src/app.js`. The constant selects where the PNG is rendered, and also what the share button copies. The built page has `server = false`, so it copies only the code after `#`, also on a web address.

`.github/workflows/quality.yml` runs `make check` on each push and pull request.

### Defaults and risks

- Default chosen: one file, `dist/index.html`, for GitHub Pages and for local use.
- Default chosen: the address of the page selects the share mode. `http:` and `https:` copy a link, `file:` copies the code.
- Default chosen: the publish job is in `quality.yml`, because it must wait for the checks.
- Default chosen: `dist/` stays out of Git. CI builds the page.
- Risk: the publish job fails until the owner selects GitHub Actions as the source in the Pages settings.

### Steps

1. `src/build.js`, `README.md`: the new file name.
2. `src/app.js`: the share mode.
3. `.github/workflows/quality.yml`: the publish job.
4. `src/build.test.js`: a test of the build command.

## Validation

`make check`, `actionlint`, and a manual check of the page from a static server at the path `/fons/`.

## Done when

1. `make check` passes.
2. A test proves that `node src/build.js` creates `dist/index.html` without installed packages, and that the file has no external address.
3. From a static server at `/fons/`, the share button copies an address that opens the same model, palette, seed and size.
4. In the page as a local file, the button still says "Copy code".
5. `actionlint` reports no problem in `quality.yml`.
6. The publish job runs only for a push to `main`, and only after the checks pass.

## Needs a person

- Create the public repository `fons` and push `main`.
- Settings → Pages → Source: GitHub Actions.
- Open the published page.

## Changes
