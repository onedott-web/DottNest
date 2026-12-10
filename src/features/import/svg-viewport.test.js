import test from "node:test";
import assert from "node:assert/strict";
import { resolveSvgViewport } from "./svg-viewport.js";

test("uses CSS pixels to size SVGs that omit physical dimensions", () => {
  const { width, height, scaleX } = resolveSvgViewport(null, null, "0 0 96 48");
  assert.equal(width.valueMm, 25.4);
  assert.equal(height.valueMm, 12.7);
  assert.equal(scaleX, 25.4 / 96);
});

test("derives an omitted viewBox from physical width and height", () => {
  const { viewBox, width, height } = resolveSvgViewport("25.4mm", "12.7mm", null);
  assert.deepEqual(viewBox, [0, 0, 96, 48]);
  assert.equal(width.valueMm, 25.4);
  assert.equal(height.valueMm, 12.7);
});

test("derives one omitted physical dimension from viewBox aspect ratio", () => {
  const { width, height } = resolveSvgViewport("100mm", null, "0 0 200 100");
  assert.equal(width.valueMm, 100);
  assert.equal(height.valueMm, 50);
});

test("rejects missing scale information and distorted dimensions", () => {
  assert.throws(() => resolveSvgViewport(null, null, null), /needs a valid viewBox/);
  assert.throws(() => resolveSvgViewport("100mm", "20mm", "0 0 100 50"), /distort the viewBox/);
});
