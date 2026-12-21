// Dev-only: runs labelled clips through the real Form Check pipeline and posts one JSON line per clip
// to a local helper server (127.0.0.1:8787). Not shipped: nothing imports this file.
// Query: ?ex=squat,shoulder&views=front,side,diagonal&limit=5
import { extractFrames, openVideo } from "../formcheck/pose.js";
import { analyzeSet, buildSeries } from "../formcheck/analysis.js";
import { buildFrontSeries } from "../formcheck/front.js";
import { jointAngles, fromVertical, P, angles3D } from "../formcheck/geometry.js";
import { assessQuality } from "../formcheck/quality.js";

const q = new URLSearchParams(location.search);
const SET = q.get("set") || "seven"; // "seven" (default) or "mydeadlift" (served on port 8788)
const API = `http://127.0.0.1:${SET === "mydeadlift" ? 8788 : 8787}`;
const want = (k) => (q.get(k) ? q.get(k).split(",") : null);
const exs = want("ex"), views = want("views"), limit = Number(q.get("limit") || 0);
const DUMP = q.get("dump") === "1"; // also post the raw landmarks so checks can be developed offline
const [shardI, shardN] = (q.get("shard") || "0/1").split("/").map(Number); // run clip k when k % N === I
const LIFT = { squat: ["squat", "bodyweight"], shoulder: ["ohp", "dumbbell"], deadlift: ["deadlift", "barbell"] }; // others: pose and quality stats only
const log = (m) => { document.getElementById("log").textContent = m; window.__status = m; };

const MYDEADLIFT = { "Gerakan Benar": "good", "Punggung Bungkuk": "rounded-back", "Lutut Lebih Jari Kaki": "knees-beyond-toes" };
const parse = (p) => { // seven: <exercise>/<good|bad>/<view>/subject_001_..mp4 ; mydeadlift: <folder>/GB_S01_R01.mp4
  if (SET === "mydeadlift") { const [folder, file] = p.split("/"); return { exercise: "deadlift", quality: MYDEADLIFT[folder] || folder, view: "side", subject: file.split("_")[1] }; }
  const [exercise, quality, view, file] = p.split("/");
  return { exercise, quality, view, subject: file.split("_")[1] };
};
const median = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };

async function runClip(p) {
  const meta = parse(p);
  const t0 = performance.now();
  const blob = await (await fetch(`${API}/clip?p=${encodeURIComponent(p)}`)).blob();
  const out = { clip: p, ...meta };
  let url;
  try {
    const o = await openVideo(new File([blob], "clip.mp4", { type: "video/mp4" }));
    url = o.url;
    const { frames, aspect, duration, fps } = await extractFrames(o.video, { equipment: (LIFT[meta.exercise] || [])[1] || "bodyweight" });
    const withPose = frames.filter((f) => f.lm);
    const vis = withPose.map((f) => [11, 12, 23, 24, 25, 26, 27, 28].reduce((a, i) => a + f.lm[i].v, 0) / 8);
    Object.assign(out, { w: o.video.videoWidth, h: o.video.videoHeight, duration, fps, nFrames: frames.length, poseRate: withPose.length / frames.length, meanVis: vis.length ? vis.reduce((a, b) => a + b, 0) / vis.length : 0, medLuma: median(frames.map((f) => f.luma)) });
    const view = meta.view === "front" ? "front" : "side"; // diagonal clips are analysed as side on purpose
    const s = view === "front" ? buildFrontSeries(frames, aspect) : buildSeries(frames, aspect);
    // per-frame angles, 2D (from the image) and 3D (world landmarks), to compare against reference angles
    if (view === "side") {
      const sr = { t: [], k2: [], h2: [], b2: [], k3: [], h3: [], b3: [] };
      const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : null);
      for (let i = 0; i < s.n; i++) {
        const a = jointAngles(s, i), c = angles3D(frames[i].wl, s.side);
        sr.t.push(+s.t[i].toFixed(3)); sr.k2.push(r1(a.knee)); sr.h2.push(r1(a.hip)); sr.b2.push(r1(fromVertical(P(s, "hip", i), P(s, "shoulder", i))));
        sr.k3.push(r1(c?.knee)); sr.h3.push(r1(c?.hip)); sr.b3.push(r1(c?.back));
      }
      out.series = sr; out.side = s.side;
      out.hasWorld = frames.filter((f) => f.wl).length / frames.length;
    }
    if (DUMP) { // compact: 33 landmarks as [x,y,v] rounded to 4 places; world landmarks left out
      const r4 = (v) => Math.round(v * 1e4) / 1e4;
      out.aspect = aspect;
      out.frames = frames.map((f) => ({ t: +f.t.toFixed(3), lm: f.lm ? f.lm.map((p) => [r4(p.x), r4(p.y), r4(p.v)]) : null, luma: f.luma == null ? null : Math.round(f.luma), bar: f.bar ? { x: r4(f.bar.x), y: r4(f.bar.y), r: r4(f.bar.r), s: r4(f.bar.s) } : null }));
    }
    const quality = assessQuality(frames, s, view);
    out.qualityTags = quality.tags.map((t) => `${t.id}:${t.level}`);
    out.blocking = quality.blocking;
    const lift = LIFT[meta.exercise];
    if (lift && !quality.blocking) {
      const r = analyzeSet(frames, lift[0], { view, aspect, equipment: lift[1] });
      out.analysis = { ok: r.ok, reason: r.ok ? null : r.reason, reps: r.ok ? r.reps.length : 0 };
      if (r.ok) {
        out.analysis.score = r.summary.avgScore;
        out.analysis.checks = {};
        for (const rep of r.reps) for (const c of rep.checks) (out.analysis.checks[c.id] ||= []).push(c.status);
        out.analysis.issues = (r.summary.issues || []).map((i) => i.id);
        out.analysis.repSeconds = r.reps.map((x) => +x.totalSeconds.toFixed(2));
        out.analysis.bar = { source: r.bar.source, coverage: +r.bar.coverage.toFixed(2) };
      }
    }
  } catch (e) {
    out.error = String(e.message || e);
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
  out.ms = Math.round(performance.now() - t0);
  await fetch(`${API}/result`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(out) });
  return out;
}

(async () => {
  const all = await (await fetch(`${API}/list`)).json();
  const done = new Set(await (await fetch(`${API}/done`)).json());
  let todo = all.filter((p) => { const m = parse(p); return (!exs || exs.includes(m.exercise)) && (!views || views.includes(m.view)) && !done.has(p); });
  todo = todo.filter((_, k) => k % shardN === shardI);
  if (limit) todo = todo.slice(0, limit);
  window.__total = todo.length; window.__done = 0;
  for (const p of todo) {
    log(`${window.__done}/${todo.length} running ${p}`);
    await runClip(p);
    window.__done++;
  }
  log(`finished ${todo.length} clips`);
  window.__finished = true;
})().catch((e) => { log("fatal: " + e.message); window.__fatal = String(e.stack || e); });
