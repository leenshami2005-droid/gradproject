import assert from "node:assert/strict";
import test from "node:test";
import { pageAt, destination, mapProgress } from "../src/features/sos/utils/wheel.js";
test("map follows the bounded carousel and wraps only for the personal wheel", () => {
  assert.equal(mapProgress(-0.25, 3, false), 0);
  assert.equal(mapProgress(4, 3, false), 2);
  assert.equal(mapProgress(-0.25, 3, true), 2.75);
  assert.equal(mapProgress(4, 3, true), 1);
  for (const looping of [true, false]) {
    assert.equal(mapProgress(1.5, 3, looping), 1.5);
    assert.equal(mapProgress(4, 0, looping), 0);
  }
});
test("wheel loops both ways with one step per RTL swipe", () => {
  assert.equal(pageAt(destination(2, 2.8, 0), 3), 0);
  assert.equal(pageAt(destination(0, -0.55, 0), 3), 2);
  assert.equal(destination(1, 1.1, 0), 1);
  assert.equal(destination(-1, -0.9, 1), 0);
  assert.equal(pageAt(-23, 1), 0);
  assert.equal(pageAt(0, 0), 0);
});
