// Tests for the rules of First Light. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import * as L from "../src/logic.js";

const stand = (lane, y = 0) => ({ x: L.LANES[lane], y, sliding: false });
const slide = lane => ({ x: L.LANES[lane], y: 0, sliding: true });

test("a low bar is cleared by jumping, not by running or sliding", () => {
  const bar = { lane: 1, kind: "low", z: 0 };
  assert.ok(L.hits(stand(1), bar));
  assert.ok(L.hits(slide(1), bar));
  assert.ok(!L.hits(stand(1, 0.9), bar));
});

test("a high beam is cleared by sliding, not by running or jumping", () => {
  const beam = { lane: 1, kind: "high", z: 0 };
  assert.ok(L.hits(stand(1), beam));
  assert.ok(L.hits(stand(1, 1.0), beam));
  assert.ok(!L.hits(slide(1), beam));
});

test("a wall can only be avoided by changing lanes", () => {
  const wall = { lane: 1, kind: "wall", z: 0 };
  assert.ok(L.hits(stand(1), wall) && L.hits(slide(1), wall) && L.hits(stand(1, 1.2), wall));
  assert.ok(!L.hits(stand(0), wall) && !L.hits(stand(2), wall));
});

test("barriers far ahead or behind don't touch the runner", () => {
  assert.ok(!L.hits(stand(1), { lane: 1, kind: "wall", z: -3 }));
  assert.ok(!L.hits(stand(1), { lane: 1, kind: "low", z: 2 }));
});

test("a jump is high enough and long enough to clear a low bar", () => {
  const peak = L.RUN.jumpSpeed ** 2 / (2 * L.RUN.gravity);
  assert.ok(peak > L.KINDS.low.y1 + 0.3, `peak ${peak.toFixed(2)} m`);
  const above = 2 * Math.sqrt(L.RUN.jumpSpeed ** 2 - 2 * L.RUN.gravity * L.KINDS.low.y1) / L.RUN.gravity; // seconds above the bar
  assert.ok(above * L.speedAt(0) > L.KINDS.low.depth + 1, `clears ${(above * L.speedAt(0)).toFixed(1)} m at the start`);
  assert.ok(L.RUN.slideHeight < L.KINDS.high.y0);
});

test("every row of the course leaves a way through", () => {
  const rand = L.rng(42);
  for (let i = 0; i < 5000; i++) {
    const row = L.makeRow(rand, (i % 100) / 100);
    assert.ok(L.passable(row), `row ${i}`);
    assert.ok(row.obstacles.length >= 1 && row.obstacles.length <= 2);
    assert.equal(new Set(row.obstacles.map(o => o.lane)).size, row.obstacles.length, "one barrier per lane");
  }
});

test("early rows always keep a lane completely clear", () => {
  const rand = L.rng(7);
  for (let i = 0; i < 2000; i++) assert.ok(L.makeRow(rand, 0.2).obstacles.length < 3);
});

test("shards are collected only when the runner is level with them", () => {
  assert.ok(L.collects(stand(0), { lane: 0, y: 1, z: 0.2 }));
  assert.ok(!L.collects(stand(1), { lane: 0, y: 1, z: 0 }));
  assert.ok(!L.collects(stand(0), { lane: 0, y: 1, z: -3 }));
  assert.ok(L.collects(stand(0, 1.2), { lane: 0, y: 2.3, z: 0 }));
  assert.ok(!L.collects(slide(0), { lane: 0, y: 2.3, z: 0 }));
});

test("speed and drain grow with distance and stop at their caps", () => {
  assert.equal(L.speedAt(0), 14); assert.equal(L.speedAt(1e6), 34);
  assert.ok(L.speedAt(500) > L.speedAt(100));
  assert.equal(L.drainAt(0), 3); assert.equal(L.drainAt(1e6), 7);
  assert.equal(L.difficultyAt(0), 0); assert.equal(L.difficultyAt(1e6), 1);
});

test("the same seed builds the same course", () => {
  const a = L.rng(99), b = L.rng(99);
  for (let i = 0; i < 50; i++) assert.deepEqual(L.makeRow(a, 0.5), L.makeRow(b, 0.5));
});
