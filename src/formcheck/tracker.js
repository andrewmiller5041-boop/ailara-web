// Form Check: equipment tracking. Pure JS, no DOM, no dependencies.
//
// The body is tracked by the pose model. The BAR is tracked separately here,
// from the pixels, by finding the weight plate: seen from the side a plate is a
// large circle, its centre is the bar's position, and a standard full-size plate
// has a known diameter (450 mm), which gives real-world scale (metres, m/s) with
// no need to know the lifter's height.
//
// Method: gradient-based circular Hough transform on a region around the hands
// (or shoulders for a squat), then a tracker that keeps the lock on one circle.
// This is a coaching-grade estimate. Smartphone bar tracking is less valid than
// a dedicated velocity device (Puppyn and Brughelli, 2026), so the app presents
// it as feedback, not a lab measurement. Everything here is heuristic and every
// number is in config.js (TODO: validate on real clips).
//
// Dumbbells, kettlebells and bands have no plate to find. For those the app
// uses the grip point from the hand landmarks (see analysis.js).

import { THRESHOLDS as T } from "./config.js";

const TK = T.tracker;

/** RGBA ImageData.data -> 8-bit luma. */
export function toGray(rgba, pixels) {
  const g = new Uint8ClampedArray(pixels);
  for (let i = 0, j = 0; i < pixels; i++, j += 4) g[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  return g;
}

/**
 * Find the strongest circle in a grayscale image.
 * gray: Uint8Array|Uint8ClampedArray (w*h). opts: { rMin, rMax, hint?: {x,y,maxDist} }.
 * Returns { x, y, r, score } (pixels in this image; score 0..1 is the fraction of
 * the circumference supported by edges) or null.
 */
export function findCircle(gray, w, h, { rMin, rMax, hint } = {}) {
  rMin = Math.max(4, Math.floor(rMin)); rMax = Math.floor(rMax);
  if (rMax <= rMin || w < 2 * rMin + 4 || h < 2 * rMin + 4) return null;

  gray = blur3(gray, w, h); // cleaner gradient directions (aliased edges otherwise miss the centre by a few px)

  // Sobel gradient on interior pixels
  const gx = new Int16Array(w * h), gy = new Int16Array(w * h), mag = new Uint16Array(w * h);
  const hist = new Uint32Array(256);
  let nInterior = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const a = gray[i - w - 1], b = gray[i - w], c = gray[i - w + 1], d = gray[i - 1], f = gray[i + 1], g = gray[i + w - 1], hh = gray[i + w], k = gray[i + w + 1];
      const sx = c + 2 * f + k - a - 2 * d - g;
      const sy = g + 2 * hh + k - a - 2 * b - c;
      gx[i] = sx; gy[i] = sy;
      const m = Math.abs(sx) + Math.abs(sy);
      mag[i] = m;
      hist[Math.min(255, m >> 3)]++;
      nInterior++;
    }
  }
  // keep roughly the strongest edge pixels, but never below an absolute floor
  let acc = 0, cut = 0;
  for (let b = 255; b >= 0; b--) { acc += hist[b]; if (acc >= nInterior * TK.edgeKeepFraction) { cut = b << 3; break; } }
  const thr = Math.max(TK.minGradient, cut);

  const ex = [], ey = [], eux = [], euy = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (mag[i] < thr) continue;
      const n = Math.hypot(gx[i], gy[i]);
      ex.push(x); ey.push(y); eux.push(gx[i] / n); euy.push(gy[i] / n);
    }
  }
  if (ex.length < 30) return null;

  // vote for centres along the gradient direction, for every radius, both signs
  const votes = new Uint16Array(w * h);
  const step = Math.max(1, Math.round((rMax - rMin) / 40));
  for (let e = 0; e < ex.length; e++) {
    const ux = eux[e], uy = euy[e];
    for (let r = rMin; r <= rMax; r += step) {
      for (let sgn = -1; sgn <= 1; sgn += 2) {
        const cx = Math.round(ex[e] + sgn * ux * r), cy = Math.round(ey[e] + sgn * uy * r);
        if (cx >= 0 && cx < w && cy >= 0 && cy < h) votes[cy * w + cx]++;
      }
    }
  }

  // best 3x3-summed cell, optionally limited to the hint area
  let best = -1, bx = 0, by = 0;
  const x0 = hint ? Math.max(1, Math.floor(hint.x - hint.maxDist)) : 1, x1 = hint ? Math.min(w - 2, Math.ceil(hint.x + hint.maxDist)) : w - 2;
  const y0 = hint ? Math.max(1, Math.floor(hint.y - hint.maxDist)) : 1, y1 = hint ? Math.min(h - 2, Math.ceil(hint.y + hint.maxDist)) : h - 2;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      const s = votes[i - w - 1] + votes[i - w] + votes[i - w + 1] + votes[i - 1] + votes[i] + votes[i + 1] + votes[i + w - 1] + votes[i + w] + votes[i + w + 1];
      if (s > best) { best = s; bx = x; by = y; }
    }
  }
  if (best <= 0) return null;

  // refine the centre as the vote-weighted mean of the 5x5 neighbourhood
  let sw = 0, sx = 0, sy = 0;
  for (let y = Math.max(0, by - 2); y <= Math.min(h - 1, by + 2); y++) for (let x = Math.max(0, bx - 2); x <= Math.min(w - 1, bx + 2); x++) { const v = votes[y * w + x]; sw += v; sx += v * x; sy += v * y; }
  const cx = sx / sw, cy = sy / sw;

  // radius = peak of the radial histogram of edge pixels whose gradient points along the radius
  const bins = new Float32Array(rMax + 3);
  for (let e = 0; e < ex.length; e++) {
    const dx = ex[e] - cx, dy = ey[e] - cy, d = Math.hypot(dx, dy);
    if (d < rMin - 1 || d > rMax + 1) continue;
    if (Math.abs((dx * eux[e] + dy * euy[e]) / d) < TK.radialAlign) continue;
    bins[Math.round(d)]++;
  }
  let rBest = rMin, vBest = -1;
  for (let r = rMin; r <= rMax; r++) { const v = bins[r - 1] + bins[r] + bins[r + 1]; if (v > vBest) { vBest = v; rBest = r; } }
  const score = Math.min(1, vBest / (2 * Math.PI * rBest));

  // refine centre and radius with a least-squares circle fit to the edge pixels near the circle
  let fx = cx, fy = cy, fr = rBest;
  for (let it = 0; it < 3; it++) {
    const pts = [];
    for (let e = 0; e < ex.length; e++) {
      const dx = ex[e] - fx, dy = ey[e] - fy, d = Math.hypot(dx, dy);
      if (Math.abs(d - fr) <= 3 && Math.abs((dx * eux[e] + dy * euy[e]) / d) >= TK.radialAlign) pts.push([ex[e], ey[e]]);
    }
    const fit = pts.length >= 12 ? fitCircle(pts) : null;
    if (!fit || Math.hypot(fit.x - fx, fit.y - fy) > fr * 0.25) break;
    fx = fit.x; fy = fit.y; fr = fit.r;
  }
  return { x: fx, y: fy, r: fr, score };
}

/** 3x3 box blur (edge pixels copied). */
function blur3(g, w, h) {
  const out = new Uint8ClampedArray(g.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { out[i] = g[i]; continue; }
    out[i] = (g[i - w - 1] + g[i - w] + g[i - w + 1] + g[i - 1] + g[i] + g[i + 1] + g[i + w - 1] + g[i + w] + g[i + w + 1]) / 9;
  }
  return out;
}

/** Algebraic (Kasa) least-squares circle fit: minimise sum (x^2 + y^2 + D x + E y + F)^2. */
function fitCircle(pts) {
  let mx = 0, my = 0;
  for (const [x, y] of pts) { mx += x; my += y; }
  mx /= pts.length; my /= pts.length;
  let suu = 0, suv = 0, svv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
  for (const [x, y] of pts) {
    const u = x - mx, v = y - my;
    suu += u * u; suv += u * v; svv += v * v; suuu += u * u * u; svvv += v * v * v; suvv += u * v * v; svuu += v * u * u;
  }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-9) return null;
  const a = (suuu + suvv) / 2, b = (svvv + svuu) / 2;
  const uc = (a * svv - b * suv) / det, vc = (b * suu - a * suv) / det;
  const r = Math.sqrt(uc * uc + vc * vc + (suu + svv) / pts.length);
  return { x: uc + mx, y: vc + my, r };
}

/**
 * Keeps the lock on one plate across frames. Call update() per frame with the
 * cropped grayscale image and where to look. Positions are in the crop's pixels.
 */
export function createPlateTracker() {
  let last = null; // { x, y, r } in the SAME coordinate frame the caller uses (canvas px)
  let misses = 0;
  return {
    /**
     * crop: { gray, w, h, ox, oy } (ox,oy = crop origin in canvas px).
     * look: { x, y, rMin, rMax } hint centre (canvas px) and radius range.
     * Returns { x, y, r, score } in CANVAS px, or null.
     */
    update(crop, look) {
      const locked = last && misses < TK.maxMisses;
      const rMin = locked ? last.r * (1 - TK.radiusSlack) : look.rMin;
      const rMax = locked ? last.r * (1 + TK.radiusSlack) : look.rMax;
      const cx = (locked ? last.x : look.x) - crop.ox, cy = (locked ? last.y : look.y) - crop.oy;
      const maxDist = locked ? Math.max(8, last.r * TK.followRadius) : Math.max(look.rMax * TK.searchRadius, 12);
      const c = findCircle(crop.gray, crop.w, crop.h, { rMin, rMax, hint: { x: cx, y: cy, maxDist } });
      if (!c || c.score < TK.minScore) { misses++; return null; }
      const out = { x: c.x + crop.ox, y: c.y + crop.oy, r: c.r, score: c.score };
      // smooth radius (a plate does not change size), keep position raw
      last = { x: out.x, y: out.y, r: last && locked ? 0.7 * last.r + 0.3 * out.r : out.r };
      misses = 0;
      return { ...out, r: last.r };
    },
    reset() { last = null; misses = 0; },
  };
}

/**
 * Turn per-frame detections into a clean bar series. dets: [{x,y,r,score}|null]
 * normalised to the image (x/width, y/height, r/height). Returns null if the
 * plate was not tracked well enough, else { x, y, rMedian, coverage } with gaps
 * filled and light smoothing applied by the caller's helpers.
 */
export function summarizeDetections(dets) {
  const good = dets.filter(Boolean);
  const coverage = dets.length ? good.length / dets.length : 0;
  if (coverage < TK.minCoverage) return { ok: false, coverage };
  const rs = good.map((d) => d.r).sort((a, b) => a - b);
  const rMedian = rs[rs.length >> 1];
  const spread = (rs[Math.floor(rs.length * 0.9)] - rs[Math.floor(rs.length * 0.1)]) / rMedian;
  if (spread > TK.maxRadiusSpread) return { ok: false, coverage, reason: "unstable-radius" };
  return { ok: true, coverage, rMedian };
}
