// @vitest-environment happy-dom
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { afterEach, beforeEach, test, vi } from "vitest";
import {
  defaultOptions,
  draw,
  type RenderOptions,
} from "../../engine/index.ts";
import { renderPixels, renderPng } from "./render-image.ts";
import type { RenderRequest } from "./render-worker.ts";
import { renderThumbnail } from "./thumbnail.ts";

const OPTIONS: RenderOptions = {
  ...defaultOptions,
  id: "trefoil",
  width: 320,
  height: 180,
};
/** From this size, Julia runs in more than one worker. */
const PARALLEL = { ...OPTIONS, id: "julia", width: 1000, height: 600 } as const;

type Reply = (worker: FakeWorker, request: RenderRequest) => void;

const state = vi.hoisted(() => ({
  workers: [] as { isStopped: boolean }[],
  reply: undefined as unknown,
}));

class FakeWorker {
  isStopped = false;
  onmessage?: (event: { data: unknown }) => void;
  onerror?: (error: unknown) => void;

  constructor() {
    state.workers.push(this);
  }

  postMessage(request: RenderRequest) {
    (state.reply as Reply)(this, request);
  }

  terminate() {
    this.isStopped = true;
  }
}

vi.mock("./render-worker.ts?worker&inline", () => ({
  default: function RenderWorker() {
    return new FakeWorker();
  },
}));

function setReply(reply: Reply) {
  state.reply = reply;
}

function countAlive() {
  return state.workers.filter((worker) => !worker.isStopped).length;
}

function drawExpected(options: RenderOptions) {
  const canvas = createCanvas(options.width, options.height);
  draw(canvas, options);
  return canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height)
    .data;
}

/** The test DOM has no canvas. The page draws on this one if a worker fails. */
function usePageCanvas() {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(document, "createElement").mockImplementation(
    () => createCanvas(1, 1) as unknown as HTMLElement,
  );
}

beforeEach(() => {
  state.workers.length = 0;
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal("OffscreenCanvas", class {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("a worker stops after its answer", async () => {
  setReply((worker, request) =>
    worker.onmessage?.({
      data: request.task === "draw" ? request.output : new Uint16Array(1),
    }),
  );
  assert.equal(await renderPixels(OPTIONS), "pixels");
  assert.equal(await renderPng(OPTIONS), "png");
  assert.equal(state.workers.length, 2);
  assert.equal(await renderPixels(PARALLEL), "pixels");
  assert.ok(state.workers.length > 3);
  assert.equal(countAlive(), 0);
});

test("a worker stops after an error, and the page draws the image", async () => {
  usePageCanvas();
  setReply((worker) => worker.onerror?.(new Error("no memory")));
  const pixels = await renderPixels(OPTIONS);
  assert.deepEqual([pixels.width, pixels.height], [320, 180]);
  assert.deepEqual(pixels.data, drawExpected(OPTIONS));
  assert.equal(state.workers.length, 1);
  assert.equal(countAlive(), 0);
});

test("a silent worker stops after 90 seconds, and the page draws", async () => {
  usePageCanvas();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  setReply(() => {});
  const result = renderPixels(OPTIONS);
  await vi.advanceTimersByTimeAsync(89_999);
  assert.equal(countAlive(), 1);
  await vi.advanceTimersByTimeAsync(1);
  assert.equal(countAlive(), 0);
  assert.equal((await result).width, 320);
});

test("the worker sends pixels in plain memory", async () => {
  const kernel = readFileSync("src/engine/kernel.wasm");
  const answer = vi.fn();
  vi.stubGlobal("fetch", async () => new Response(kernel));
  vi.stubGlobal("postMessage", answer);
  vi.stubGlobal("reportError", assert.fail);
  vi.stubGlobal(
    "OffscreenCanvas",
    function OffscreenCanvas(width: number, height: number) {
      return createCanvas(width, height);
    },
  );
  await import("./render-worker.ts");
  const request = { task: "draw", options: OPTIONS, parts: [] };
  const data = { ...request, output: "pixels" };
  window.onmessage?.(new MessageEvent("message", { data }));
  await vi.waitFor(() => assert.equal(answer.mock.calls.length, 1));
  const [pixels, { transfer }] = answer.mock.calls[0];
  assert.deepEqual(pixels.data, drawExpected(OPTIONS));
  assert.deepEqual(transfer, [pixels.data.buffer]);
  assert.ok(transfer[0] instanceof ArrayBuffer);
});

test("a thumbnail shows the image", async () => {
  usePageCanvas();
  setReply((worker) => worker.onerror?.(new Error("no memory")));
  const url = await renderThumbnail("trefoil");
  assert.match(url, /^data:image\/jpeg;/);
  const image = await loadImage(url);
  assert.deepEqual([image.width, image.height], [320, 180]);
  const context = createCanvas(320, 180).getContext("2d");
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, 320, 180);
  assert.ok(new Set(data).size > 50, "The thumbnail is blank");
});
