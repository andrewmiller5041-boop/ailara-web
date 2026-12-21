// Form Check: video quality gate. Pure functions, no DOM.
//
// The FitAQA benchmark (arXiv 2608.08736) tags videos whose conditions make form
// hard to judge: incomplete subject visibility and poor lighting. We check
// those two, plus framing, how large the lifter is, and whether the camera is
// really side-on or front-on. Every limit lives in config.js (TODO: validate).
//
// Tags have a level: "warn" (results are shown, with a caution) or "fail"
// (we cannot analyse the clip). Messages are plain language and say what to do.

import { THRESHOLDS as T } from "./config.js";
import { LM, median, isNum } from "./geometry.js";

const Q = T.quality;

/**
 * Assess a clip. `frames` = [{ t, lm, luma? }], `s` = the series from
 * buildSeries/buildFrontSeries (needs coverage, torso, aspect, and j.ankle).
 * Returns { tags: [{ id, level, message }], blocking: boolean }.
 */
export function assessQuality(frames, s, view) {
  const tags = [];
  const add = (id, level, message) => tags.push({ id, level, message });

  // subject visibility
  if (s.coverage < T.pipeline.minCoverage) {
    add("visibility", "fail", `We couldn't see your whole body for most of the clip. Film from the ${view === "front" ? "front or back" : "side"}, with your full body in frame and good lighting.`);
  } else if (s.coverage < Q.visibilityWarn) {
    add("visibility", "warn", `Part of your body was hidden or out of frame for ${Math.round((1 - s.coverage) * 100)}% of the clip. Results may miss things. Step back so your whole body stays in view.`);
  }

  // size in frame
  if (!isNum(s.torso) || s.torso < T.pipeline.minTorso) {
    add("size", "fail", "You look too small in the frame. Move the camera closer so your whole body fills most of the picture.");
  } else if (s.torso < Q.torsoWarn) {
    add("size", "warn", "You look small in the frame, which makes the measurements less precise. Move the camera a little closer.");
  }

  // lighting (mean brightness per frame, measured on the device while extracting)
  const lumas = frames.map((f) => f.luma).filter(isNum);
  if (lumas.length >= 5) {
    const m = median(lumas);
    if (m < Q.lumaBad) add("lighting", "warn", "The video is very dark, so tracking may be unreliable. Turn on more lights or film somewhere brighter.");
    else if (m < Q.lumaWarn) add("lighting", "warn", "The video is a bit dim. Brighter, even light will make tracking more reliable.");
  }

  // feet at the bottom edge of the frame
  const ankleY = isNum(s.torso) ? median(s.j.ankle.y) : NaN;
  if (isNum(ankleY) && ankleY > Q.feetEdgeY) {
    add("framing", "warn", "Your feet are at the very edge of the frame. Leave a little space below your feet so they stay in view.");
  }

  // camera angle: how far apart the two shoulders look relative to torso length
  if (isNum(s.torso) && s.torso > 0) {
    const gaps = [];
    for (const f of frames) {
      const a = f.lm?.[LM.L.shoulder], b = f.lm?.[LM.R.shoulder];
      if (a && b) gaps.push((Math.abs(a.x - b.x) * (s.aspect || 1)) / s.torso);
    }
    if (gaps.length >= 5) {
      const g = median(gaps);
      if (view === "side" && g > Q.sideOnShoulderGap) {
        add("angle", "warn", "The camera doesn't look fully side-on, so angles and bar path may be off. Film from directly beside you.");
      } else if (view === "front" && g < Q.frontOnShoulderGap) {
        add("angle", "warn", "The camera doesn't look fully front-on, so left and right comparisons may be off. Film from directly in front or behind.");
      }
    }
  }

  // sampling rate
  if (frames.length > 1) {
    const fps = (frames.length - 1) / (frames[frames.length - 1].t - frames[0].t || 1);
    if (fps < Q.minSampleFps) add("rate", "warn", "The clip was sampled sparsely, so quick movements may be missed. Try a shorter clip.");
  }

  return { tags, blocking: tags.some((t) => t.level === "fail") };
}
