import assert from "node:assert/strict";
import { Duplex } from "node:stream";
import { loadImage } from "@napi-rs/canvas";
import { test, vi } from "vitest";
import { readPage, selectServerRenderer } from "./page.ts";
import { renderPng } from "./render-png.ts";
import { createFonsServer } from "./server.ts";

vi.mock("./render-png.ts", { spy: true });

const server = createFonsServer("<p>The page</p>");

/** Opens a connection without an open port, and sends one request. */
function connect(url: string, method = "GET") {
  const chunks: Buffer[] = [];
  const socket = new Duplex({
    read() {},
    write(chunk: Buffer, _encoding, done) {
      chunks.push(chunk);
      done();
    },
  });
  const response = new Promise<Buffer>((resolve, reject) => {
    socket.on("error", reject);
    socket.on("finish", () => resolve(Buffer.concat(chunks)));
  });
  server.emit("connection", socket);
  socket.push(
    `${method} ${url} HTTP/1.0\r\nHost: localhost\r\nConnection: close\r\n\r\n`,
  );
  return { socket, response };
}

const request = (url: string, method?: string) => connect(url, method).response;

const SMALL_IMAGE = "/render?id=phase&palette=dark&seed=42&w=320&h=320";

const statusOf = (response: Buffer) =>
  Number(response.toString("latin1").split(" ")[1]);

test("serves the page", async () => {
  const response = await request("/");
  assert.equal(statusOf(response), 200);
  assert.match(response.toString(), /<p>The page<\/p>$/);
});

test("rejects bad parameters, unknown paths and other methods", async () => {
  assert.equal(statusOf(await request("/render?seed=-5")), 400);
  assert.equal(statusOf(await request(`${SMALL_IMAGE}&hue=360`)), 400);
  assert.equal(statusOf(await request(`${SMALL_IMAGE}&zoom=20`)), 400);
  assert.equal(statusOf(await request(`${SMALL_IMAGE}&glow=201`)), 400);
  assert.equal(statusOf(await request(`${SMALL_IMAGE}&rotation=181`)), 400);
  assert.equal(statusOf(await request(`${SMALL_IMAGE}&lines=41`)), 400);
  assert.equal(statusOf(await request("//")), 400);
  assert.equal(statusOf(await request("/missing")), 404);
  assert.equal(statusOf(await request("/", "POST")), 405);
});

test("exports a 5K PNG, and rejects a second render at the same time", async () => {
  const query = "id=phase&palette=dark&seed=42&w=5120&h=2880";
  const [response, second] = await Promise.all([
    request(`/render?${query}`),
    request(`/render?${query}`),
  ]);
  assert.equal(statusOf(second), 429);
  assert.equal(statusOf(response), 200);
  assert.match(
    response.toString("latin1"),
    /filename="Fons-phase-dark-42-5120x2880\.png"/,
  );
  const png = response.subarray(response.indexOf("\r\n\r\n") + 4);
  const image = await loadImage(png);
  assert.deepEqual([image.width, image.height], [5120, 2880]);
});

test("the settings of the pattern and the color change the PNG and its name", async () => {
  const normal = await request(SMALL_IMAGE);
  const adjusted = await request(
    `${SMALL_IMAGE}&lines=40&hue=0&glow=0&zoom=150`,
  );
  assert.equal(statusOf(adjusted), 200);
  assert.match(
    adjusted.toString("latin1"),
    /filename="Fons-phase-dark-lines40-hue0-glow0-zoom150-42-320x320\.png"/,
  );
  const pngOf = (response: Buffer) =>
    response.subarray(response.indexOf("\r\n\r\n") + 4);
  assert.ok(!pngOf(adjusted).equals(pngOf(normal)));
});

test("the rotation changes the PNG and its name", async () => {
  const [normal, turned] = [
    await request(SMALL_IMAGE),
    await request(`${SMALL_IMAGE}&rotation=-30`),
  ];
  assert.equal(statusOf(turned), 200);
  assert.match(
    turned.toString("latin1"),
    /filename="Fons-phase-dark-rotation-30-42-320x320\.png"/,
  );
  const pngOf = (response: Buffer) =>
    response.subarray(response.indexOf("\r\n\r\n") + 4);
  assert.ok(!pngOf(turned).equals(pngOf(normal)));
});

test("a failed render gives status 500, and the next render works", async () => {
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  vi.mocked(renderPng).mockRejectedValueOnce(new Error("no memory"));
  assert.equal(statusOf(await request(SMALL_IMAGE)), 500);
  assert.equal(statusOf(await request(SMALL_IMAGE)), 200);
});

test("a disconnect stops the render, and the next render works", async () => {
  vi.mocked(renderPng).mockClear();
  const { socket } = connect(
    SMALL_IMAGE.replace("w=320&h=320", "w=7680&h=4320"),
  );
  const [, signal] = await vi.waitUntil(
    () => vi.mocked(renderPng).mock.calls[0],
  );
  assert.equal(signal.aborted, false);
  socket.destroy();
  await vi.waitUntil(() => signal.aborted);
  await assert.rejects(vi.mocked(renderPng).mock.results[0].value, /abort/);
  assert.equal(statusOf(await request(SMALL_IMAGE)), 200);
});

test("a page that is not built or not known gives a clear error", () => {
  const missing = new URL("./missing.html", import.meta.url);
  assert.throws(() => readPage(missing), /Run npm run build first/);
  assert.throws(() => selectServerRenderer("<p></p>"), /does not contain/);
});
