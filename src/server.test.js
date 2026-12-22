import assert from "node:assert/strict";
import { Duplex } from "node:stream";
import { loadImage } from "@napi-rs/canvas";
import { test } from "vitest";
import { server } from "./server.js";

/**
 * Sends a request without an open port.
 * @param {string} url
 * @returns {Promise<Buffer>}
 */
function request(url) {
  return new Promise((resolve, reject) => {
    /** @type {Buffer[]} */
    const chunks = [];
    const socket = new Duplex({
      read() {},
      write(chunk, _encoding, done) {
        chunks.push(chunk);
        done();
      },
    });
    socket.on("error", reject);
    socket.on("finish", () => resolve(Buffer.concat(chunks)));
    server.emit("connection", socket);
    socket.push(
      `GET ${url} HTTP/1.0\r\nHost: localhost\r\nConnection: close\r\n\r\n`,
    );
  });
}

test("serves the page in server mode", async () => {
  assert.match((await request("/")).toString(), /const server = true/);
});

test("rejects bad parameters and unknown paths", async () => {
  assert.match((await request("/render?seed=-5")).toString(), /^HTTP\/1.1 400/);
  assert.match((await request("/missing")).toString(), /^HTTP\/1.1 404/);
});

test("exports a 5K PNG", async () => {
  const response = await request(
    "/render?id=phase&palette=dark&seed=42&w=5120&h=2880",
  );
  assert.match(response.subarray(0, 48).toString(), /200 OK/);
  const png = response.subarray(response.indexOf("\r\n\r\n") + 4);
  const image = await loadImage(png);
  assert.deepEqual([image.width, image.height], [5120, 2880]);
});
