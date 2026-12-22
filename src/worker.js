import { readFileSync } from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { draw, loadKernel } from "./engine.js";

const o = JSON.parse(process.argv[2]);
const kernel = loadKernel(
  readFileSync(new URL("./kernel.wasm", import.meta.url)),
);
const cv = createCanvas(o.w, o.h);
draw(cv, o, { kernel });
process.stdout.write(cv.toBuffer("image/png"));
