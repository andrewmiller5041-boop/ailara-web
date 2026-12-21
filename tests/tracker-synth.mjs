// Synthetic side-on plate images for testing src/formcheck/tracker.js.
export function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** A side-on plate: dark disc with a lighter rim ring, a bar sleeve crossing it, noise, and clutter. */
export function scene(w, h, { cx, cy, r, noise = 8, seed = 1, clutter = true, plate = true }) {
  const rnd = rng(seed), g = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 175 + 10 * Math.sin(x / 23) + 8 * Math.cos(y / 31); // soft background
    if (clutter) {
      if (Math.hypot(x - w * 0.15, y - h * 0.82) < r * 0.4) v = 60;           // small distractor disc
      if (y > h * 0.9) v = 120;                                               // floor edge
      if (Math.abs(x - w * 0.8) < 3) v = 100;                                  // a vertical rack post
    }
    if (plate) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < r) v = d > r * 0.82 ? 70 : 28;                                   // rim ring then dark face
      if (d < r * 0.12) v = 160;                                               // hub
      if (d < r * 1.4 && Math.abs(y - cy) < 3 && d >= r) v = 130;              // bar sleeve
    }
    g[y * w + x] = Math.max(0, Math.min(255, v + (rnd() - 0.5) * 2 * noise));
  }
  return g;
}

