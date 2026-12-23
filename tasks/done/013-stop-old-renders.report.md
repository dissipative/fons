# 013: Stop the render of old settings — report

**Task:** [013-stop-old-renders.md](013-stop-old-renders.md). **Date:** 2026-12-23. **Commit:** not committed.

**Outcome:** `done`

## Summary

The preview now runs one render at a time. A change of the settings aborts the old render: it starts no new worker, does not draw on the page, and shows no error. The next render waits until the running workers of the old one end. If the settings change many times during this wait, only the newest settings start a render.

## Plan changes

- The first version terminated the workers of the old render immediately. The review proved that this does not work in Chrome: a busy worker continues for up to 2 seconds after `terminate()`, so old and new renders ran at the same time. Now the page waits for the real end of the old render. If a worker does not end in 2 seconds after an abort, the page terminates it.
- `src/ui/rendering/render-image.test.ts` compares images with `Buffer.equals` in place of `assert.deepEqual` in two old tests. A failed `deepEqual` on an image can use all the memory. Tasks 007 and 008 missed these two.

## Changed files

- `src/ui/rendering/render-image.ts` — an optional signal, from `renderPixels` to each worker.
- `src/ui/components/Preview.tsx` — an `AbortController` replaces `isOutdated`, and a render waits for the end of the last one.
- `src/ui/rendering/render-image.test.ts`, `src/ui/App.test.tsx` — tests.

## Checks

Local, on macOS with Node.js 24.24.0, together with the uncommitted change of task 012:

- Format and lint: passed.
- Tests: 293 passed, 0 failed. With only task 012: 286. Line coverage is 97.4 percent. The memory peak was 3.7 GB.
- Build: `dist/index.html`, 91.7 kB.
- Criteria:
  1. Passed.
  2. Passed. `src/ui/rendering/render-image.test.ts`: "after an abort, the running workers end, and no new one starts", "a worker that does not end after an abort stops after 2 seconds" and "an abort before the start uses no worker".
  3. Passed. `src/ui/App.test.tsx`: "only the newest render starts, after the end of the old one" and "a new render starts also after the old one failed".
  4. Passed. See the table. The workers now end by themselves, so their number is also the number of real computations.
- More: six planted defects, one at a time, each made a test fail or not end.
- More: the full screen view in Chrome works as before.

Ten clicks on "Random" with a pause of 150 ms, in a hidden Chrome 159 with 8 cores. One run for each value. "Before" is the published page of commit `cd6def6`.

| Model | Processor time, before | After | Workers at the same time, before | After | Last image, before | After |
| --- | --- | --- | --- | --- | --- | --- |
| Gray–Scott | 33.7 s | 13.1 s | 28 | 6 | 4.8 s | 2.9 s |
| Clifford | 3.3 s | 2.3 s | 3 | 3 | 1.6 s | 1.6 s |
| Julia | 3.2 s | 3.2 s | 6 | 6 | 1.6 s | 1.6 s |

One click needs 6 workers for Gray–Scott and Julia, and 3 for Clifford. The ten clicks take 1.5 s of the time of the last image.

Live (deploy, production, real device):

- None.

Skipped: none.

Needs a person:

- None.

## Review

One round, by an agent with a fresh context, for the first version. Findings:

1. Must fix: in Chrome, the old workers continued to compute after `terminate()`. The reviewer counted 14 real computations at the same time, and the number in this report was 6, because the script counted calls of `terminate()`. Fixed with a new design, see "Plan changes". The new table has the processor time from the operating system.
2. Must fix: this report and a comment in the code said that the old render stops immediately. Fixed.
3. Minor: no test covered the stop of the worker that draws. Fixed.
4. Nit: no test proved that the page ignores the image of an old render. Fixed.

The reviewer did not see the second version. Its result agrees with the prototype of the reviewer: 11.5 s of processor time and 2.9 s to the last image.

## Known limitations

- During many clicks on Gray–Scott, the page skips images: ten clicks render the first, some in the middle, and the last one.
- For a short render, for example Julia, each click still starts a render, because the old one ends before the next click.
- The export of a PNG and the preview can run at the same time.

## Follow-ups

None.
