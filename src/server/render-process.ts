// The server starts this file as a separate process. It writes one PNG to stdout.
import { readFileSync } from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { draw, loadKernel, type RenderOptions } from "../engine/index.ts";

const options: RenderOptions = JSON.parse(process.argv[2]);
const kernelFile = new URL("../engine/kernel.wasm", import.meta.url);
const canvas = createCanvas(options.width, options.height);
draw(canvas, options, { kernel: loadKernel(readFileSync(kernelFile)) });
process.stdout.write(canvas.toBuffer("image/png"));
