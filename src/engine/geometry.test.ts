import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { drawWithoutCanvas, type CanvasCall } from "./fake-canvas.ts";
import {
  computeJob,
  defaultOptions,
  loadKernel,
  models,
  normalValue,
  splitIntoJobs,
  type ModelId,
  type ParameterValues,
  type RenderOptions,
} from "./index.ts";
import { TAU } from "./math.ts";
import { besselTable } from "./models/resonance.ts";

// These tests prove that a parameter changes the correct thing in the pattern.
const kernel = loadKernel(
  readFileSync(new URL("./kernel.wasm", import.meta.url)),
);
type Point = [x: number, y: number];

function callsOf(id: ModelId, parameters: ParameterValues, name: string) {
  const calls: CanvasCall[] = [];
  drawWithoutCanvas({ id, parameters }, [400, 224], (call) => {
    if (call.name === name) calls.push(call);
  });
  return calls;
}

/** The points of each curve that the model draws. */
function curvesOf(id: ModelId, parameters: ParameterValues) {
  const curves: Point[][] = [];
  drawWithoutCanvas({ id, parameters }, [400, 224], ({ name, values }) => {
    if (name === "beginPath") curves.push([]);
    if (name === "moveTo" || name === "lineTo")
      curves.at(-1)?.push(values as Point);
  });
  return curves;
}

function assertNear(value: number, expected: number, tolerance = 1e-6) {
  const isNear = Math.abs(value - expected) <= tolerance;
  assert.ok(isNear, `${value} is not near ${expected}`);
}

function assertSameCurve(curve: Point[], expected: Point[]) {
  assert.equal(curve.length, expected.length);
  for (const [i, [x, y]] of curve.entries()) {
    assertNear(x, expected[i][0]);
    assertNear(y, expected[i][1]);
  }
}

const turningPoints = (values: number[]) =>
  values
    .slice(2)
    .filter(
      (value, i) =>
        (value - values[i + 1]) * (values[i + 1] - values[i]) < -1e-9,
    ).length;

/** The number of calls, and the sum of the squares of all coordinates. */
const normalPatterns: [ModelId, seed42: number[], seed777: number[]][] = [
  ["phase", [235692, 266011110000], [235692, 265788577000]],
  ["hopf", [84269, 2793396070], [84269, 2792816210]],
  ["accretion", [226609, 17007959300], [226609, 17210661400]],
  ["vogel", [19607, 229101531000], [19607, 229219410000]],
  ["bipolar", [2707, 16925783100], [2707, 22276999800]],
  ["trefoil", [75247, 52877218500], [75247, 52877032400]],
  ["canopy", [90117, 15668918900], [90117, 15472430000]],
  ["interference", [205927, 148080507000], [205927, 148076935000]],
  ["resonance", [620007, 508347128000], [620007, 508339140000]],
];

test.each(normalPatterns)("%s: the normal pattern stays", (id, ...prints) => {
  for (const [i, seed] of [42, 777].entries()) {
    let [calls, sum] = [0, 0];
    drawWithoutCanvas({ id, seed }, [400, 224], (call) => {
      calls++;
      for (const value of call.values)
        if (typeof value === "number") sum += value * value;
      if (call.name === "stroke") sum += call.lineWidth;
    });
    const [expectedCalls, expectedSum] = prints[i];
    assert.equal(calls, expectedCalls);
    assertNear(sum / expectedSum, 1, 1e-6);
  }
});

test("phase: more lines go between the others, and the waves are shorter", () => {
  const few = curvesOf("phase", { lines: 100 });
  const many = curvesOf("phase", { lines: 200 });
  assert.deepEqual([few.length, many.length], [101, 201]);
  assertSameCurve(many[0], few[0]);
  assertSameCurve(many[74], few[37]);
  const turns = [30, 100, 300].map((waves) =>
    turningPoints(curvesOf("phase", { waves })[130].map(([, y]) => y)),
  );
  assert.ok(turns[0] <= turns[1] && turns[1] < turns[2], `${turns}`);
});

test("hopf: the fibers go around once, with the correct number of lobes", () => {
  const few = curvesOf("hopf", { fibers: 100 });
  const many = curvesOf("hopf", { fibers: 200 });
  assert.deepEqual([few.length, many.length], [100, 200]);
  assertSameCurve(many[74], few[37]);
  for (const lobes of [0, 1, 3, 8]) {
    // The first point of a fiber gives its angle beta. It has one maximum for each lobe.
    const curves = curvesOf("hopf", { lobes, fibers: 220 });
    const beta: number[] = [];
    for (const [fiber, [[x, y]]] of curves.entries()) {
      const t = (fiber * TAU) / curves.length;
      const ratio = x / y;
      const tangent = (0.48 * ratio - 0.8) / (0.6 + 0.64 * ratio);
      // At a quarter of the circle, the angle is 0 / 0. The one before is near.
      const isKnown = Math.abs(Math.cos(t)) > 1e-6;
      beta.push(isKnown ? Math.atan(tangent / Math.cos(t)) : beta[fiber - 1]);
    }
    const strength = (k: number) =>
      Math.hypot(
        beta.reduce((sum, b, i) => sum + b * Math.cos((k * i * TAU) / 220), 0),
        beta.reduce((sum, b, i) => sum + b * Math.sin((k * i * TAU) / 220), 0),
      );
    const waves = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(strength);
    const strongest = waves.indexOf(Math.max(...waves)) + 1;
    if (lobes > 0) assert.equal(strongest, lobes);
    else assert.ok(Math.max(...waves) < 1e-6);
  }
});

test("accretion: the tilt and the hole change the inner circle", () => {
  for (const [tilt, hole] of [
    [100, 100],
    [300, 50],
    [20, 270],
  ]) {
    const [innerArc] = curvesOf("accretion", { tilt, hole });
    for (const [x, y] of innerArc) {
      const radius = Math.hypot(x, y / (0.58 * (tilt / 100)));
      assertNear(radius, 1.25 * hole);
    }
  }
});

test("vogel: fewer dots cover the same area, and the twist adds an angle", () => {
  const ellipses = (parameters: ParameterValues) =>
    callsOf("vogel", parameters, "ellipse").map(({ values }) => values);
  const area = (dots: number[][]) =>
    dots.reduce((sum, [, , size]) => sum + size * size, 0);
  const normal = ellipses({});
  assert.equal(normal.length, 4900);
  for (const dots of [500, 12000]) {
    const other = ellipses({ dots });
    assert.equal(other.length, dots);
    assertNear(area(other) / area(normal), 1, 0.03);
  }
  const goldenAngle = 180 * (3 - Math.sqrt(5));
  for (const twist of [-100, 0, 25]) {
    const [first, second] = ellipses({ twist });
    const step = ((second[4] - first[4]) * 360) / TAU;
    assertNear(step, goldenAngle + twist / 100);
  }
});

test("bipolar: the distance moves the centers, and the density adds circles", () => {
  for (const [distance, density] of [
    [100, 100],
    [20, 220],
    [260, 20],
  ]) {
    const starts = callsOf("bipolar", { distance, density }, "moveTo").map(
      ({ values: [x, y] }) => ({ x, y }),
    );
    const wide = Math.round(1.4 * density) - 1;
    const around = 2 * Math.round(0.99 * density);
    assert.equal(starts.length, wide + around);
    const focus = Math.sqrt(starts[0].x ** 2 - starts[0].y ** 2);
    assertNear(focus, 2.65 * distance, 1e-3);
    // The last circle is the smallest one. It has the same place for each density.
    assertNear(starts.at(-1)!.x / focus, 1.036, 0.01);
  }
});

test("trefoil: the knot has the correct number of loops, and the tube scales", () => {
  for (const loops of [2, 3, 5, 7]) {
    const rings = curvesOf("trefoil", { loops });
    assert.equal(rings.length, 285 * (loops - 1));
    const centers = rings.map((ring): Point => {
      const mean = (axis: 0 | 1) =>
        ring.slice(1).reduce((sum, point) => sum + point[axis], 0) /
        (ring.length - 1);
      return [(mean(0) - 660) / 153, (435 - mean(1)) / 113];
    });
    const farthest = Math.max(...centers.map(([x, y]) => Math.hypot(x, y)));
    const angles = centers
      .filter(([x, y]) => Math.hypot(x, y) > farthest - 0.02)
      .map(([x, y]) => Math.atan2(y, x))
      .sort((a, b) => a - b);
    const gaps = angles.filter(
      (angle, i) =>
        (i ? angle - angles[i - 1] : angle + TAU - angles.at(-1)!) > 0.3,
    );
    assert.equal(gaps.length, loops);
  }
  const width = (tube: number) => {
    const [[first, ...ring]] = curvesOf("trefoil", { tube });
    return Math.hypot(ring[40][0] - first[0], ring[40][1] - first[1]);
  };
  assertNear(width(170) / width(100), 1.7);
});

test("canopy: the spread turns the branches, and the growth makes them longer", () => {
  const firstBranch = (parameters: ParameterValues) => {
    const [[x, y], [endX, endY]] = curvesOf("canopy", parameters)[1];
    const angle = Math.atan2(endY - y, endX - x);
    return { length: Math.hypot(endX - x, endY - y), angle };
  };
  const normal = firstBranch({});
  const wide = firstBranch({ spread: 200 });
  const wider = firstBranch({ spread: 250 });
  // The first branch goes to the left, which is a smaller angle.
  assert.ok(normal.angle - wide.angle > 0.1);
  assertNear((normal.angle - wider.angle) / (normal.angle - wide.angle), 1.5);
  const short = firstBranch({ growth: 80 });
  assertNear(normal.length - short.length, 155 * 0.695 * 0.2);
});

test("interference: the height scales the columns, and the waves get longer", () => {
  /** How far the columns of the row in the center are above their floor. */
  const heights = (parameters: ParameterValues) => {
    const floor = 42 * 11.55 - 40 + 7.7;
    const tops: number[] = [];
    let corners: number[][] = [];
    let column = 0;
    let columnsInRow = 0;
    drawWithoutCanvas(
      { id: "interference", parameters },
      [400, 224],
      ({ name, values }) => {
        if (name === "beginPath") corners = [];
        if (name === "lineTo") corners.push(values);
        if (name !== "closePath" || corners.length !== 6) return;
        columnsInRow ||= 2 * (Math.ceil(1607 / 2 / 24.248) + 2);
        if (Math.floor(column++ / columnsInRow) === 42)
          tops.push(floor - corners[0][1]);
      },
    );
    return tops;
  };
  const normal = heights({});
  assert.ok(Math.max(...normal) > 100);
  for (const height of [0, 300])
    for (const [i, value] of heights({ height }).entries())
      assertNear(value, normal[i] * (height / 100));
  const turns = [30, 100, 400].map((wavelength) =>
    turningPoints(heights({ wavelength })),
  );
  assert.ok(turns[0] > turns[1] && turns[1] > turns[2], `${turns}`);
});

test("resonance: the grains show the correct number of rays", () => {
  for (const rays of [2, 12, 32]) {
    const angles = callsOf("resonance", { rays }, "fillRect")
      .slice(2)
      .filter(
        ({ fillStyle }) => Number(fillStyle.split(",")[3]?.slice(0, -1)) > 0.6,
      )
      .map(({ values: [x, y] }) => Math.atan2(y - 450, x - 733));
    const strength = (k: number) =>
      Math.hypot(
        angles.reduce((sum, angle) => sum + Math.cos(k * angle), 0),
        angles.reduce((sum, angle) => sum + Math.sin(k * angle), 0),
      ) / angles.length;
    assert.ok(strength(rays) > 0.15, `${rays}: ${strength(rays)}`);
    assert.ok(strength(rays / 2) < 0.05, `${rays}: ${strength(rays / 2)}`);
  }
});

test("resonance: each number of rays and rings gives the correct rings", () => {
  const [rays, rings] = models.resonance.parameters;
  for (let n = rays.min / 2; n <= rays.max / 2; n++) {
    for (let count = rings.min; count <= rings.max; count++) {
      const table = besselTable(n, count);
      // The first values of a large n are almost zero, and their sign is noise.
      const visible = table.filter((value) => Math.abs(value) > 1e-6);
      const zeros = visible.filter(
        (value, i) => i > 0 && value * visible[i - 1] < 0,
      );
      assert.equal(zeros.length, count, `${2 * n} rays, ${count} rings`);
    }
  }
  const normal = (seed: number) =>
    [rays, rings].map((parameter) => normalValue(parameter, seed));
  assert.deepEqual([42, 44, 777].map(normal), [
    [12, 5],
    [16, 7],
    [12, 5],
  ]);
});

function levelsOf(options: Partial<RenderOptions>) {
  const all = { ...defaultOptions, width: 640, height: 360, ...options };
  const [job] = splitIntoJobs(all, 1);
  return computeJob(all, job, kernel);
}

test("bathymetry: more contours do not change the width of a line", () => {
  const partOnLines = (contours: number) => {
    const parameters = { contours };
    const size = { width: 1920, height: 1080 };
    const levels = levelsOf({ id: "bathymetry", ...size, parameters });
    // Bits 8 to 14 are the strength of a line.
    return levels.reduce((sum, level) => sum + ((level >> 8) & 127), 0);
  };
  assertNear(partOnLines(40) / partOnLines(20), 2, 0.2);
});

const FAR_SEEDS = Array.from({ length: 12 }, (_, i) => 41017 + i * 83339);

test("clifford: no shape ends in a short cycle", () => {
  // Only long orbits show a cycle, so the image is larger than in other tests.
  const size = { width: 960, height: 540 };
  for (let shape = 1; shape <= 12; shape++) {
    for (const seed of FAR_SEEDS.slice(0, 6)) {
      const hits = levelsOf({
        id: "clifford",
        ...size,
        seed,
        parameters: { shape },
      });
      const part = hits.filter((count) => count > 2).length / hits.length;
      assert.ok(part > 0.1, `shape ${shape}, seed ${seed}: ${part}`);
    }
  }
});

test("julia: no shape has a large flat area", () => {
  const size = { width: 320, height: 180 };
  for (let shape = 1; shape <= 12; shape++) {
    for (const seed of FAR_SEEDS) {
      const levels = levelsOf({
        id: "julia",
        ...size,
        seed,
        parameters: { shape },
      });
      const part = levels.filter((level) => level === 65535).length;
      const share = part / levels.length;
      assert.ok(share < 0.05, `shape ${shape}, seed ${seed}: ${share}`);
    }
  }
});

test.each<ModelId>(["clifford", "julia"])(
  "%s: all shapes are different",
  (id) => {
    const shapes = Array.from({ length: 12 }, (_, i) =>
      levelsOf({ id, width: 320, height: 180, parameters: { shape: i + 1 } }),
    );
    // A bright pixel is a pixel with many hits, or near the Julia set.
    const limit = id === "clifford" ? 2 : 40000;
    const isBright = shapes.map((levels) =>
      levels.map((level) => +(level > limit)),
    );
    for (const [i, one] of isBright.entries()) {
      for (const other of isBright.slice(i + 1)) {
        let [both, any] = [0, 0];
        for (const [pixel, bright] of one.entries()) {
          both += bright & other[pixel];
          any += bright | other[pixel];
        }
        assert.ok(both / any < 0.85, `shape ${i + 1}: ${both / any}`);
      }
    }
  },
);
