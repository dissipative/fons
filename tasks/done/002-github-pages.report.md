# 002: Publish on GitHub Pages — report

**Task:** [002-github-pages.md](002-github-pages.md). **Date:** 2026-12-22. **Commit:** not committed.

**Outcome:** `done`

## Summary

`npm run build` creates `dist/index.html`. On a web address, the share button copies a full link. In a local file, it copies the code after `#`, as before. After a push to `main` that passes the checks, a new CI job builds the page and publishes it on GitHub Pages.

## Plan changes

- The share button builds the link from the current settings, not from the address bar. See finding 3 of the review.
- The order of the first publication changed: push first, then set the Pages source, then run the failed job again. See finding 2.

## Changed files

- `src/build.js` — the new file name.
- `src/app.js` — `onWeb` selects the share mode from the protocol of the page. The link comes from the current settings.
- `src/build.test.js` — a test of the build command.
- `.github/workflows/quality.yml` — the job `publish`.
- `README.md` — the file name and a section about GitHub Pages.

## Checks

Local, on macOS with Node.js 24.24.0:

- Format and lint: passed.
- Tests: 27 passed, 0 failed.
- Build: `npm run build` passed in a clean copy without `node_modules`. The file is identical to the build in the project.
- Criterion 1, `make check`: passed.
- Criterion 2, the build command without installed packages, and no external address: passed in `src/build.test.js`. The test builds in a copy without `node_modules`.
- Criterion 3, the link from a static server at `/fons/`: passed. The copied link opened Clifford, Color, seed 777, 3440 × 1440 in a new tab.
- Criterion 4, the local file: passed in the browser of the Claude app. This browser shows a local file under its own protocol, not `file:`. Both are not `http`, so the code takes the same branch. The reviewer confirmed the criterion with a real `file://` address.
- Criterion 5, `actionlint`: passed, no problems.
- Criterion 6, the conditions of the job: read in `quality.yml`: `needs: checks`, and `if` for a push to `refs/heads/main`. Not run on GitHub.

Live (deploy, production, real device):

- Commit `d940e5f`, first run on GitHub: the job `checks` passed with 27 tests. The job `publish` failed with 404, because Pages was off.
- Pages on, second attempt: `publish` failed again. The rerun added a second artifact with the name `github-pages` to the same run, and `deploy-pages` accepts only one. Fix: the name of the artifact now contains the number of the attempt. `actionlint` passed.
- Commit `24f0e7b`: `checks` and `publish` passed. <https://dissipative.github.io/fons/> returns 200, and the page is identical to the local build.
- The published page in Chrome 159 on macOS: 13 thumbnails, a correct link, no console errors. Export of 5120 × 2880 in a separate headless Chrome: Bathymetry 0.63–0.67 s, Clifford 1.25 s, Julia 0.60 s.
- In the Chrome of the owner, controlled by an extension, exports of Bathymetry and Clifford took 2 to 15 seconds. Plain JavaScript in that tab was also slower, by a factor of 6 to 7. A process with the macOS background priority shows the same factor. The probable cause is that priority. It was not observed directly.

Skipped: none.

Needs a person:

- Create the public repository `fons` and push `main`: done.
- After the push, Settings → Pages → Source: GitHub Actions: done.
- Open the published page: done in Chrome. Safari and a phone: open.

## Review

One round, by a reviewer with a fresh context. The reviewer reported three findings. All are fixed.

1. Must fix: the test for criterion 2 ran the build next to the installed packages, so it did not prove a build without them. Fix: the test builds in a temporary copy without `node_modules`. With `import "prettier"` added to `src/build.js`, the test now fails.
2. Must fix: `README.md` told the owner to set the Pages source before the first push. According to the reviewer, GitHub does not offer the setting for an empty repository. This was not checked live. Fix: the new order is correct in both cases.
3. Suspicion: a browser can refuse `history.replaceState`, and the address bar then holds an old link. Fix: the link comes from the current settings. With a `replaceState` that always fails, the button copied the correct link.

The reviewer confirmed criteria 1, 3 and 4, and criterion 6 by reading. After the fixes, `make check` passed with 27 tests. `quality.yml` did not change after the `actionlint` check.

## Known limitations

- The publish job fails until the Pages source is GitHub Actions.
- A published page has no `/render` address. The export with `curl` works only with the local server.

## Follow-ups

None.
