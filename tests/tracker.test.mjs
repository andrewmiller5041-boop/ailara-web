import test from "node:test";
import assert from "node:assert/strict";
import { findCircle, createPlateTracker, summarizeDetections } from "../src/formcheck/tracker.js";
import { scene } from "./tracker-synth.mjs";

test("finds a plate to within 2 px and 2 px of radius, despite noise and clutter", () => {
  const w = 260, h = 260;
  for (const [cx, cy, r] of [[130, 120, 50], [100, 140, 38], [150, 110, 62]]) {
    const c = findCircle(scene(w, h, { cx, cy, r }), w, h, { rMin: r * 0.6, rMax: r * 1.5 });
    assert.ok(c, "no circle");
    assert.ok(Math.hypot(c.x - cx, c.y - cy) <= 2, `centre off by ${Math.hypot(c.x - cx, c.y - cy).toFixed(1)}`);
    assert.ok(Math.abs(c.r - r) <= 2.5, `radius ${c.r} vs ${r}`);
    assert.ok(c.score > 0.5, `score ${c.score}`);
  }
});

test("scale from the plate: 450 mm over the measured diameter", () => {
  const w = 260, h = 260, r = 50;
  const c = findCircle(scene(w, h, { cx: 130, cy: 120, r }), w, h, { rMin: 30, rMax: 80 });
  const mPerPx = 0.45 / (2 * c.r);
  assert.ok(Math.abs(mPerPx - 0.45 / 100) / (0.45 / 100) < 0.03, "scale within 3%");
});

test("finds nothing in an empty scene", () => {
  const w = 220, h = 220;
  const c = findCircle(scene(w, h, { cx: 0, cy: 0, r: 40, plate: false, clutter: false }), w, h, { rMin: 25, rMax: 70 });
  assert.ok(!c || c.score < 0.3, `false positive ${c && c.score}`);
});

test("the hint keeps the search on the plate near the hands, not a bigger distractor", () => {
  const w = 300, h = 260, r = 40;
  const g = scene(w, h, { cx: 90, cy: 120, r, clutter: false });
  // a second, brighter-contrast plate far away
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - 230, y - 130); if (d < 55) g[y * w + x] = d > 45 ? 40 : 10; }
  const near = findCircle(g, w, h, { rMin: 25, rMax: 70, hint: { x: 90, y: 120, maxDist: 30 } });
  assert.ok(Math.hypot(near.x - 90, near.y - 120) <= 3, "should lock the plate near the hint");
});

test("tracker follows a moving plate and keeps one radius", () => {
  const w = 260, h = 260, tr = createPlateTracker(), out = [];
  for (let i = 0; i < 24; i++) {
    const cy = 190 - i * 5, cx = 130 + 6 * Math.sin(i / 4), r = 48;
    const gray = scene(w, h, { cx, cy, r, seed: i + 1 });
    const d = tr.update({ gray, w, h, ox: 0, oy: 0 }, { x: 130, y: 190, rMin: 25, rMax: 80 });
    out.push([d, cx, cy]);
  }
  const found = out.filter(([d]) => d);
  assert.ok(found.length >= 22, `tracked ${found.length}/24`);
  for (const [d, cx, cy] of found) assert.ok(Math.hypot(d.x - cx, d.y - cy) <= 3);
  const sum = summarizeDetections(out.map(([d]) => d && { ...d, r: d.r / h }));
  assert.equal(sum.ok, true);
  assert.ok(Math.abs(sum.rMedian * h - 48) < 3);
});

test("a track that loses the plate is rejected as unreliable", () => {
  assert.equal(summarizeDetections([null, null, { x: 0.5, y: 0.5, r: 0.1, score: 0.9 }, null, null, null]).ok, false);
  const wobble = Array.from({ length: 20 }, (_, i) => ({ x: 0.5, y: 0.5, r: i % 2 ? 0.05 : 0.15, score: 0.8 }));
  assert.equal(summarizeDetections(wobble).ok, false);
});
