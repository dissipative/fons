/**
 * @typedef {object} Options
 * @property {string} id Key of `models`.
 * @property {string} palette One of `palettes`.
 * @property {number} seed
 * @property {number} w
 * @property {number} h
 */
/** @typedef {{ width: number, height: number, getContext(type: "2d"): any }} CanvasLike */
/** @typedef {ReturnType<typeof createScene>} Scene */
/** @typedef {(f: number) => number[]} Curve */
/** @typedef {(x: number, y: number) => number} Field */
/** @typedef {ReturnType<typeof createFrame>} Frame */
/** @typedef {{ from: number, to: number }} Job */
/**
 * @typedef {object} Kernel Exports of kernel.wasm. Results start at address 0.
 * @property {WebAssembly.Memory} memory
 * @property {(w: number, h: number, from: number, to: number, scale: number, a: number, b: number) => void} bathymetry
 * @property {(w: number, h: number, scale: number, u: number, v: number, pair: number) => void} clifford
 */
/**
 * @typedef {object} ParallelModel A model with a slow part that can run in jobs.
 * @property {(h: number) => number} total Number of units that jobs share.
 * @property {(frame: Frame, job: Job, kernel?: Kernel) => Uint16Array} compute
 * @property {(parts: Uint16Array[]) => Uint16Array} merge Gives the level, 0 to 1023, of each pixel.
 */

const { sin, cos, PI, exp, sqrt, abs, log, hypot } = Math;
const TAU = PI * 2;

/** @type {Record<string, [name: string, description: string, hue: number]>} */
export const models = {
  phase: ["Phase", "Wave interference", 165],
  hopf: ["Hopf", "Hopf fibration", 258],
  accretion: ["Accretion", "Spiral disk", 26],
  vogel: ["Vogel", "Golden angle", 8],
  bipolar: ["Bipolar", "Bipolar grid", 188],
  clifford: ["Clifford", "Clifford attractor", 207],
  bathymetry: ["Bathymetry", "Relief contours", 231],
  trefoil: ["Trefoil", "Trefoil knot", 18],
  julia: ["Julia", "Julia set", 350],
  canopy: ["Canopy", "Branching", 143],
  interference: ["Interference", "Lattice interference", 179],
  resonance: ["Resonance", "Circular membrane modes", 159],
  gray: ["Gray–Scott", "Reaction–diffusion", 219],
};
export const palettes = ["dark", "light", "color", "mono"];

/** @param {any} o */
export function valid(o) {
  return (
    o &&
    Object.hasOwn(models, o.id) &&
    typeof o.id === "string" &&
    palettes.includes(o.palette) &&
    [o.w, o.h, o.seed].every(Number.isInteger) &&
    o.seed >= 0 &&
    o.seed <= 999999 &&
    Math.min(o.w, o.h) >= 320 &&
    Math.max(o.w, o.h) <= 7680 &&
    o.w * o.h <= 33177600 &&
    Math.max(o.w / o.h, o.h / o.w) <= 4
  );
}

/** @type {Record<string, (scene: Scene) => void>} */
const renderers = {
  phase: drawPhase,
  hopf: drawHopf,
  accretion: drawAccretion,
  vogel: drawVogel,
  bipolar: drawBipolar,
  trefoil: drawTrefoil,
  canopy: drawCanopy,
  interference: drawInterference,
  resonance: drawResonance,
  gray: (scene) =>
    paintLevels(scene, sampleField(scene, grayField(scene), 0, scene.h)),
};

const ORBIT_PAIRS = 3;

/** @type {Record<string, ParallelModel>} */
const parallelModels = {
  bathymetry: { total: (h) => h, compute: bathymetryLevels, merge: joinRows },
  julia: {
    total: (h) => h,
    compute: (frame, { from, to }) =>
      sampleField(frame, juliaField(frame), from, to),
    merge: joinRows,
  },
  // The number of orbits is fixed, so the image does not depend on the threads.
  clifford: {
    total: () => ORBIT_PAIRS,
    compute: cliffordCounts,
    merge: levelsFromCounts,
  },
};

/**
 * Prepares kernel.wasm. Without WebAssembly SIMD the result is undefined, and
 * the engine then uses JavaScript.
 * @param {Uint8Array<ArrayBuffer>} bytes
 * @returns {Kernel | undefined}
 */
export function loadKernel(bytes) {
  if (typeof WebAssembly === "undefined" || !WebAssembly.validate(bytes)) {
    return undefined;
  }
  const { exports } = new WebAssembly.Instance(new WebAssembly.Module(bytes));
  return /** @type {any} */ (exports);
}

/**
 * Splits the slow part of a render into jobs for `compute`. The list is empty
 * for a model that cannot run in parallel.
 * @param {Pick<Options, "id" | "w" | "h">} options
 * @param {number} threads
 * @returns {Job[]}
 */
export function split({ id, w, h }, threads) {
  if (!Object.hasOwn(parallelModels, id)) return [];
  const total = parallelModels[id].total(Math.min(w, h));
  const length = Math.min(threads, total);
  return Array.from({ length }, (_, i) => ({
    from: Math.floor((i * total) / length),
    to: Math.floor(((i + 1) * total) / length),
  }));
}

/**
 * Runs one job from `split`. `draw` accepts the results of all jobs.
 * @param {Options} options
 * @param {Job} job
 * @param {Kernel} [kernel]
 */
export function compute(options, job, kernel) {
  return parallelModels[options.id].compute(createFrame(options), job, kernel);
}

/**
 * @param {CanvasLike} canvas Its size sets the size of the image.
 * @param {Pick<Options, "id" | "palette" | "seed">} options
 * @param {{ kernel?: Kernel, parts?: Uint16Array[] }} [work] `parts` holds the
 *   results of all jobs. Without it, `draw` runs the jobs itself.
 */
export function draw(canvas, options, { kernel, parts = [] } = {}) {
  const o = { ...options, w: canvas.width, h: canvas.height };
  const scene = createScene(canvas, o);
  paintBackground(scene, o.palette === "light");
  const model = parallelModels[o.id];
  if (!model) return renderers[o.id](scene);
  const results = parts.length
    ? parts
    : split(o, 1).map((job) => compute(o, job, kernel));
  paintLevels(scene, model.merge(results));
}

/** @param {number} seed */
function createRandom(seed) {
  let s = seed;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * @param {string} palette
 * @param {number} hue
 */
function createColors(palette, hue) {
  const light = palette === "light";
  const mono = palette === "mono";
  const multi = palette === "color";
  /**
   * @param {number} f Position along the hue range, 0 to 1.
   * @param {number} l Contrast with the background, 0 to 1.
   */
  function rgb(f, l) {
    const angle = hue + (multi ? 260 : 36) * (f - 0.5);
    const v = light ? 0.96 - 0.79 * l : 0.026 + 0.94 * l;
    const amp = mono ? 0 : Math.min(v, 1 - v) * (multi ? 0.9 : 0.65);
    return [0, 8, 4].map((n) => {
      const k = (n + angle / 30 + 24) % 12;
      return Math.round(
        255 * (v - amp * Math.max(-1, Math.min(k - 3, 9 - k, 1))),
      );
    });
  }
  const ink = (/** @type {number} */ f, l = 0.7, alpha = 1) =>
    "rgba(" + rgb(f, l).join(",") + "," + alpha + ")";
  return { rgb, ink };
}

/**
 * Size, scale and random values of one render. Models draw in a 1600 x 900
 * space that is centered on the canvas; portrait output turns that space by 90
 * degrees.
 * @param {Pick<Options, "seed" | "w" | "h">} options
 */
function createFrame({ seed, w: W, h: H }) {
  const rand = createRandom(seed);
  // The order of rand() calls is part of the output: a change alters each seed.
  const a = rand() * TAU;
  const b = rand() * TAU;
  const d = rand() - 0.5;
  const portrait = H > W;
  const w = portrait ? H : W;
  const h = portrait ? W : H;
  const scale = Math.min(w / 1470, h / 900);
  const span = w / scale;
  return { W, H, w, h, portrait, scale, span, seed, rand, a, b, d };
}

/**
 * @param {CanvasLike} canvas
 * @param {Options} options
 */
function createScene(canvas, options) {
  const frame = createFrame(options);
  const { id, palette } = options;
  /** @type {CanvasRenderingContext2D} */
  const c = canvas.getContext("2d");
  const { rgb, ink } = createColors(palette, models[id][2] + frame.d * 42);
  /**
   * @param {number} n Number of segments.
   * @param {Curve} fn
   * @param {string} col
   * @param {number} size
   * @param {string} [fill]
   */
  function path(n, fn, col, size, fill) {
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const [x, y] = fn(i / n);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.lineWidth = size;
    c.strokeStyle = col;
    c.stroke();
  }
  return { ...frame, c, rgb, ink, path };
}

/**
 * @param {Scene} scene
 * @param {boolean} light
 */
function paintBackground({ c, W, H, h, portrait, scale, span, ink }, light) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = ink(0.5, 0.014);
  c.fillRect(0, 0, W, H);
  c.translate(W / 2, H / 2);
  if (portrait) c.rotate(PI / 2);
  c.scale(scale, scale);
  c.translate(-800, -450);
  const halo = c.createRadialGradient(705, 440, 10, 705, 440, 850);
  halo.addColorStop(0, ink(0.28, 0.115));
  halo.addColorStop(1, ink(0.68, 0.006));
  c.fillStyle = halo;
  c.fillRect(799 - span / 2, 449 - h / scale / 2, span + 2, h / scale + 2);
  c.globalCompositeOperation = light ? "multiply" : "screen";
}

/** @param {Scene} scene */
function drawPhase({ span, a, b, d, ink, path }) {
  for (let i = 0; i <= 250; i++) {
    const t = i / 250;
    const u = t - 0.5;
    path(
      900,
      (f) => {
        const x = 800 + span * (f - 0.5) * 1.01;
        const z = x / 1600;
        const phase = z * (7.9 + d) - 1.6 + t * 3.5 + 0.55 * sin(a);
        const y =
          468 -
          110 * sin(z * 5.2 - 0.4 + 0.5 * cos(b)) -
          u * 190 * cos(z * 5.4) -
          exp(-(((z - 0.42) / 0.31) ** 2)) *
            (209 * sin(phase) + 91 * cos(phase * 1.6 + u * 2.7)) +
          42 * sin(z * 11 + t * 4 + b);
        return [x, y];
      },
      ink(t, i % 18 ? 0.55 : 0.8, i % 18 ? 0.4 : 0.84),
      i % 18 ? 0.53 : 1.08,
    );
  }
}

/** @param {Scene} scene */
function drawHopf({ c, a, b, ink, path }) {
  c.translate(740, 450);
  c.rotate(0.5 * sin(b));
  for (let i = 0; i < 220; i++) {
    const t = (i * TAU) / 220;
    const beta = 0.64 + 0.16 * cos(3 * t + a);
    path(
      380,
      (f) => {
        const q = f * TAU;
        const k = 184 / (1 - sin(beta) * sin(q + t));
        const x = cos(beta) * cos(q);
        const y = cos(beta) * sin(q);
        const z = sin(beta) * cos(q + t);
        return [k * (0.8 * x + 0.6 * z), k * (0.48 * x + 0.6 * y - 0.64 * z)];
      },
      ink(0.5 + 0.5 * sin(t), 0.64, i % 9 ? 0.41 : 0.9),
      i % 9 ? 0.55 : 1,
    );
  }
}

/** @param {Scene} scene */
function drawAccretion({ c, rand, a, d, ink, path }) {
  c.translate(755, 450);
  c.rotate(-0.26 + d * 0.36);
  for (let i = 0; i < 2200; i++) {
    const f = i / 2200;
    const r = 125 + 565 * f ** 1.7;
    const start = TAU * rand();
    const lit = rand();
    path(
      100,
      (q) => {
        const t = start + q * (0.2 + 1.3 * (1 - f));
        const p = t - (3.2 + d) * log(r / 125) + a;
        const R = r + f * (35 * sin(2 * p) + 14 * cos(5 * p) + 6 * sin(11 * p));
        return [
          R * cos(t),
          R * sin(t) * (0.28 + 0.3 * exp(-f * 5)) +
            f * f * 78 * cos(2 * t + f * 4),
        ];
      },
      ink(f, 0.35 + 0.4 * lit, (0.08 + 0.48 * lit * lit) * (1 - f * f)),
      0.26 + 0.65 * lit,
    );
  }
}

/** @param {Scene} scene */
function drawVogel({ c, a, b, d, ink }) {
  c.globalCompositeOperation = "source-over";
  for (let i = 5100; i > 0; i--) {
    const t = i * PI * (3 - sqrt(5)) + a;
    const r = sqrt(i / 5100);
    const x = r * cos(t);
    const y = r * sin(t);
    const z = sqrt(1 - r * r);
    const l = Math.max(0, 0.7 * z - 0.53 * x + 0.48 * y + 0.12 * sin(b + t));
    const size = (4 + 2.7 * z) * (0.4 + 0.6 * l ** 0.4);
    c.fillStyle = ink(r, 0.085 + 0.69 * l, 0.94);
    c.beginPath();
    c.ellipse(
      719 + 526 * x,
      467 + 376 * y - 100 * z,
      size,
      size * 0.58,
      t + 0.5 + d,
      0,
      TAU,
    );
    c.fill();
  }
}

/** @param {Scene} scene */
function drawBipolar({ c, a, d, ink }) {
  c.translate(775, 450);
  c.rotate(-0.23 + d * 0.8);
  const k = 267 + 40 * sin(a);
  for (let i = 1; i < 140; i++) {
    const t = (i * PI) / 140;
    c.beginPath();
    c.arc(0, k / Math.tan(t), k / sin(t), 0, TAU);
    c.strokeStyle = ink(i / 280, 0.59, i % 7 ? 0.36 : 0.82);
    c.lineWidth = i % 7 ? 0.5 : 1;
    c.stroke();
  }
  for (let i = -99; i <= 99; i++) {
    if (!i) continue;
    const t = i * 0.041;
    c.beginPath();
    c.arc(k / Math.tanh(t), 0, abs(k / Math.sinh(t)), 0, TAU);
    c.strokeStyle = ink(0.5 + abs(i) / 200, 0.6, i % 6 ? 0.28 : 0.79);
    c.lineWidth = i % 6 ? 0.5 : 1;
    c.stroke();
  }
}

/** @param {Scene} scene */
function drawTrefoil({ c, b, d, ink, path }) {
  c.globalCompositeOperation = "source-over";
  const curve = (/** @type {number} */ t) => {
    const x = sin(t) + 2 * sin(2 * t);
    const y = cos(t) - 2 * cos(2 * t);
    const q = 0.42 + 0.42 * d;
    return [x * cos(q) - y * sin(q), y * cos(q) + x * sin(q), -sin(3 * t)];
  };
  // Draw the far rings first.
  const all = Array.from({ length: 550 }, (_, i) => (i * TAU) / 550).sort(
    (p, q) => curve(p)[2] - curve(q)[2],
  );
  for (const t of all) {
    const [x, y, z] = curve(t);
    const v = curve(t + 0.001);
    const dx = v[0] - x;
    const dy = v[1] - y;
    const dz = v[2] - z;
    const m = hypot(dx, dy);
    const n = hypot(dx, dy, dz);
    const l = (1 + z) / 2;
    path(
      88,
      (f) => {
        const u = TAU * f;
        const r = 0.54 + 0.09 * cos(3 * u + 6 * t + b);
        const p = (r * cos(u)) / m;
        const q = (r * sin(u) * dz) / (m * n);
        return [
          730 + 151 * (x + p * dy + q * dx),
          445 + 106 * (y - p * dx + q * dy),
        ];
      },
      ink(0.5 + 0.5 * sin(t), 0.25 + 0.54 * l),
      0.95,
      ink(0.5, 0.038, 0.72),
    );
  }
}

/** @param {Scene} scene */
function drawCanopy({ c, rand, ink, path }) {
  c.lineCap = "round";
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} t Direction in radians.
   * @param {number} len
   * @param {number} level
   */
  function branch(x, y, t, len, level) {
    const X = x + len * cos(t);
    const Y = y + len * sin(t);
    path(
      1,
      (f) => [x + f * (X - x), y + f * (Y - y)],
      ink(level / 13, 0.28 + (0.5 * level) / 13, 0.88),
      0.53 + 9 * 0.72 ** level,
    );
    if (level === 13) {
      c.fillStyle = ink(0.87, 0.83, 0.7);
      c.beginPath();
      c.arc(X, Y, 1.45, 0, TAU);
      c.fill();
      return;
    }
    for (const sign of [-1, 1]) {
      const angle = t + sign * (0.13 + 0.46 * rand()) + 0.09 * (rand() - 0.5);
      branch(
        X,
        Y,
        angle * 0.92 - (0.08 * PI) / 2,
        len * (0.695 + 0.16 * rand()),
        level + 1,
      );
    }
  }
  c.translate(730, 860);
  c.scale(1.6, 1);
  branch(0, 0, -PI / 2, 155, 0);
}

/** @param {Scene} scene */
function drawInterference({ c, span, a, b, ink }) {
  c.globalCompositeOperation = "source-over";
  /**
   * @param {number[][]} points
   * @param {number} l
   * @param {number} f
   */
  function face(points, l, f) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = ink(l, 0.023 + f * l);
    c.fill();
    c.strokeStyle = ink(0.5, 0.01, 0.65);
    c.lineWidth = 0.45;
    c.stroke();
  }
  /**
   * @param {number} x
   * @param {number} y
   */
  function column(x, y) {
    const wave = (
      /** @type {number} */ X,
      /** @type {number} */ Y,
      /** @type {number} */ r,
    ) => {
      const D = hypot(x - X, (y - Y) * 1.5);
      return cos(D / r) * exp(-D / 530);
    };
    const value =
      0.49 * wave(540 + 130 * sin(a), 510, 39) +
      0.38 * wave(1010, 310 + 100 * cos(b), 44) +
      0.29 * wave(770, 760, 32);
    const fade = exp(-(((x - 720) / 770) ** 2 + ((y - 470) / 480) ** 2));
    const height = (value + 0.82) * 151 * fade;
    const l = Math.max(0, Math.min(1, (value + 0.54) * fade));
    const top = Array.from({ length: 6 }, (_, k) => [
      x + 14 * sin((k * PI) / 3),
      y - height + 7.7 * cos((k * PI) / 3),
    ]);
    for (const k of [5, 0]) {
      const p = top[k];
      const q = top[(k + 1) % 6];
      const side = [p, q, [q[0], q[1] + height + 1], [p[0], p[1] + height + 1]];
      face(side, l, k ? 0.37 : 0.18);
    }
    face(top, l, 0.91);
  }
  const reach = Math.ceil(span / 49) + 1;
  for (let j = 0; j < 110; j++) {
    for (let i = -reach; i < reach; i++) {
      column(800 + i * 24.248 + (j % 2) * 12.124, j * 11.55 - 40);
    }
  }
}

/** @param {Scene} scene */
function drawResonance({ c, seed, rand, a, ink }) {
  const n = 4 + (seed % 5);
  const rings = 5 + (seed % 3);
  // Table of the Bessel function J_n along the radius.
  const count = 900;
  /** @type {number[]} */
  const table = [];
  for (let i = 0; i <= count; i++) {
    let v = 0;
    for (let j = 0; j < 96; j++) {
      const t = ((j + 0.5) * PI) / 96;
      v += cos(n * t - (((rings + n / 2 - 0.25) * PI * i) / count) * sin(t));
    }
    table.push(v / 96);
  }
  const dust = Array.from({ length: 100 }, (_, i) =>
    ink(0.35 + (0.6 * i) / 99, 0.7, 0.02 + (0.8 * i) / 99),
  );
  for (let i = 0; i < 620000; i++) {
    const t = TAU * rand();
    const r = sqrt(rand());
    const q = r * count;
    const j = Math.floor(q);
    const z = abs(
      (table[j] + (q - j) * (table[j + 1] - table[j])) * sin(t * n + a),
    );
    c.fillStyle = dust[Math.floor(99 * exp(-z * 104))];
    const size = 0.4 + 1.18 * rand();
    c.fillRect(733 + 400 * r * cos(t), 450 + 400 * r * sin(t), size, size);
  }
}

/** @param {number} l */
function toLevel(l) {
  return Math.min(1023, Math.max(0, Math.round(l * 1023)));
}

/**
 * Levels, 0 to 1023, of the rows `from` to `to`. The field gets scene
 * coordinates.
 * @param {Frame} frame
 * @param {Field} field
 * @param {number} from
 * @param {number} to
 */
function sampleField({ w, h, scale }, field, from, to) {
  const levels = new Uint16Array(w * (to - from));
  let k = 0;
  for (let j = from; j < to; j++) {
    const y = 450 + (j + 0.5 - h / 2) / scale;
    for (let i = 0; i < w; i++) {
      levels[k++] = toLevel(field(800 + (i + 0.5 - w / 2) / scale, y));
    }
  }
  return levels;
}

/** @param {Uint16Array[]} parts */
function joinRows(parts) {
  if (parts.length === 1) return parts[0];
  const levels = new Uint16Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    levels.set(part, at);
    at += part.length;
  }
  return levels;
}

/**
 * Colors each pixel from its level. The levels are in the order before the
 * portrait turn.
 * @param {Scene} scene
 * @param {Uint16Array} levels
 */
function paintLevels({ c, W, H, w, h, portrait, rgb }, levels) {
  const lut = Array.from({ length: 1024 }, (_, i) =>
    rgb(i / 1023, 0.016 + (0.9 * i) / 1023),
  );
  const img = c.createImageData(W, H);
  const data = img.data;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const k = 4 * (portrait ? i * W + h - 1 - j : j * W + i);
      const v = lut[levels[j * w + i]];
      data[k] = v[0];
      data[k + 1] = v[1];
      data[k + 2] = v[2];
      data[k + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
}

/**
 * Makes room for `size` results in the memory of the kernel.
 * @param {Kernel} kernel
 * @param {number} size
 */
function reserve({ memory }, size) {
  const missing = size * 2 - memory.buffer.byteLength;
  if (missing > 0) memory.grow(Math.ceil(missing / 65536));
  return new Uint16Array(memory.buffer, 0, size);
}

/**
 * The same sine as in the kernel. Clifford needs equal bits: one different bit
 * moves all later points of an orbit. Math.sin can differ between browsers.
 * @param {number} x
 */
function sine(x) {
  const n = x * 0.3183098861837907 + 6755399441055744 - 6755399441055744;
  const r = x - n * 3.141592653589793 - n * 1.2246467991473532e-16;
  const z = r * r;
  let p = 2.8114572543455206e-15;
  p = p * z - 7.647163731819816e-13;
  p = p * z + 1.6059043836821613e-10;
  p = p * z - 2.505210838544172e-8;
  p = p * z + 2.7557319223985893e-6;
  p = p * z - 1.984126984126984e-4;
  p = p * z + 8.333333333333333e-3;
  p = p * z - 0.16666666666666666;
  const s = r + r * z * p;
  return n & 1 ? -s : s;
}

/** @param {number} x */
function cosine(x) {
  return sine(x + 1.5707963267948966);
}

/**
 * Counts how often the orbits of the job hit each pixel.
 * @param {Frame} frame
 * @param {Job} job Range of orbit pairs.
 * @param {Kernel} [kernel]
 */
function cliffordCounts({ w, h, scale, a, b }, { from, to }, kernel) {
  const u = 1.4 + 0.025 * sine(a);
  const v = 1.6 + 0.03 * cosine(b);
  if (kernel) {
    const counts = reserve(kernel, w * h).fill(0);
    for (let pair = from; pair < to; pair++) {
      kernel.clifford(w, h, scale, u, v, pair);
    }
    return counts.slice();
  }
  const counts = new Uint16Array(w * h);
  for (let orbit = 2 * from; orbit < 2 * to; orbit++) {
    let x = 0.1 + 0.05 * orbit;
    let y = 0.3;
    for (let i = 0; i < w * h; i++) {
      const X = sine(-u * y) + cosine(-u * x);
      y = sine(v * x) + 0.7 * cosine(v * y);
      x = X;
      const I = Math.floor(w / 2 + (x * 224 - 115) * scale);
      const J = Math.floor(h / 2 + (y * 224 + 5) * scale);
      if (I < 0 || I >= w || J < 0 || J >= h) continue;
      const k = J * w + I;
      if (counts[k] < 65535) counts[k]++;
    }
  }
  return counts;
}

/** @param {Uint16Array[]} parts */
function levelsFromCounts(parts) {
  return parts[0].map((_, k) => {
    let n = 0;
    for (const part of parts) n += part[k];
    return toLevel(0.03 + 0.21 * Math.log1p(n * 0.25));
  });
}

/**
 * @param {Frame} frame
 * @returns {Field}
 */
function juliaField({ a, b }) {
  const cx = -0.8 + 0.008 * sin(a);
  const cy = 0.156 + 0.011 * cos(b);
  return (x, y) => {
    x = (x - 778) / 410;
    y = (y - 450) / 410;
    let n = 0;
    let r = x * x + y * y;
    let g = 1;
    while (n < 125 && r < 64) {
      g *= 4 * r;
      const X = x * x - y * y + cx;
      y = 2 * x * y + cy;
      x = X;
      r = x * x + y * y;
      n++;
    }
    if (n === 125) return 0.73;
    const dist = 205 * sqrt(r / Math.max(1e-60, g)) * log(r);
    return 0.93 / (1 + (dist / 2) ** 0.58);
  };
}

/**
 * @param {Frame} frame
 * @param {Job} job Range of rows.
 * @param {Kernel} [kernel]
 */
function bathymetryLevels(frame, { from, to }, kernel) {
  if (!kernel) return sampleField(frame, bathymetryField(frame), from, to);
  const { w, h, scale, a, b } = frame;
  const levels = reserve(kernel, w * (to - from));
  kernel.bathymetry(w, h, from, to, scale, a, b);
  return levels.slice();
}

/**
 * The kernel has the same formula.
 * @param {Frame} frame
 * @returns {Field}
 */
function bathymetryField({ scale, a, b }) {
  /**
   * @param {number} x
   * @param {number} y
   */
  function relief(x, y) {
    const u =
      x +
      0.57 * y +
      0.26 * sin(2.7 * y + 1.6 * x + a) +
      0.06 * cos(5.2 * y - 2 * x);
    const v = y - 0.18 * cos(2 * x - 1.1 * y + b) + 0.08 * sin(x * 3 + y * 3);
    return (
      0.58 * cos(2.6 * u) +
      0.36 * sin(3.2 * v) +
      0.15 * cos(4.5 * u - 2.8 * v) +
      0.046 * sin(8 * v + 3 * u) +
      0.016 * cos(17 * u + 13 * v)
    );
  }
  return (x, y) => {
    x = (x - 710) / 430;
    y = (y - 450) / 430;
    const F = relief(x, y);
    const q = F * 20;
    const k = Math.round(q);
    const dx = relief(x + 0.002, y) - F;
    const dy = relief(x, y + 0.002) - F;
    const width = Math.max(
      0.013,
      hypot(dx, dy) * 24 * Math.max(0.32, 0.54 / scale),
    );
    return (
      exp(-0.24 * x * x - 0.28 * y * y) *
      (0.17 +
        0.12 * F +
        21 * (dx + dy) +
        exp(-(((q - k) / width) ** 2)) *
          (k % 7 ? 0.32 : 0.74) *
          Math.min(1, scale * 0.62))
    );
  };
}

/**
 * Gray–Scott reaction on a 420 x 250 grid with bilinear interpolation.
 * @param {Frame} frame
 * @returns {Field}
 */
function grayField({ rand }) {
  const w = 420;
  const v = growGray(rand, w, 250);
  /**
   * @param {number} x
   * @param {number} y
   */
  function sample(x, y) {
    const i = x | 0;
    const j = y | 0;
    const k = j * w + i;
    const a = x - i;
    const b = y - j;
    return (
      (1 - b) * ((1 - a) * v[k] + a * v[k + 1]) +
      b * ((1 - a) * v[k + w] + a * v[k + w + 1])
    );
  }
  return (x, y) => {
    x = (x - 800) / 3.4 + 210;
    y = (y - 450) / 3.4 + 125;
    if (x < 0 || y < 0 || x >= 418 || y >= 248) return 0.02;
    const m = sample(x, y);
    return (
      0.02 +
      1.45 * m +
      Math.max(0, 9 * (sample(x + 0.25, y + 0.25) - m)) +
      0.25 * exp(-(((m - 0.15) * 35) ** 2))
    );
  };
}

/**
 * @param {() => number} rand
 * @param {number} w
 * @param {number} h
 */
function growGray(rand, w, h) {
  let u = new Float32Array(w * h).fill(1);
  let v = new Float32Array(w * h);
  let U = u.slice();
  let V = v.slice();
  for (let i = 0; i < 110; i++) {
    const t = rand() * PI * 2;
    const r = sqrt(rand());
    const x = Math.floor(186 + 121 * r * cos(t));
    const y = Math.floor(125 + 65 * r * sin(t));
    for (let j = -5; j <= 5; j++) {
      for (let k = -5; k <= 5; k++) {
        if (j * j + k * k >= 25) continue;
        u[(y + j) * w + x + k] = 0.5;
        v[(y + j) * w + x + k] = 0.29;
      }
    }
  }
  for (let step = 0; step < 1550; step++) {
    for (let j = 1; j < h - 1; j++) {
      for (let k = j * w + 1; k < (j + 1) * w - 1; k++) {
        const a = u[k];
        const b = v[k];
        const r = a * b * b;
        U[k] =
          a +
          0.16 * (u[k - 1] + u[k + 1] + u[k - w] + u[k + w] - 4 * a) -
          r +
          0.0367 * (1 - a);
        V[k] =
          b +
          0.08 * (v[k - 1] + v[k + 1] + v[k - w] + v[k + w] - 4 * b) +
          r -
          0.0967 * b;
      }
    }
    [u, U] = [U, u];
    [v, V] = [V, v];
  }
  return v;
}
