import test from "node:test";
import assert from "node:assert/strict";
import { applySvgTransform, parseSvgTransform } from "./svg-transform.js";

test("parses SVG translation, scale and rotation transforms", () => {
  const matrix = parseSvgTransform("translate(10 5) rotate(90) scale(2)");
  const point = applySvgTransform({ x: 1, y: 0 }, matrix);
  assert.ok(Math.abs(point.x - 10) < 1e-10);
  assert.ok(Math.abs(point.y - 7) < 1e-10);
});

test("rejects malformed and unsupported transform operations", () => {
  assert.throws(() => parseSvgTransform("matrix(1, 0, 0)"), /malformed/);
  assert.throws(() => parseSvgTransform("perspective(2)"), /unsupported/i);
});

test("handles null and empty transform attributes as identity", () => {
  assert.deepEqual(parseSvgTransform(null), [1, 0, 0, 1, 0, 0]);
  assert.deepEqual(parseSvgTransform(""), [1, 0, 0, 1, 0, 0]);
});
