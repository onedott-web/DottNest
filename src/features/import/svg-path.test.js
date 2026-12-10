import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { flattenSvgPath } from "./svg-path.js";
import { flattenSvgPathContours } from "./svg-path.js";

test("flattens absolute and relative cubic paths without repeating the close vertex", () => {
  const points = flattenSvgPath("M0 0 C0 10 10 10 10 0 L10 -10 L0 -10 z", 0.1);
  assert.ok(points.length > 5);
  assert.deepEqual(points[0], { x: 0, y: 0 });
  assert.notDeepEqual(points.at(-1), points[0]);
});

test("supports smooth cubic and quadratic SVG commands", () => {
  const cubic = flattenSvgPath("M0 0 C2 0 4 2 6 2 S10 4 12 0 Z");
  const quadratic = flattenSvgPath("M0 0 Q5 10 10 0 T20 0 Z");
  assert.ok(cubic.length > 4);
  assert.ok(quadratic.length > 4);
  assert.equal(cubic.at(-1).x, 12);
  assert.equal(quadratic.at(-1).x, 20);
});

test("reads scientific notation as coordinates instead of path commands", () => {
  const points = flattenSvgPath("M1e-3 0 L1e1 0 L10 10 Z");
  assert.equal(points[0].x, 0.001);
  assert.equal(points[1].x, 10);
});

test("flattens elliptical arcs and rejects invalid tolerances", () => {
  const arc = flattenSvgPath("M0 0 A5 5 0 0 1 10 0 L0 0 Z", 0.05);
  assert.ok(arc.length > 5);
  assert.throws(() => flattenSvgPath("M0 0 L1 1 Z", 0), /tolerance must be positive/);
});

test("splits multiple closed subpaths from a single SVG path", async () => {
  const contours = flattenSvgPathContours("M0 0 L10 0 L10 10 Z M2 2 L2 4 L4 4 Z");
  assert.equal(contours.length, 2);
  assert.equal(contours[0].length, 3);
  assert.equal(contours[1].length, 3);
});

test("parses the repository SVG that previously lacked physical dimensions", () => {
  for (const name of ["file.svg", "next.svg"]) {
    const source = readFileSync(new URL(`../../../public/${name}`, import.meta.url), "utf8");
    const paths = [...source.matchAll(/<path\b[^>]*\bd="([^"]*)"/g)];
    assert.ok(paths.length, `${name} should contain paths`);
    const contours = paths.flatMap(([, path]) => flattenSvgPathContours(path));
    assert.ok(contours.length > 1);
    assert.ok(contours.every((contour) => contour.length >= 3));
  }
});
