import test from "node:test";
import assert from "node:assert/strict";
import { isSimplePolygon, polygonArea, pointInPolygon, polygonsIntersect } from "./polygon.js";

const square = (x, y, size) => [
  { x, y }, { x: x + size, y }, { x: x + size, y: y + size }, { x, y: y + size },
];

test("polygon area and containment work for a simple contour", () => {
  assert.equal(polygonArea(square(0, 0, 10)), 100);
  assert.equal(pointInPolygon({ x: 5, y: 5 }, square(0, 0, 10)), true);
  assert.equal(pointInPolygon({ x: 15, y: 5 }, square(0, 0, 10)), false);
});

test("polygon intersection detects crossing and permits separated polygons", () => {
  assert.equal(polygonsIntersect(square(0, 0, 10), square(9, 9, 10)), true);
  assert.equal(polygonsIntersect(square(0, 0, 10), square(11, 0, 10)), false);
});

test("self-intersecting contours are rejected", () => {
  assert.equal(isSimplePolygon(square(0, 0, 10)), true);
  assert.equal(isSimplePolygon([
    { x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 },
  ]), false);
});
