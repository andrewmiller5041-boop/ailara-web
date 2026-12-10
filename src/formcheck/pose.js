// Form Check — on-device pose extraction with MediaPipe Pose Landmarker.
// The video is decoded in this browser and never uploaded. This module is only
// loaded (lazily) when the user opens Form Check.

import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

export const WASM_BASE = "/mediapipe/wasm";
export const MODEL_URL = "/mediapipe/models/pose_landmarker_full.task";
export const MAX_SECONDS = 60;
export const MAX_FRAMES = 600;

let landmarkerPromise = null;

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
 * frames = [{ t, lm: [{x,y,v}*33] | null }]. Rejects with Error("cancelled") if aborted.
 */
export async function extractFrames(video, { onProgress, signal } = {}) {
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

  const frames = [];
  let lastTs = -1;
  for (let i = 0; i < count; i++) {
    if (signal?.aborted) throw new Error("cancelled");
    const t = Math.min(duration - 0.05, i / fps);
    await seekTo(video, t);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    // detectForVideo needs strictly increasing timestamps
    const ts = Math.max(lastTs + 1, Math.round(t * 1000));
    lastTs = ts;
    let lm = null;
    try {
      const res = landmarker.detectForVideo(canvas, ts);
      const p = res.landmarks?.[0];
      if (p) lm = p.map((q) => ({ x: q.x, y: q.y, v: q.visibility ?? 1 }));
    } catch {
      lm = null;
    }
    frames.push({ t, lm });
    onProgress?.((i + 1) / count);
    if (i % 2 === 0) await tick(); // keep the UI responsive
  }
  return { frames, aspect, duration, fps };
}
