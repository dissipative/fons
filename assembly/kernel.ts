// AssemblyScript source of src/engine/kernel.wasm. `bathymetry` and `clifford` use vectors
// of two 64-bit numbers, and write 16-bit results from address 0. `react` uses vectors of
// four 32-bit numbers. The caller reserves memory.

const MAGIC: f64 = 6755399441055744; // 1.5 * 2^52: a sum with it rounds to an integer.

function all(x: f64): v128 {
  return f64x2.splat(x);
}
function add(a: v128, b: v128): v128 {
  return f64x2.add(a, b);
}
function sub(a: v128, b: v128): v128 {
  return f64x2.sub(a, b);
}
function mul(a: v128, b: v128): v128 {
  return f64x2.mul(a, b);
}

/** Taylor series after reduction to -PI/2..PI/2. `sine` in src/engine/models/clifford.ts has the same steps. */
function sin(x: v128): v128 {
  const m = add(mul(x, all(0.3183098861837907)), all(MAGIC));
  const n = sub(m, all(MAGIC));
  const r = sub(
    sub(x, mul(n, all(3.141592653589793))),
    mul(n, all(1.2246467991473532e-16)),
  );
  const z = mul(r, r);
  let p = all(2.8114572543455206e-15);
  p = add(mul(p, z), all(-7.647163731819816e-13));
  p = add(mul(p, z), all(1.6059043836821613e-10));
  p = add(mul(p, z), all(-2.505210838544172e-8));
  p = add(mul(p, z), all(2.7557319223985893e-6));
  p = add(mul(p, z), all(-1.984126984126984e-4));
  p = add(mul(p, z), all(8.333333333333333e-3));
  p = add(mul(p, z), all(-0.16666666666666666));
  // The lowest bit of m tells if n is odd. It becomes the sign bit.
  return v128.xor(add(r, mul(mul(r, z), p)), i64x2.shl(m, 63));
}

function round(x: v128): v128 {
  return f64x2.floor(add(x, all(0.5)));
}

function cos(x: v128): v128 {
  return sin(add(x, all(1.5707963267948966)));
}

/** Taylor series after reduction by powers of two. */
function exp(x: v128): v128 {
  x = f64x2.max(x, all(-700));
  const m = add(mul(x, all(1.4426950408889634)), all(MAGIC));
  const k = sub(m, all(MAGIC));
  const r = sub(
    sub(x, mul(k, all(0.6931471803691238))),
    mul(k, all(1.9082149292705877e-10)),
  );
  let p = all(2.505210838544172e-8);
  p = add(mul(p, r), all(2.755731922398589e-7));
  p = add(mul(p, r), all(2.7557319223985893e-6));
  p = add(mul(p, r), all(2.48015873015873e-5));
  p = add(mul(p, r), all(1.984126984126984e-4));
  p = add(mul(p, r), all(1.3888888888888889e-3));
  p = add(mul(p, r), all(8.333333333333333e-3));
  p = add(mul(p, r), all(4.1666666666666664e-2));
  p = add(mul(p, r), all(0.16666666666666666));
  p = add(mul(p, r), all(0.5));
  p = add(mul(p, r), all(1));
  p = add(mul(p, r), all(1));
  return mul(p, i64x2.shl(i64x2.add(m, i64x2.splat(1023)), 52));
}

function relief(x: v128, y: v128, a: v128, b: v128, folds: v128): v128 {
  let u = add(x, mul(all(0.57), y));
  u = add(u, mul(folds, sin(add(add(mul(all(2.7), y), mul(all(1.6), x)), a))));
  u = add(u, mul(all(0.06), cos(sub(mul(all(5.2), y), mul(all(2), x)))));
  let v = sub(
    y,
    mul(all(0.18), cos(add(sub(mul(all(2), x), mul(all(1.1), y)), b))),
  );
  v = add(v, mul(all(0.08), sin(add(mul(x, all(3)), mul(y, all(3))))));
  let z = mul(all(0.58), cos(mul(all(2.6), u)));
  z = add(z, mul(all(0.36), sin(mul(all(3.2), v))));
  z = add(z, mul(all(0.15), cos(sub(mul(all(4.5), u), mul(all(2.8), v)))));
  z = add(z, mul(all(0.046), sin(add(mul(all(8), v), mul(all(3), u)))));
  return add(z, mul(all(0.016), cos(add(mul(all(17), u), mul(all(13), v)))));
}

/** Bit 15 marks a major line. Each seventh line is a major line. */
function majorBit(line: f64): f64 {
  return <i32>line % 7 ? 0 : 32768;
}

/** Writes the packed levels of the rows `from` to `to`. Same formula as `bathymetryLevels`. */
export function bathymetry(
  w: i32,
  h: i32,
  from: i32,
  to: i32,
  scale: f64,
  turnCos: f64,
  turnSin: f64,
  a: f64,
  b: f64,
  lineWidth: f64,
  contours: f64,
  folds: f64,
): void {
  const va = all(a);
  const vb = all(b);
  const vf = all(folds);
  const step = all(0.002);
  const slope = all(
    ((contours * 500) / 430) * Math.max(lineWidth, 0.55 / scale),
  );
  const strength = all(Math.min(1, (scale * lineWidth) / 0.55));
  for (let j = from; j < to; j++) {
    const down = <f64>j + 0.5 - <f64>h / 2;
    for (let i = 0; i < w; i += 2) {
      const right = sub(f64x2(<f64>i + 0.5, <f64>i + 1.5), all(<f64>w / 2));
      const turnedX = add(mul(right, all(turnCos)), all(down * turnSin));
      const turnedY = sub(all(down * turnCos), mul(right, all(turnSin)));
      const x = f64x2.div(
        add(f64x2.div(turnedX, all(scale)), all(119.84)),
        all(430),
      );
      const y = f64x2.div(
        sub(f64x2.div(turnedY, all(scale)), all(0.16)),
        all(430),
      );
      const fadeY = mul(all(-0.28), mul(y, y));
      const F = relief(x, y, va, vb, vf);
      const dx = sub(relief(add(x, step), y, va, vb, vf), F);
      const dy = sub(relief(x, add(y, step), va, vb, vf), F);
      const fade = exp(add(mul(all(-0.25), mul(x, x)), fadeY));
      let shade = add(all(0.47), mul(all(0.34), F));
      shade = add(shade, mul(all(70.2), add(dx, dy)));
      shade = mul(fade, f64x2.max(all(0.02), shade));

      const q = mul(F, all(contours));
      const k = round(q);
      const gradient = f64x2.sqrt(add(mul(dx, dx), mul(dy, dy)));
      const width = f64x2.max(all(0.015), mul(gradient, slope));
      const e = f64x2.div(sub(q, k), width);
      const line = mul(mul(exp(f64x2.neg(mul(e, e))), fade), strength);

      const shadeBits = f64x2.min(all(255), round(mul(shade, all(150))));
      const lineBits = mul(all(256), round(mul(line, all(127))));
      const major = f64x2(
        majorBit(f64x2.extract_lane(k, 0)),
        majorBit(f64x2.extract_lane(k, 1)),
      );
      const level = add(add(shadeBits, lineBits), major);
      const cell = (<usize>(j - from) * w + i) << 1;
      store<u16>(cell, <u16>f64x2.extract_lane(level, 0));
      if (i + 1 < w) store<u16>(cell + 2, <u16>f64x2.extract_lane(level, 1));
    }
  }
}

function count(w: i32, h: i32, column: f64, row: f64): void {
  if (column < 0 || column >= w || row < 0 || row >= h) return;
  const cell = (<usize>row * w + <usize>column) << 1;
  const n = load<u16>(cell);
  if (n < 65535) store<u16>(cell, n + 1);
}

/** Adds the points of the orbits 2 * pair and 2 * pair + 1, w * h points each. */
export function clifford(
  w: i32,
  h: i32,
  scale: f64,
  turnCos: f64,
  turnSin: f64,
  u: f64,
  v: f64,
  pair: i32,
): void {
  const first = <f64>(2 * pair);
  let x = f64x2(0.1 + 0.05 * first, 0.1 + 0.05 * (first + 1));
  let y = all(0.3);
  const minusU = all(-u);
  const vv = all(v);
  for (let i = 0; i < w * h; i++) {
    const X = add(sin(mul(minusU, y)), cos(mul(minusU, x)));
    y = add(sin(mul(vv, x)), mul(all(0.7), cos(mul(vv, y))));
    x = X;
    const px = mul(sub(mul(x, all(241)), all(110)), all(scale));
    const py = mul(sub(all(17), mul(y, all(241))), all(scale));
    const right = sub(mul(px, all(turnCos)), mul(py, all(turnSin)));
    const down = add(mul(py, all(turnCos)), mul(px, all(turnSin)));
    const column = f64x2.floor(add(all(<f64>w / 2), right));
    const row = f64x2.floor(add(all(<f64>h / 2), down));
    count(w, h, f64x2.extract_lane(column, 0), f64x2.extract_lane(row, 0));
    count(w, h, f64x2.extract_lane(column, 1), f64x2.extract_lane(row, 1));
  }
}

/** Four neighbors minus four times the center. */
function spread(grid: usize, row: usize): v128 {
  let sum = f32x4.add(v128.load(grid - 4), v128.load(grid + 4));
  sum = f32x4.add(sum, v128.load(grid - row));
  sum = f32x4.add(sum, v128.load(grid + row));
  return f32x4.sub(sum, f32x4.mul(f32x4.splat(4), v128.load(grid)));
}

/**
 * Runs the Gray-Scott reaction. The memory holds four grids of 32-bit numbers
 * from address 0: both substances, and both again for the next step. `w` is a
 * multiple of 4. The result is the address of the second substance.
 * `react` in src/engine/models/gray.ts has the same order of operations.
 */
export function react(
  w: i32,
  h: i32,
  steps: i32,
  feedRate: f32,
  removalRate: f32,
): usize {
  const row: usize = (<usize>w) << 2;
  const size: usize = row * h;
  let a: usize = 0;
  let b = size;
  let nextA: usize = 2 * size;
  let nextB: usize = 3 * size;
  for (let step = 0; step < steps; step++) {
    for (let j = 1; j < h - 1; j++) {
      const start = row * j + 4;
      for (let i = start; i < start + row - 16; i += 16) {
        const u = v128.load(a + i);
        const v = v128.load(b + i);
        const reaction = f32x4.mul(f32x4.mul(u, v), v);
        const feed = f32x4.mul(
          f32x4.splat(feedRate),
          f32x4.sub(f32x4.splat(1), u),
        );
        let next = f32x4.mul(f32x4.splat(0.16), spread(a + i, row));
        next = f32x4.sub(f32x4.add(u, next), reaction);
        v128.store(nextA + i, f32x4.add(next, feed));
        next = f32x4.mul(f32x4.splat(0.08), spread(b + i, row));
        next = f32x4.add(f32x4.add(v, next), reaction);
        const removal = f32x4.mul(f32x4.splat(removalRate), v);
        v128.store(nextB + i, f32x4.sub(next, removal));
      }
    }
    const lastA = a;
    const lastB = b;
    a = nextA;
    b = nextB;
    nextA = lastA;
    nextB = lastB;
  }
  return b;
}
