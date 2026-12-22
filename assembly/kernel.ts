// AssemblyScript source of src/engine/kernel.wasm. Each f64x2 vector holds two values.
// Results are 16-bit cells that start at address 0. The caller reserves memory.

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

function relief(x: v128, y: v128, a: v128, b: v128): v128 {
  let u = add(x, mul(all(0.57), y));
  u = add(
    u,
    mul(all(0.26), sin(add(add(mul(all(2.7), y), mul(all(1.6), x)), a))),
  );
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

/** Weight of a contour line: each seventh line is stronger. */
function weight(line: f64): f64 {
  return <i32>line % 7 ? 0.32 : 0.74;
}

/** Writes the levels, 0 to 1023, of the rows `from` to `to`. Same formula as `bathymetryField`. */
export function bathymetry(
  w: i32,
  h: i32,
  from: i32,
  to: i32,
  scale: f64,
  a: f64,
  b: f64,
): void {
  const va = all(a);
  const vb = all(b);
  const step = all(0.002);
  const slope = all(24 * Math.max(0.32, 0.54 / scale));
  const strength = all(Math.min(1, scale * 0.62));
  for (let j = from; j < to; j++) {
    const y = all((<f64>j + 0.5 - <f64>h / 2) / scale / 430);
    const fadeY = mul(all(-0.28), mul(y, y));
    for (let i = 0; i < w; i += 2) {
      const column = f64x2(<f64>i + 0.5, <f64>i + 1.5);
      const x = f64x2.div(
        add(f64x2.div(sub(column, all(<f64>w / 2)), all(scale)), all(90)),
        all(430),
      );
      const F = relief(x, y, va, vb);
      const q = mul(F, all(20));
      const k = f64x2.floor(add(q, all(0.5)));
      const dx = sub(relief(add(x, step), y, va, vb), F);
      const dy = sub(relief(x, add(y, step), va, vb), F);
      const gradient = f64x2.sqrt(add(mul(dx, dx), mul(dy, dy)));
      const width = f64x2.max(all(0.013), mul(gradient, slope));
      const e = f64x2.div(sub(q, k), width);
      const weights = f64x2(
        weight(f64x2.extract_lane(k, 0)),
        weight(f64x2.extract_lane(k, 1)),
      );
      const line = mul(mul(exp(f64x2.neg(mul(e, e))), weights), strength);
      let l = add(all(0.17), mul(all(0.12), F));
      l = add(add(l, mul(all(21), add(dx, dy))), line);
      l = mul(l, exp(add(mul(all(-0.24), mul(x, x)), fadeY)));
      l = f64x2.floor(add(mul(l, all(1023)), all(0.5)));
      l = f64x2.min(all(1023), f64x2.max(all(0), l));
      const cell = (<usize>(j - from) * w + i) << 1;
      store<u16>(cell, <u16>f64x2.extract_lane(l, 0));
      if (i + 1 < w) store<u16>(cell + 2, <u16>f64x2.extract_lane(l, 1));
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
    const px = mul(sub(mul(x, all(224)), all(115)), all(scale));
    const py = mul(add(mul(y, all(224)), all(5)), all(scale));
    const column = f64x2.floor(add(all(<f64>w / 2), px));
    const row = f64x2.floor(add(all(<f64>h / 2), py));
    count(w, h, f64x2.extract_lane(column, 0), f64x2.extract_lane(row, 0));
    count(w, h, f64x2.extract_lane(column, 1), f64x2.extract_lane(row, 1));
  }
}
