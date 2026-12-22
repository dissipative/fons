import { compute, draw, loadKernel } from "./engine.js";

/**
 * One Web Worker runs one message: a job, or the final image.
 * @typedef {object} Message
 * @property {import("./engine.js").Options} o
 * @property {Uint8Array<ArrayBuffer>} kernelBytes
 * @property {import("./engine.js").Job} [job]
 * @property {Uint16Array[]} [parts] Results of all jobs.
 * @property {boolean} [png] Return a PNG Blob, not an ImageBitmap.
 */

/** @param {Message} message */
async function run({ o, kernelBytes, job, parts, png }) {
  const kernel = loadKernel(kernelBytes);
  if (job) {
    const part = compute(o, job, kernel);
    postMessage(part, { transfer: [part.buffer] });
    return;
  }
  const canvas = new OffscreenCanvas(o.w, o.h);
  draw(canvas, o, { kernel, parts });
  if (png) {
    postMessage(await canvas.convertToBlob());
    return;
  }
  const image = canvas.transferToImageBitmap();
  postMessage(image, { transfer: [image] });
}

// An error in a promise does not reach `worker.onerror` on the page.
// `reportError` sends it there, and the page then draws the image itself.
onmessage = (/** @type {MessageEvent<Message>} */ { data }) => {
  run(data).catch(reportError);
};
