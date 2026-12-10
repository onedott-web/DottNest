import test from "node:test";
import assert from "node:assert/strict";
import { nestPolygons } from "./engine.js";

const rectangle = (id, x, y, width, height) => ({ id, included: true, quantity: 1,
  points: [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }] });

test("polygon nesting returns placements satisfying the requested gap", () => {
  const result = nestPolygons([rectangle("a", 0, 0, 20, 10), rectangle("b", 0, 0, 20, 10)],
    { widthMm: 50, heightMm: 30, marginMm: 2 }, { gapMm: 2, stepMm: 1 });
  assert.equal(result.placements.length, 2);
  assert.equal(result.validation.passed, true);
  assert.equal(result.search.optimal, false);
});

test("oversized parts remain explicitly unplaced", () => {
  const result = nestPolygons([rectangle("large", 0, 0, 40, 40)],
    { widthMm: 20, heightMm: 20, marginMm: 0 });
  assert.equal(result.placements.length, 0);
  assert.equal(result.unplaced[0].instanceId, "large:1");
});

test("requested quantities expand into distinct required instances", () => {
  const result = nestPolygons([{
    ...rectangle("duplicate", 0, 0, 8, 8),
    quantity: 2,
  }], { widthMm: 30, heightMm: 15, marginMm: 1 }, { gapMm: 1, stepMm: 1 });
  assert.deepEqual(result.placements.map((item) => item.instanceId), ["duplicate:1", "duplicate:2"]);
  assert.equal(result.unplaced.length, 0);
});
