// Form Check: on-device pose extraction with MediaPipe Pose Landmarker.
// The video is decoded in this browser and never uploaded. This module is only
// loaded (lazily) when the user opens Form Check.
import { createPlateTracker, toGray } from "./tracker.js";
import { THRESHOLDS as T } from "./config.js";
import { LM } from "./geometry.js";

import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

export const WASM_BASE = "/mediapipe/wasm";
export const MODEL_URL = "/mediapipe/models/pose_landmarker_full.task";
export const MAX_SECONDS = 60;
export const MAX_FRAMES = 600;

let landmarkerPromise = null;
// The landmarker is shared between clips and VIDEO mode needs strictly increasing timestamps,
// so the clock must keep running across clips. Restarting at 0 made every clip after the
// first in a session return no pose at all.
let clockMs = 0;

/** Load (once) the Pose Landmarker. Tries the GPU delegate, falls back to CPU. */
export function loadLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const fileset = await FilesetResolver.forVisionTasks(WASM_BASE);
      const make = (delegate) =>
        PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      try {
        return await make("GPU");
      } catch {
        return await make("CPU");
      }
    })().catch((e) => {
      landmarkerPromise = null; // allow retry
      throw e;
    });
  }
  return landmarkerPromise;
}

/** Open a File as a <video> and wait for metadata. Resolves { video, url }. */
export function openVideo(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const fail = (msg) => { URL.revokeObjectURL(url); reject(new Error(msg)); };
    video.onloadedmetadata = () => {
      if (!video.videoWidth || !Number.isFinite(video.duration)) return fail("We couldn't read that video. Try recording it again, or use an MP4.");
      resolve({ video, url });
    };
    video.onerror = () => fail("We couldn't read that video. Try recording it again, or use an MP4.");
    video.src = url;
  });
}

const seekTo = (video, t) =>
  new Promise((resolve) => {
    let done = false;
    const finish = () => { if (done) return; done = true; video.removeEventListener("seeked", finish); clearTimeout(timer); resolve(); };
    const timer = setTimeout(finish, 4000); // never hang on a stuck seek
    video.addEventListener("seeked", finish);
    video.currentTime = t;
  });

const tick = () => new Promise((r) => setTimeout(r, 0));

/**
 * Run pose detection across the clip. Returns { frames, aspect, duration, fps }.
 * frames = [{ t, lm: [{x,y,v}*33] | null, wl: [{x,y,z,v}*33] | null, luma, bar }]. wl are the model's
 * 3D "world" landmarks in metres; they are recorded for testing and not used by any check yet. luma is the frame's mean
 * brightness (0..255). bar is the tracked plate { x, y, r, s } in image units
 * (x/width, y/height, r/height, score) or null, only when opts.equipment is
 * "barbell". opts.barJoint ("wrist" or "shoulder") says where to look for it.
 * Rejects with Error("cancelled") if aborted.
 */
export async function extractFrames(video, { onProgress, signal, equipment = "barbell", barJoint = "wrist" } = {}) {
  const duration = video.duration;
  if (duration > MAX_SECONDS + 0.5) throw new Error(`Clips can be up to ${MAX_SECONDS} seconds. Trim yours and try again.`);
  if (duration < 1.5) throw new Error("That clip is too short. Record at least one full rep.");

  const landmarker = await loadLandmarker();
  const fps = Math.min(20, Math.max(8, MAX_FRAMES / duration));
  const count = Math.max(2, Math.floor(duration * fps));
  const aspect = video.videoWidth / video.videoHeight;

  // Downscale for speed; the model resizes internally anyway.
  const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: false });

  // tiny canvas for the brightness reading, and a crop canvas for the plate finder
  const lumaCanvas = document.createElement("canvas");
  lumaCanvas.width = lumaCanvas.height = 16;
  const lumaCtx = lumaCanvas.getContext("2d", { willReadFrequently: true });
  const meanLuma = () => {
    try {
      lumaCtx.drawImage(canvas, 0, 0, 16, 16);
      const d = lumaCtx.getImageData(0, 0, 16, 16).data;
      let sum = 0;
      for (let k = 0; k < d.length; k += 4) sum += 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
      return sum / 256;
    } catch { return null; }
  };
  const cropCanvas = document.createElement("canvas");
  const cropCtx = cropCanvas.getContext("2d", { willReadFrequently: true });
  const tracker = equipment === "barbell" ? createPlateTracker() : null;
  const TK = T.tracker;

  /** Look for the plate around the bar joint. Returns { x, y, r, s } normalised to the image, or null. */
  const findPlate = (lm) => {
    if (!tracker || !lm) return null;
    const pick = (name) => {
      const a = lm[LM.L[name]], b = lm[LM.R[name]];
      return (a?.v ?? 0) >= (b?.v ?? 0) ? a : b;
    };
    const j = pick(barJoint), sh = pick("shoulder"), hp = pick("hip");
    if (!j || !sh || !hp || (j.v ?? 0) < T.pipeline.minVisibility) return null;
    const Wc = canvas.width, Hc = canvas.height;
    const torso = Math.hypot((sh.x - hp.x) * Wc, (sh.y - hp.y) * Hc);
    if (!(torso > 20)) return null;
    const rMin = torso * TK.plateRadiusTorso[0], rMax = torso * TK.plateRadiusTorso[1];
    const half = Math.round(rMax * TK.cropScale);
    const cx = j.x * Wc, cy = j.y * Hc;
    const ox = Math.max(0, Math.round(cx - half)), oy = Math.max(0, Math.round(cy - half));
    const cw = Math.min(Wc - ox, half * 2), ch = Math.min(Hc - oy, half * 2);
    if (cw < rMin * 2 + 8 || ch < rMin * 2 + 8) return null;
    cropCanvas.width = cw; cropCanvas.height = ch;
    cropCtx.drawImage(canvas, ox, oy, cw, ch, 0, 0, cw, ch);
    let gray;
    try { gray = toGray(cropCtx.getImageData(0, 0, cw, ch).data, cw * ch); } catch { return null; }
    const d = tracker.update({ gray, w: cw, h: ch, ox, oy }, { x: cx, y: cy, rMin, rMax });
    return d ? { x: d.x / Wc, y: d.y / Hc, r: d.r / Hc, s: d.score } : null;
  };

  const frames = [];
  const base = clockMs;
  let lastTs = base - 1;
  for (let i = 0; i < count; i++) {
    if (signal?.aborted) throw new Error("cancelled");
    const t = Math.min(duration - 0.05, i / fps);
    await seekTo(video, t);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    // detectForVideo needs strictly increasing timestamps
    const ts = Math.max(lastTs + 1, base + Math.round(t * 1000));
    lastTs = ts;
    clockMs = ts + 1000; // advance every frame so a cancelled or failed clip can't leave the clock behind
    let lm = null, wl = null;
    try {
      const res = landmarker.detectForVideo(canvas, ts);
      const p = res.landmarks?.[0];
      if (p) lm = p.map((q) => ({ x: q.x, y: q.y, v: q.visibility ?? 1 }));
      const w = res.worldLandmarks?.[0]; // metres, origin at the hips, not tied to the image
      if (p && w) wl = w.map((q) => ({ x: q.x, y: q.y, z: q.z, v: q.visibility ?? 1 }));
    } catch {
      lm = null; wl = null;
    }
    frames.push({ t, lm, wl, luma: meanLuma(), bar: findPlate(lm) });
    onProgress?.((i + 1) / count);
    if (i % 2 === 0) await tick(); // keep the UI responsive
  }
  return { frames, aspect, duration, fps };
}
