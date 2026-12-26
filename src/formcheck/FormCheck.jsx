// Form Check: record or upload a set, get on-device movement analysis, see
// compensations/imbalances and a corrective plan. Video never leaves the device.
import { requester } from "../pro.js";
import { useState, useRef, useEffect, useCallback } from "react";
import { LIFTS, LIFT_ORDER } from "./lifts.js";
import { FRONT_LIFTS, FRONT_SUPPORTED } from "./front.js";
import { analyzeSet } from "./analysis.js";
import { jointAngles, midfootX } from "./geometry.js";
import { LIMITS_2D } from "./config.js";
import { COMPENSATIONS, PHASES, IDEAS_PHASES, IDEAS_NOTE, NASM_LINKS, CORRECTIVE_DISCLAIMER, MEASURED_DISCLAIMER } from "./corrective.js";
import { FEATURES } from "./config.js";
import Consent from "./Consent.jsx";
import { loadConsent, saveConsent, withdrawConsent, HISTORY_KEY } from "./consent.js";
import { PAYMENTS_LIVE, PRO_PRICE } from "../plans.js";
const DISCLAIMER = FEATURES.causeClaims ? CORRECTIVE_DISCLAIMER : MEASURED_DISCLAIMER;

// Same tokens as the rest of the app (src/App.jsx).
const C = { paper: "#FFFFFF", cream: "#FBF7EF", ink: "#141414", slate: "#5B6572", line: "#E6E4DF", navy: "#0B1B2B", accent: "#F4B400",
  good: "#1F8A4C", warn: "#B7791F", bad: "#C0392B" };
const FONT = "'Archivo','Inter','Segoe UI',sans-serif";
// With Pro on sale, form cues have their own limit on the server and do not use up coach questions.
const FREE_AI_LIMIT = PAYMENTS_LIVE ? Infinity : 5;

const h1 = { fontFamily: FONT, fontSize: "1.5rem", fontWeight: 900, color: C.ink, letterSpacing: "-0.02em", textTransform: "uppercase", lineHeight: 1.05 };
const label = { fontFamily: FONT, fontSize: "0.68rem", fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: C.slate };
const card = { border: `1px solid ${C.ink}`, background: C.paper, padding: 16 };
const btn = (primary) => ({
  background: primary ? C.accent : C.paper, color: C.ink, border: `1px solid ${C.ink}`, padding: "12px 16px", cursor: "pointer",
  fontFamily: FONT, fontWeight: 800, fontSize: "0.78rem", letterSpacing: "0.03em", textTransform: "uppercase",
});
const chip = (on) => ({
  background: on ? C.ink : C.paper, color: on ? C.paper : C.ink, border: `1px solid ${C.ink}`, padding: "7px 12px", cursor: "pointer",
  fontFamily: FONT, fontWeight: 700, fontSize: "0.72rem", letterSpacing: "0.02em", textTransform: "uppercase",
});
const STATUS = { pass: { icon: "✓", color: C.good }, warn: { icon: "!", color: C.warn }, fail: { icon: "✕", color: C.bad }, na: { icon: "–", color: C.slate } };
// There is no overall "form score": on labelled clips it did not tell good form from bad (AUC 0.42 to 0.63), so reps are
// described by their individual checks instead. Colour is the worst status among the checks that were judged on that rep.
const STATUS_RANK = { na: 0, pass: 1, warn: 2, fail: 3 };
const repColor = (r) => STATUS[(r.checks || []).reduce((w, c) => (STATUS_RANK[c.status] > STATUS_RANK[w] ? c.status : w), "na")].color;
const repFlagged = (r) => (r.checks || []).filter((c) => c.status === "warn" || c.status === "fail").length;
const repJudged = (r) => (r.checks || []).some((c) => c.status !== "na");
const r0 = (v) => Math.round(v);
/** For a check that is shown but not judged: a typical value and the range, from each rep's `measure`. */
const measureSummary = (per) => {
  const reps = per.filter((c) => c && c.measure && Number.isFinite(c.value)).sort((a, b) => a.value - b.value);
  if (!reps.length) return per.find(Boolean)?.detail;
  const med = reps[reps.length >> 1], lo = reps[0], hi = reps[reps.length - 1];
  return lo.measure === hi.measure ? med.measure : `Typical ${med.measure}, from ${lo.measure} to ${hi.measure} across ${reps.length} reps`;
};

/** Height in cm from the profile string ("5'10", "178 cm"), or null. */
function heightCmFromProfile(profile) {
  const h = profile?.height?.toString().trim();
  if (!h) return null;
  const ftIn = h.match(/(\d+)['\s]+(\d+)/);
  const ft = h.match(/^(\d+)'?$/);
  const cm = h.match(/^(\d{2,3})\s*cm/i);
  let inches = null;
  if (ftIn) inches = +ftIn[1] * 12 + +ftIn[2];
  else if (ft) inches = +ft[1] * 12;
  else if (cm) return +cm[1];
  return inches && inches > 48 && inches < 90 ? Math.round(inches * 2.54) : null;
}

// ── overlay drawing ──────────────────────────────────────────────────────────
const SIDE_SEGS = [["shoulder", "elbow"], ["elbow", "wrist"], ["shoulder", "hip"], ["hip", "knee"], ["knee", "ankle"], ["ankle", "heel"], ["heel", "toe"], ["ankle", "toe"]];

function drawOverlay(ctx, W, H, result, i, opts, rep, liftId) {
  const s = result.series;
  ctx.clearRect(0, 0, W, H);
  const X = (x) => (x / s.aspect) * W;
  const Y = (y) => y * H;
  const front = result.view === "front";
  const pt = (name, sd) => (front ? [s.side[sd][name].x[i], s.side[sd][name].y[i]] : [s.j[name].x[i], s.j[name].y[i]]);
  const line = (a, b) => { ctx.moveTo(X(a[0]), Y(a[1])); ctx.lineTo(X(b[0]), Y(b[1])); };

  // bar path (bar proxy) for the active rep
  if (opts.barPath && rep) {
    const bj = "bar";
    const upTo = Math.min(i, rep.end);
    if (upTo > rep.start) {
      ctx.beginPath();
      for (let k = rep.start; k <= upTo; k++) {
        const x = X(s.j[bj].x[k]), y = Y(s.j[bj].y[k]);
        k === rep.start ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(X(s.j[bj].x[i]), Y(s.j[bj].y[i]), 6, 0, Math.PI * 2);
    ctx.fillStyle = C.accent;
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // vertical reference through the middle of the foot (side view)
  if (opts.midfoot && !front) {
    const mx = X(midfootX(s, i));
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, H);
    ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  if (opts.skeleton) {
    ctx.lineCap = "round";
    const sides = front ? ["L", "R"] : [null];
    for (const sd of sides) {
      ctx.beginPath();
      for (const [a, b] of SIDE_SEGS) line(pt(a, sd), pt(b, sd));
      if (front) { line(pt("shoulder", "L"), pt("shoulder", "R")); line(pt("hip", "L"), pt("hip", "R")); }
      ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = C.accent; ctx.lineWidth = 3; ctx.stroke();
      for (const name of ["shoulder", "elbow", "wrist", "hip", "knee", "ankle"]) {
        const p = pt(name, sd);
        ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
  }

  if (opts.angles && !front) {
    const a = jointAngles(s, i);
    const put = (name, text) => {
      const p = pt(name);
      ctx.font = `700 ${Math.max(11, W / 38)}px Inter, sans-serif`;
      const x = X(p[0]) + 10, y = Y(p[1]) - 8;
      const w = ctx.measureText(text).width + 8;
      ctx.fillStyle = "rgba(11,27,43,0.85)"; ctx.fillRect(x - 4, y - 13, w, 18);
      ctx.fillStyle = "#fff"; ctx.fillText(text, x, y);
    };
    if (Number.isFinite(a.elbow)) put("elbow", `${r0(a.elbow)}°`);
    if (Number.isFinite(a.knee)) put("knee", `${r0(a.knee)}°`);
    if (Number.isFinite(a.hip)) put("hip", `${r0(a.hip)}°`);
  }
}

/** [from, to] seconds to loop for a rep and phase ("all" = the whole rep). */
function loopRange(rep, phase) {
  if (!rep) return [0, 0];
  if (phase === "ecc" || phase === "con") { const p = rep.phases[phase]; return [Math.max(rep.tStart, p.tFrom - 0.1), Math.min(rep.tEnd, p.tTo + 0.1)]; }
  return [rep.tStart, rep.tEnd];
}
const phaseLabels = (liftId) => (liftId === "squat" ? { ecc: "Going down", con: "Standing up" } : { ecc: "Lowering", con: "Lifting" });
const statusColor = (st) => (st === "fail" ? C.bad : st === "warn" ? C.warn : C.good);
const BAR_NOTE = {
  plate: "Bar path tracked from the plate. Speed is scaled from the plate size.",
  hands: "Path estimated from your hands, since a dumbbell, kettlebell or band has no plate to follow.",
  wrist: "Bar path estimated from your wrist because no plate could be followed.",
  shoulder: "Bar path estimated from your shoulder because no plate could be followed.",
};

// ── player ───────────────────────────────────────────────────────────────────
function Player({ url, result, liftId, selected, phase }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const sliderRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(0.5);
  const [opts, setOpts] = useState({ skeleton: true, barPath: true, angles: result.view === "side", midfoot: false });
  const live = useRef({});
  live.current = { result, selected, opts, liftId, phase };

  useEffect(() => { if (videoRef.current) videoRef.current.playbackRate = speed; }, [speed, url]);

  // keep the canvas pixel size in step with the displayed size
  useEffect(() => {
    const v = videoRef.current, c = canvasRef.current;
    if (!v || !c) return;
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(v.clientWidth * dpr);
      c.height = Math.round(v.clientHeight * dpr);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(v);
    return () => ro.disconnect();
  }, [url]);

  // draw loop
  useEffect(() => {
    let raf;
    const loop = () => {
      const v = videoRef.current, c = canvasRef.current;
      const { result: res, selected: sel, opts: o, liftId: lid, phase: ph } = live.current;
      if (v && c && res) {
        const s = res.series;
        const rep = sel >= 0 ? res.reps[sel] : null;
        const [lo, hi] = loopRange(rep, ph);
        if (rep && !v.paused && (v.currentTime > hi + 0.05 || v.currentTime < lo - 0.3)) v.currentTime = lo;
        const fps = (s.n - 1) / (s.t[s.n - 1] - s.t[0]);
        const i = Math.max(0, Math.min(s.n - 1, Math.round((v.currentTime - s.t[0]) * fps)));
        // all-reps mode: trace whichever rep we're inside
        const active = rep || res.reps.find((r) => i >= r.start && i <= r.end) || null;
        drawOverlay(c.getContext("2d"), c.width, c.height, res, i, o, active, lid);
        if (sliderRef.current && document.activeElement !== sliderRef.current) sliderRef.current.value = v.currentTime;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // jump to the chosen rep (or the chosen phase of it)
  useEffect(() => {
    const v = videoRef.current;
    if (v && selected >= 0) v.currentTime = loopRange(result.reps[selected], phase)[0];
  }, [selected, result, phase]);

  const toggle = () => { const v = videoRef.current; v.paused ? v.play() : v.pause(); };
  const duration = result.series.t[result.series.n - 1];

  return (
    <div style={{ border: `1px solid ${C.ink}`, background: C.navy }}>
      <div style={{ position: "relative", aspectRatio: `${result.series.aspect}`, maxHeight: "62vh", margin: "0 auto", background: "#000" }}>
        <video ref={videoRef} src={url} playsInline muted loop={selected < 0}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
        <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />
      </div>

      {/* rep timeline + scrubber */}
      <div style={{ padding: "10px 12px 4px" }}>
        <div style={{ position: "relative", height: 8, background: "rgba(255,255,255,0.15)", marginBottom: 4 }}>
          {result.reps.map((r, k) => (
            <div key={k} title={`Rep ${r.index}`} style={{ position: "absolute", top: 0, bottom: 0, left: `${(r.tStart / duration) * 100}%`, width: `${((r.tEnd - r.tStart) / duration) * 100}%`, background: repColor(r), opacity: 0.9, borderRight: "1px solid #0B1B2B" }} />
          ))}
        </div>
        <input ref={sliderRef} type="range" min={0} max={duration} step={0.01} defaultValue={0} aria-label="Scrub video"
          onInput={(e) => { videoRef.current.currentTime = Number(e.target.value); }} style={{ width: "100%", accentColor: C.accent }} />
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: "4px 12px 12px", alignItems: "center" }}>
        <button onClick={toggle} style={{ ...btn(true), padding: "8px 14px" }}>{playing ? "Pause" : "Play"}</button>
        {[1, 0.5, 0.25].map((sp) => (
          <button key={sp} onClick={() => setSpeed(sp)} style={{ ...chip(speed === sp), padding: "7px 10px" }}>{sp}×</button>
        ))}
        <span style={{ flex: 1 }} />
        {[["skeleton", "Skeleton"], ["barPath", "Bar path"], ...(result.view === "side" ? [["angles", "Angles"], ["midfoot", "Midfoot"]] : [])].map(([k, l]) => (
          <button key={k} onClick={() => setOpts((o) => ({ ...o, [k]: !o[k] }))} style={{ ...chip(opts[k]), background: opts[k] ? C.accent : "transparent", color: opts[k] ? C.ink : "#fff", border: `1px solid ${opts[k] ? C.accent : "rgba(255,255,255,0.5)"}`, padding: "6px 10px" }}>{l}</button>
        ))}
      </div>
    </div>
  );
}

// ── corrective plan card ─────────────────────────────────────────────────────
function CompensationCard({ finding, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const c = COMPENSATIONS[finding.comp];
  if (!c) return null;
  const sev = finding.severity === "fail" ? C.bad : C.warn;
  return (
    <div style={{ ...card, borderLeft: `5px solid ${sev}`, padding: 0 }}>
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        style={{ width: "100%", textAlign: "left", background: "transparent", border: "none", cursor: "pointer", padding: 14, display: "flex", gap: 10, alignItems: "flex-start" }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: "0.95rem", color: C.ink }}>{c.name}</div>
          <div style={{ fontSize: "0.74rem", color: C.slate, marginTop: 2 }}>
            {finding.totalReps != null ? `Seen in ${finding.flaggedReps} of ${finding.totalReps} reps` : `Flagged in ${finding.count} recent sets`} · {c.view === "front" ? "front view" : "side view"}
          </div>
        </div>
        <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: "0.7rem", textTransform: "uppercase", color: C.ink }}>{open ? (FEATURES.causeClaims || FEATURES.correctionIdeas ? "Hide plan ▲" : "Hide ▲") : (FEATURES.causeClaims || FEATURES.correctionIdeas ? "See plan ▼" : "Details ▼")}</span>
      </button>
      {open && (
        <div style={{ padding: "0 14px 14px", display: "grid", gap: 12 }}>
          <div style={{ fontSize: "0.84rem", color: C.ink, lineHeight: 1.5 }}>{FEATURES.causeClaims ? c.meaning : c.observed}</div>
          {finding.evidence?.length > 0 && (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: "0.8rem", color: C.slate, lineHeight: 1.5 }}>
              {finding.evidence.map((e, k) => <li key={k}>{e.detail}</li>)}
            </ul>
          )}
          {!FEATURES.causeClaims && !(FEATURES.correctionIdeas && c.retest) && (
            <div style={{ background: C.cream, padding: 12, fontSize: "0.8rem", lineHeight: 1.5 }}>
              Film another set from the same angle to see whether this repeats. If it does, ask a coach to look at it in person. Get coaching cues below for your next set.
            </div>
          )}
          {FEATURES.correctionIdeas && !FEATURES.causeClaims && (
            <>
              {c.matters && (
                <div>
                  <div style={{ ...label, marginBottom: 3 }}>Why it's worth working on</div>
                  <div style={{ fontSize: "0.84rem", lineHeight: 1.5 }}>{c.matters}</div>
                </div>
              )}
              {c.retest && (
                <div>
                  <div style={{ ...label, marginBottom: 3 }}>Check it again first</div>
                  <div style={{ fontSize: "0.84rem", lineHeight: 1.5 }}>{c.retest}</div>
                </div>
              )}
              <div>
                <div style={{ ...label, marginBottom: 6 }}>Ideas to work on it</div>
                <div style={{ display: "grid", gap: 8 }}>
                  {IDEAS_PHASES.map((ph, n) => (
                    <div key={ph.id} style={{ display: "grid", gridTemplateColumns: "22px 1fr", gap: 8 }}>
                      <div style={{ background: C.ink, color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: "0.72rem", display: "flex", alignItems: "center", justifyContent: "center", height: 22 }}>{n + 1}</div>
                      <div>
                        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.03em" }}>{ph.label}</div>
                        <div style={{ fontSize: "0.72rem", color: C.slate, marginBottom: 2 }}>{ph.dose}</div>
                        <ul style={{ margin: 0, paddingLeft: 18, fontSize: "0.82rem", lineHeight: 1.45 }}>
                          {c.plan[ph.id].map((e) => <li key={e.name}><b>{e.name}</b>: {e.cue}</li>)}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
                {c.note && <div style={{ fontSize: "0.76rem", color: C.slate, marginTop: 6 }}>{c.note}</div>}
              </div>
              <div style={{ fontSize: "0.72rem", color: C.slate, lineHeight: 1.5 }}>{IDEAS_NOTE}</div>
            </>
          )}
          {FEATURES.causeClaims && (c.overactive.length > 0 || c.note) && (
            <div style={{ background: C.cream, padding: 12, fontSize: "0.8rem", lineHeight: 1.5 }}>
              {c.overactive.length > 0 && (
                <>
                  <div><b>Commonly associated with tightness / overactivity:</b> {c.overactive.join(", ")}</div>
                  <div style={{ marginTop: 4 }}><b>Commonly associated with weakness / underactivity:</b> {c.underactive.join(", ")}</div>
                </>
              )}
              {c.note && <div style={{ marginTop: c.overactive.length ? 6 : 0, color: C.slate }}>{c.note}</div>}
              <div style={{ marginTop: 6, color: C.slate, fontSize: "0.74rem" }}>This is a pattern to test, not a diagnosis.</div>
            </div>
          )}
          {FEATURES.causeClaims && <div style={{ display: "grid", gap: 8 }}>
            {PHASES.map((ph, n) => (
              <div key={ph.id} style={{ display: "grid", gridTemplateColumns: "22px 1fr", gap: 8 }}>
                <div style={{ background: C.ink, color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: "0.72rem", display: "flex", alignItems: "center", justifyContent: "center", height: 22 }}>{n + 1}</div>
                <div>
                  <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                    {ph.label} <span style={{ color: C.slate, fontWeight: 600, textTransform: "none", letterSpacing: 0 }}>· {ph.what}</span>
                  </div>
                  <div style={{ fontSize: "0.72rem", color: C.slate, marginBottom: 2 }}>{ph.dose}</div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: "0.82rem", lineHeight: 1.45 }}>
                    {c.plan[ph.id].map((e) => <li key={e.name}><b>{e.name}</b>: {e.cue}</li>)}
                  </ul>
                </div>
              </div>
            ))}
          </div>}
          {FEATURES.causeClaims && <div style={{ fontSize: "0.72rem", color: C.slate }}>
            Learn more:{" "}
            {c.sources.map((s, k) => (
              <span key={s.url}>{k > 0 && " · "}<a href={s.url} target="_blank" rel="noopener noreferrer" style={{ color: C.ink }}>{s.label}</a></span>
            ))}
          </div>}
        </div>
      )}
    </div>
  );
}

// ── results ──────────────────────────────────────────────────────────────────
function Stat({ k, v, sub, color }) {
  return (
    <div style={{ flex: "1 1 90px", border: `1px solid ${C.ink}`, padding: "10px 12px", background: C.paper }}>
      <div style={label}>{k}</div>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: "1.5rem", color: color || C.ink, lineHeight: 1.1 }}>{v}</div>
      {sub && <div style={{ fontSize: "0.68rem", color: C.slate }}>{sub}</div>}
    </div>
  );
}

function Dimensions({ dims, view }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
      {dims.map((d) => (
        <div key={d.id} title={d.blurb} style={{ border: `1px solid ${C.ink}`, padding: "8px 10px", background: C.paper, opacity: d.measured ? 1 : 0.6 }}>
          <div style={label}>{d.label}</div>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: "1.25rem", color: d.measured ? (d.flagged.length ? C.warn : C.good) : C.slate, lineHeight: 1.15 }}>{d.measured ? d.flagged.length : "–"}</div>
          <div style={{ fontSize: "0.66rem", color: C.slate }}>
            {d.measured ? (d.flagged.length ? (d.flagged.length === 1 ? "check flagged" : "checks flagged") : "nothing flagged") : d.id === "symmetry" && view === "side" ? "needs a front or rear view" : "not measured from this angle"}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Bar height over time, with each rep's lowering and lifting phases coloured by what was flagged. */
function BarChart({ result, selected, phase, onPick }) {
  const s = result.series, W = 300, H = 96, padT = 6, band = 8, plotH = H - padT - band - 4;
  const ys = s.j.bar.y, lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
  const T1 = s.t[s.n - 1] || 1;
  const X = (t) => (t / T1) * W;
  const Y = (v) => padT + ((v - lo) / span) * plotH; // image y grows downward, so a high bar is drawn high
  const d = ys.map((v, i) => `${i ? "L" : "M"}${X(s.t[i]).toFixed(1)},${Y(v).toFixed(1)}`).join("");
  return (
    <div style={{ ...card, padding: 8 }}>
      <div style={{ ...label, marginBottom: 4 }}>Bar height over time</div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Bar height over time, with flagged phases marked" style={{ display: "block" }}>
        {result.reps.map((r, k) => (
          <g key={k} onClick={() => onPick(selected === k ? -1 : k)} style={{ cursor: "pointer" }}>
            <rect x={X(r.tStart)} y={0} width={Math.max(1, X(r.tEnd) - X(r.tStart))} height={H - band} fill={repColor(r)} opacity={selected === k ? 0.28 : 0.1} />
            {["ecc", "con"].map((ph) => {
              const p = r.phases[ph];
              const on = phase === "all" || phase === ph;
              return <rect key={ph} x={X(p.tFrom)} y={H - band} width={Math.max(1, X(p.tTo) - X(p.tFrom))} height={band - 1} fill={statusColor(p.status)} opacity={on ? 0.95 : 0.3} />;
            })}
            <text x={X(r.tStart) + 2} y={padT + 8} fontSize="8" fill={C.slate}>{r.index}</text>
          </g>
        ))}
        <path d={d} fill="none" stroke={C.ink} strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      <div style={{ fontSize: "0.68rem", color: C.slate, marginTop: 4 }}>
        Coloured strip: <span style={{ color: C.good }}>■</span> fine <span style={{ color: C.warn }}>■</span> watch <span style={{ color: C.bad }}>■</span> fix, for the lowering and lifting part of each rep. Tap a rep to select it.
      </div>
    </div>
  );
}

function Results({ result, url, liftId, onReset, ai }) {
  const [selected, setSelected] = useState(-1); // -1 = all reps
  const [phase, setPhase] = useState("all"); // all | ecc | con
  const { summary, reps } = result;
  const def = LIFTS[liftId];
  const otherView = result.view === "side" ? "front" : "side";
  const otherSupported = otherView === "side" || FRONT_SUPPORTED.includes(liftId);
  const rep = selected >= 0 ? reps[selected] : null;

  // checks table: union of check ids in order of first appearance
  const rows = [];
  for (const r of reps) for (const c of r.checks) if (!rows.find((x) => x.id === c.id)) rows.push({ id: c.id, label: c.label, phase: c.phase, dim: c.dim });
  const shownRows = phase === "all" ? rows : rows.filter((r) => r.phase === phase);

  const vel = reps.map((r) => r.velMps ?? r.velTorsoPerS).filter(Number.isFinite);
  const avgVel = vel.length ? vel.reduce((a, b) => a + b, 0) / vel.length : null;
  const velUnit = reps[0]?.velMps != null ? (result.bar?.source === "plate" ? "m/s, scaled from the plate" : "m/s, scaled from your height") : "torso/s";

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <div>
          <div style={h1}>{def.label} · {result.view === "side" ? "side view" : result.rear ? "rear view" : "front view"}</div>
          <div style={{ fontSize: "0.78rem", color: C.slate, marginTop: 4 }}>Analysed on your device. Your video was not uploaded.</div>
        </div>
        <button onClick={onReset} style={btn(false)}>New set</button>
      </div>

      <Player url={url} result={result} liftId={liftId} selected={selected} phase={phase} />

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Stat k="Reps" v={summary.repCount} />
        <Stat k="Flagged" v={summary.findings.length} sub={summary.findings.length === 1 ? "movement pattern" : "movement patterns"} color={summary.findings.length ? C.warn : C.good} />
        <Stat k="Tempo" v={`${summary.tempo.ecc.toFixed(1)}/${summary.tempo.con.toFixed(1)}`} sub={def.anchor === "max" ? "down / up (s)" : "lower / lift (s)"} />
        {avgVel != null && <Stat k="Bar speed" v={avgVel.toFixed(2)} sub={`${velUnit} (estimate)`} />}
        {summary.velocityLossPct != null && <Stat k="Speed loss" v={`${summary.velocityLossPct}%`} sub="first → last rep" />}
      </div>

      {/* findings: deficiencies / imbalances */}
      <section>
        <div style={{ ...label, marginBottom: 8 }}>What we noticed</div>
        {summary.findings.length ? (
          <div style={{ display: "grid", gap: 10 }}>
            {summary.findings.map((f, k) => <CompensationCard key={f.comp} finding={f} defaultOpen={k === 0} />)}
          </div>
        ) : (
          <div style={{ ...card, borderLeft: `5px solid ${C.good}` }}>
            <b>{summary.issues.length || summary.setChecks?.some((c) => c.status !== "pass") ? "No imbalance patterns flagged, but some technique points need work." : "No movement compensations flagged in this set."}</b>
            <div style={{ fontSize: "0.8rem", color: C.slate, marginTop: 4 }}>
              {otherSupported
                ? result.view === "side"
                  ? "A side view can't see left/right differences. Film a front or rear view next to check for knees caving in, weight shifting, or uneven hips and shoulders."
                  : "Film a side view next to check torso angle, depth, and bar path."
                : "Keep filming each set to track how your form changes over time."}
            </div>
          </div>
        )}
        {summary.findings.length > 0 && otherSupported && (
          <div style={{ fontSize: "0.76rem", color: C.slate, marginTop: 8 }}>
            {result.view === "side" ? "Tip: film a front or rear view too. It's the only way to see left/right imbalances." : "Tip: film a side view too. It shows torso angle, depth and bar path."}
          </div>
        )}
      </section>

      {/* coaching cues (AI) */}
      <section style={card}>
        <div style={{ ...label, marginBottom: 6 }}>Coaching cues</div>
        {ai.text ? (
          <div style={{ whiteSpace: "pre-wrap", fontSize: "0.86rem", lineHeight: 1.55 }}>{ai.text}</div>
        ) : (
          <>
            <div style={{ fontSize: "0.8rem", color: C.slate, marginBottom: 10 }}>Turn these numbers into plain-English cues for your next set. Only the measurements are sent, never your video.</div>
            <button onClick={ai.run} disabled={ai.loading} style={{ ...btn(true), opacity: ai.loading ? 0.6 : 1 }}>{ai.loading ? "Writing…" : "Get coaching cues"}</button>
          </>
        )}
        {ai.error && <div style={{ color: C.bad, fontSize: "0.8rem", marginTop: 8 }}>{ai.error}</div>}
      </section>

      <div style={{ borderTop: `2px solid ${C.ink}`, paddingTop: 14 }}>
        <div style={h1}>Detailed analysis</div>
        <div style={{ fontSize: "0.78rem", color: C.slate, marginTop: 4 }}>The full breakdown behind the summary above, rep by rep.</div>
      </div>

      <section>
        <div style={{ ...label, marginBottom: 8 }}>How you moved</div>
        <Dimensions dims={summary.dimensions} view={result.view} />
      </section>

      {/* per-rep checklist */}
      <section>
        <div style={{ ...label, marginBottom: 8 }}>Rep by rep</div>
        <BarChart result={result} selected={selected} phase={phase} onPick={setSelected} />
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "10px 0" }}>
          {[["all", "Whole rep"], ["ecc", phaseLabels(liftId).ecc], ["con", phaseLabels(liftId).con]].map(([id, l]) => (
            <button key={id} onClick={() => setPhase(id)} style={chip(phase === id)}>{l}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
          <button onClick={() => setSelected(-1)} style={chip(selected < 0)}>All reps</button>
          {reps.map((r, k) => (
            <button key={k} onClick={() => setSelected(k)} style={chip(selected === k)}>
              Rep {r.index} <span style={{ color: selected === k ? C.accent : repColor(r) }}>● {!repJudged(r) ? "–" : repFlagged(r) ? `${repFlagged(r)} flagged` : "clear"}</span>
            </button>
          ))}
        </div>
        <div style={{ ...card, padding: 0 }}>
          {shownRows.length === 0 && <div style={{ padding: 14, fontSize: "0.82rem", color: C.slate }}>Nothing is judged in this part of the rep. Pick "Whole rep" to see every check.</div>}
          {shownRows.map((row, k) => {
            const per = reps.map((r) => r.checks.find((c) => c.id === row.id));
            const shown = rep ? rep.checks.find((c) => c.id === row.id) : null;
            const graded = per.filter((c) => c && c.status !== "na");
            const okCount = graded.filter((c) => c.status === "pass").length;
            const st = rep ? shown.status : graded.length === 0 ? "na" : okCount === graded.length ? "pass" : okCount === 0 ? "fail" : "warn";
            return (
              <div key={row.id} style={{ display: "grid", gridTemplateColumns: "28px 1fr", gap: 10, padding: "11px 14px", borderTop: k ? `1px solid ${C.line}` : "none" }}>
                <div style={{ width: 24, height: 24, background: STATUS[st].color, color: "#fff", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.85rem" }} aria-label={st}>{STATUS[st].icon}</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>{row.label} <span style={{ ...label, fontSize: "0.6rem", marginLeft: 6 }}>{row.dim}</span></div>
                  {rep ? (
                    <>
                      <div style={{ fontSize: "0.8rem", color: C.slate }}>{shown.detail}</div>
                      {shown.status !== "pass" && shown.status !== "na" && shown.tip && <div style={{ fontSize: "0.8rem", marginTop: 3 }}>→ {shown.tip}</div>}
                    </>
                  ) : (
                    <div style={{ fontSize: "0.78rem", color: C.slate }}>
                      {graded.length ? `Good in ${okCount} of ${graded.length} reps` : measureSummary(per)}
                      <span style={{ marginLeft: 8, letterSpacing: 2 }}>
                        {per.map((c, j) => <span key={j} style={{ color: STATUS[c?.status || "na"].color }}>●</span>)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {summary.setChecks?.length > 0 && (
          <div style={{ ...card, padding: 0, marginTop: 10 }}>
            <div style={{ ...label, padding: "10px 14px 0" }}>Across the whole set</div>
            {summary.setChecks.map((c) => (
              <div key={c.id} style={{ display: "grid", gridTemplateColumns: "28px 1fr", gap: 10, padding: "11px 14px" }}>
                <div style={{ width: 24, height: 24, background: STATUS[c.status].color, color: "#fff", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.85rem" }} aria-label={c.status}>{STATUS[c.status].icon}</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>{c.label}</div>
                  <div style={{ fontSize: "0.8rem", color: C.slate }}>{c.detail}</div>
                  {c.status !== "pass" && c.tip && <div style={{ fontSize: "0.8rem", marginTop: 3 }}>→ {c.tip}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
        {rep && (
          <div style={{ fontSize: "0.78rem", color: C.slate, marginTop: 8 }}>
            Rep {rep.index}: {def.anchor === "max" ? "down" : "lower"} {rep.eccSeconds.toFixed(1)} s · {def.anchor === "max" ? "up" : "lift"} {rep.conSeconds.toFixed(1)} s
            {rep.velMps != null ? ` · ≈ ${rep.velMps.toFixed(2)} m/s` : ""}
          </div>
        )}
      </section>

      <div style={{ ...card, background: C.cream, fontSize: "0.76rem", lineHeight: 1.5 }}>
        <div style={{ ...label, marginBottom: 4 }}>What a single camera can't see</div>
        <ul style={{ margin: 0, paddingLeft: 18 }}>{LIMITS_2D.map((t) => <li key={t}>{t}</li>)}</ul>
        <div style={{ color: C.slate, marginTop: 4 }}>No flag on these does not mean they are fine. Ask a coach to check them in person.</div>
      </div>

      {(result.quality?.tags?.length > 0 || BAR_NOTE[result.bar?.source]) && (
        <div role="note" style={{ ...card, borderLeft: `5px solid ${C.warn}`, fontSize: "0.8rem", lineHeight: 1.5 }}>
          <div style={{ ...label, marginBottom: 4 }}>To get better results</div>
          {result.quality?.tags?.length > 0 && <ul style={{ margin: 0, paddingLeft: 18 }}>{result.quality.tags.map((t) => <li key={t.id}>{t.message}</li>)}</ul>}
          {BAR_NOTE[result.bar?.source] && <div style={{ color: C.slate, marginTop: result.quality?.tags?.length ? 6 : 0 }}>{BAR_NOTE[result.bar?.source]}</div>}
        </div>
      )}

      <div style={{ fontSize: "0.72rem", color: C.slate, lineHeight: 1.5 }}>
        {DISCLAIMER} Measurements come from a single 2D camera, so they depend on angle and lighting; bar tracking is coaching feedback, not lab-grade measurement.
        {FEATURES.causeClaims && <> Based on the corrective exercise approach NASM teaches (
        <a href={NASM_LINKS.ces.url} target="_blank" rel="noopener noreferrer" style={{ color: C.ink }}>CES</a>,{" "}
        <a href={NASM_LINKS.pes.url} target="_blank" rel="noopener noreferrer" style={{ color: C.ink }}>PES</a>
        ). Ailara isn't affiliated with or endorsed by NASM.</>}
      </div>
    </div>
  );
}

/** Shown instead of results when the pose tracker could not follow the lifter well enough to trust any number. */
const CAPTURE_TIPS = [
  "Your whole body in frame, head to feet, for the whole set.",
  "Camera at hip height, steady, about 2 to 3 metres away, directly beside you for a side view.",
  "Bright, even light, and nothing in front of you or your feet.",
  "Start recording a second or two before your first rep and stay in frame until the last.",
];
function Untracked({ info, onReset }) {
  const specific = (info.tags || []).filter((x) => x.id !== "tracking" && x.id !== "bar");
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div>
        <div style={h1}>We couldn't track this clip</div>
        <div style={{ fontSize: "0.78rem", color: C.slate, marginTop: 4 }}>Analysed on your device. Your video was not uploaded, and nothing was saved.</div>
      </div>
      <div role="alert" style={{ ...card, borderLeft: `5px solid ${C.warn}`, fontSize: "0.88rem", lineHeight: 1.55 }}>
        <div>{info.reason}</div>
        <div style={{ color: C.slate, fontSize: "0.8rem", marginTop: 8 }}>
          We would rather show you nothing than numbers we can't trust. When the tracker loses your arms, legs or torso, the angles it gives are wrong, and advice built on them would be too.
        </div>
      </div>
      {specific.length > 0 && (
        <div style={{ ...card, fontSize: "0.82rem", lineHeight: 1.5 }}>
          <div style={{ ...label, marginBottom: 4 }}>What we noticed about this clip</div>
          <ul style={{ margin: 0, paddingLeft: 18 }}>{specific.map((x) => <li key={x.id}>{x.message}</li>)}</ul>
        </div>
      )}
      <div style={{ ...card, background: C.cream, fontSize: "0.82rem", lineHeight: 1.5 }}>
        <div style={{ ...label, marginBottom: 4 }}>To get a good result</div>
        <ul style={{ margin: 0, paddingLeft: 18 }}>{CAPTURE_TIPS.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
      <div><button onClick={onReset} style={btn(true)}>Try another clip</button></div>
    </div>
  );
}

// ── main ─────────────────────────────────────────────────────────────────────
// The speed estimate assumes a full-size plate: 450 mm across, which a 45 lb or 20 kg plate is.
const PLATE_M = 0.45;

export default function FormCheck({ profile, isPro, aiQuestionsToday = 0, setAiQuestionsToday, onUpgrade }) {
  const [stage, setStage] = useState("setup"); // setup | analyzing | results | untracked
  const [untracked, setUntracked] = useState(null); // { reason, tags } when the pose tracker could not follow the lifter
  const [lift, setLift] = useState("squat");
  const [variant, setVariant] = useState(null); // lift variant id (for example "romanian"); null = the lift's first variant
  const [view, setView] = useState("side");
  const [equipment, setEquipment] = useState("barbell");
  const [progress, setProgress] = useState({ phase: "", pct: 0 });
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [resultLift, setResultLift] = useState("squat");
  const [url, setUrl] = useState(null);
  const [history, setHistory] = useState([]);
  const [consent, setConsent] = useState(undefined); // undefined = still loading, null = not given (or wording changed)
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [ai, setAi] = useState({ text: "", loading: false, error: "" });
  const abortRef = useRef(null);
  const capRef = useRef(null);
  const upRef = useRef(null);
  const touch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;

  useEffect(() => { loadConsent().then(setConsent); }, []);
  // history
  useEffect(() => {
    (async () => {
      try {
        const r = await window.storage.get(HISTORY_KEY);
        if (r?.value) setHistory(JSON.parse(r.value));
      } catch { /* ignore corrupt history */ }
    })();
  }, []);
  const saveHistory = useCallback(async (next) => {
    setHistory(next);
    try { await window.storage.set(HISTORY_KEY, JSON.stringify(next)); } catch { /* storage full */ }
  }, []);

  useEffect(() => () => { abortRef.current?.abort(); }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const supportsFront = FRONT_SUPPORTED.includes(lift);
  const effectiveView = view !== "side" && !supportsFront ? "side" : view; // "side" | "front" | "rear"
  const setup = effectiveView === "side" ? LIFTS[lift].setup
    : FRONT_LIFTS[lift].setup.map((t) => t.replace("Film from directly in front (or behind)", effectiveView === "rear" ? "Film from directly behind" : "Film from directly in front"));

  // With Pro on sale, Form Check is part of Pro. Privacy choices stay reachable so anyone can withdraw consent.
  const locked = PAYMENTS_LIVE && !isPro;

  const onFile = async (file) => {
    if (!file || locked) return;
    setError(""); setAi({ text: "", loading: false, error: "" });
    setStage("analyzing"); setProgress({ phase: "Opening your video…", pct: 0 });
    const ac = new AbortController();
    abortRef.current = ac;
    let objectUrl = null;
    try {
      const pose = await import("./pose.js");
      const opened = await pose.openVideo(file);
      objectUrl = opened.url;
      setProgress({ phase: "Loading the pose model (about 9 MB the first time)…", pct: 0 });
      await pose.loadLandmarker();
      const { frames, aspect } = await pose.extractFrames(opened.video, {
        signal: ac.signal,
        equipment,
        barJoint: LIFTS[lift].barJoint,
        onProgress: (p) => setProgress({ phase: "Analysing your movement…", pct: p }),
      });
      const res = analyzeSet(frames, lift, { view: effectiveView === "side" ? "side" : "front", rear: effectiveView === "rear", aspect, heightCm: heightCmFromProfile(profile), equipment, plateDiameterM: PLATE_M, variant });
      if (!res.ok && res.code === "tracking") { URL.revokeObjectURL(objectUrl); setUntracked({ reason: res.reason, tags: res.quality?.tags || [] }); setStage("untracked"); return; }
      if (!res.ok) { URL.revokeObjectURL(objectUrl); setError(res.reason); setStage("setup"); return; }
      setUrl(objectUrl); setResult(res); setResultLift(lift); setStage("results");
      const entry = {
        id: Date.now(), ts: new Date().toISOString(), lift, variant: res.variant, view: res.rear ? "rear" : res.view, reps: res.summary.repCount,
        velLoss: res.summary.velocityLossPct,
        comps: res.summary.findings.map((f) => ({ comp: f.comp, severity: f.severity, flagged: f.flaggedReps, total: f.totalReps })),
      };
      saveHistory([entry, ...history].slice(0, 60));
    } catch (e) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (e.message !== "cancelled") setError(e.message || "Something went wrong analysing that video.");
      setStage("setup");
    }
  };

  const reset = () => { setStage("setup"); setResult(null); setUrl(null); setError(""); setUntracked(null); };

  // AI coaching cues: only structured numbers are sent
  const runAi = async () => {
    if (!result) return;
    if (!isPro && aiQuestionsToday >= FREE_AI_LIMIT) {
      if (PAYMENTS_LIVE) onUpgrade?.("form-check");
      else setAi({ text: "", loading: false, error: "You've used today's AI questions. They reset at midnight UTC." });
      return;
    }
    setAi({ text: "", loading: true, error: "" });
    const checks = [];
    for (const r of result.reps) for (const c of r.checks) {
      if (c.status === "na") continue;
      let e = checks.find((x) => x.label === c.label);
      if (!e) checks.push((e = { label: c.label, flagged: 0, total: 0, unit: c.unit, vals: [] }));
      e.total++;
      if (c.status !== "pass") { e.flagged++; if (Number.isFinite(c.value)) e.vals.push(c.value); }
    }
    // the typical measured value on the flagged reps (a number, never free text)
    const medianOf = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
    const sendChecks = checks.slice(0, 16).map((e) => ({
      label: e.label, flagged: e.flagged, total: e.total,
      ...(e.vals.length ? { value: Math.round(medianOf(e.vals) * 100) / 100, unit: e.unit } : {}),
    }));
    try {
      const res = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "form_feedback",
          ...requester(),
          vars: {
            lift: resultLift, view: result.rear ? "rear" : result.view, reps: result.summary.repCount,
            velocityLossPct: result.summary.velocityLossPct, checks: sendChecks,
            findings: result.summary.findings.map((f) => ({ comp: f.comp, flagged: f.flaggedReps, total: f.totalReps, severity: f.severity })),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || data?.error || "Couldn't get coaching cues right now.");
      const text = data.content?.find((b) => b.type === "text")?.text;
      if (!text) throw new Error("Empty response. Please try again.");
      setAi({ text, loading: false, error: "" });
      if (!PAYMENTS_LIVE && !isPro && setAiQuestionsToday) {
        const n = (aiQuestionsToday || 0) + 1;
        setAiQuestionsToday(n);
        try { await window.storage.set("ailara:aiQuestionsToday", String(n)); } catch { /* ignore */ }
      }
    } catch (e) {
      setAi({ text: "", loading: false, error: String(e.message || e) });
    }
  };

  // recurring patterns across recent sets
  const recent = history.slice(0, 6);
  const tally = {};
  for (const h of recent) for (const c of h.comps || []) tally[c.comp] = (tally[c.comp] || 0) + 1;
  const recurring = Object.entries(tally).filter(([k, n]) => n >= 2 && COMPENSATIONS[k]).sort((a, b) => b[1] - a[1]).map(([comp, count]) => ({ comp, count }));

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "24px 20px 40px" }}>
      {stage === "results" && result && (
        <Results result={result} url={url} liftId={resultLift} onReset={reset} ai={{ ...ai, run: runAi }} />
      )}

      {stage === "untracked" && untracked && <Untracked info={untracked} onReset={reset} />}

      {stage === "analyzing" && (
        <div style={{ ...card, textAlign: "center", padding: 28 }}>
          <div style={h1}>Analysing</div>
          <div style={{ margin: "14px 0 10px", fontSize: "0.85rem", color: C.slate }}>{progress.phase}</div>
          <div style={{ height: 10, background: C.line }}>
            <div style={{ height: "100%", width: `${Math.max(3, progress.pct * 100)}%`, background: C.accent, transition: "width 0.2s" }} />
          </div>
          <div style={{ fontSize: "0.74rem", color: C.slate, marginTop: 10 }}>This runs on your device and can take up to a minute. Keep this tab open.</div>
          <button onClick={() => abortRef.current?.abort()} style={{ ...btn(false), marginTop: 16 }}>Cancel</button>
        </div>
      )}

      {stage === "setup" && !locked && consent === undefined && <div style={{ fontSize: "0.82rem", color: C.slate }}>Loading…</div>}

      {stage === "setup" && consent === null && !locked && <Consent onAgree={async () => setConsent(await saveConsent())} />}

      {stage === "setup" && consent && showPrivacy && (
        <Consent review onClose={() => setShowPrivacy(false)} onWithdraw={async () => { await withdrawConsent(); setHistory([]); setShowPrivacy(false); setConsent(null); }} />
      )}

      {stage === "setup" && locked && !showPrivacy && (
        <div style={{ display: "grid", gap: 18 }}>
          <div>
            <div style={h1}>Form Check</div>
            <div style={{ color: C.slate, fontSize: "0.82rem", marginTop: 6, lineHeight: 1.5 }}>
              Film a set. See how you move, what's holding you back, and how to fix it.
            </div>
          </div>
          <div style={{ ...card, borderLeft: `5px solid ${C.accent}` }}>
            <div style={{ fontWeight: 800, fontSize: "0.9rem" }}>Form Check is part of Pro</div>
            <div style={{ fontSize: "0.8rem", color: C.slate, margin: "4px 0 12px", lineHeight: 1.5 }}>Get Pro to check your lifts. Your video stays on your device.</div>
            <button onClick={() => onUpgrade?.("Form Check is part of Pro")} style={{ ...btn(true), width: "100%" }}>Get Pro for {PRO_PRICE} a month</button>
          </div>
          {consent && (
            <button onClick={() => setShowPrivacy(true)} style={{ background: "none", border: "none", padding: 0, textAlign: "left", cursor: "pointer", textDecoration: "underline", fontSize: "0.76rem", color: C.slate }}>Your privacy choices</button>
          )}
        </div>
      )}

      {stage === "setup" && !locked && consent && !showPrivacy && (
        <div style={{ display: "grid", gap: 18 }}>
          <div>
            <div style={h1}>Form Check</div>
            <div style={{ color: C.slate, fontSize: "0.82rem", marginTop: 6, lineHeight: 1.5 }}>
              Film a set. See how you move, what's holding you back, and how to fix it.
            </div>
          </div>

          {error && <div role="alert" style={{ ...card, borderLeft: `5px solid ${C.bad}`, fontSize: "0.84rem" }}>{error}</div>}

          <div>
            <div style={{ ...label, marginBottom: 8 }}>1 · Pick your lift</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {LIFT_ORDER.map((id) => <button key={id} onClick={() => { setLift(id); setVariant(null); }} style={chip(lift === id)}>{LIFTS[id].label}</button>)}
            </div>
            <div style={{ fontSize: "0.74rem", color: C.slate, marginTop: 6 }}>{LIFTS[lift].blurb}</div>
            {LIFTS[lift].variants && effectiveView === "side" && (() => {
              const vs = LIFTS[lift].variants;
              const chosen = vs.find((v) => v.id === variant) || vs[0];
              return (
                <div style={{ marginTop: 10 }}>
                  <div role="group" aria-label={`${LIFTS[lift].label} variation`} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {vs.map((v) => <button key={v.id} onClick={() => setVariant(v.id)} aria-pressed={chosen.id === v.id} style={chip(chosen.id === v.id)}>{v.label}</button>)}
                  </div>
                  <div style={{ fontSize: "0.74rem", color: C.slate, marginTop: 6, lineHeight: 1.5 }}>{chosen.note}</div>
                </div>
              );
            })()}
          </div>

          <div>
            <div style={{ ...label, marginBottom: 8 }}>2 · Pick the camera angle</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
              <button onClick={() => setView("side")} style={{ ...card, textAlign: "left", cursor: "pointer", background: effectiveView === "side" ? C.accent : C.paper }}>
                <div style={{ fontFamily: FONT, fontWeight: 800, textTransform: "uppercase", fontSize: "0.8rem" }}>Side view</div>
                <div style={{ fontSize: "0.74rem", marginTop: 4, lineHeight: 1.4 }}>Technique: depth, torso angle, bar path, lockout, forward lean, arching.</div>
              </button>
              <button onClick={() => supportsFront && setView("front")} disabled={!supportsFront}
                style={{ ...card, textAlign: "left", cursor: supportsFront ? "pointer" : "not-allowed", opacity: supportsFront ? 1 : 0.5, background: effectiveView === "front" ? C.accent : C.paper }}>
                <div style={{ fontFamily: FONT, fontWeight: 800, textTransform: "uppercase", fontSize: "0.8rem" }}>Front view</div>
                <div style={{ fontSize: "0.74rem", marginTop: 4, lineHeight: 1.4 }}>
                  {supportsFront ? "Imbalances: knees caving, weight shift, uneven hips, shoulders and lockout." : "Not available for this lift yet."}
                </div>
              </button>
              <button onClick={() => supportsFront && setView("rear")} disabled={!supportsFront}
                style={{ ...card, textAlign: "left", cursor: supportsFront ? "pointer" : "not-allowed", opacity: supportsFront ? 1 : 0.5, background: effectiveView === "rear" ? C.accent : C.paper }}>
                <div style={{ fontFamily: FONT, fontWeight: 800, textTransform: "uppercase", fontSize: "0.8rem" }}>Rear view</div>
                <div style={{ fontSize: "0.74rem", marginTop: 4, lineHeight: 1.4 }}>
                  {supportsFront ? "Filmed from behind: weight shift, uneven hips, shoulders and lockout." : "Not available for this lift yet."}
                </div>
              </button>
            </div>
          </div>

          <div>
            <div style={{ ...label, marginBottom: 8 }}>3 · What are you lifting?</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {[["barbell", "Barbell + plates"], ["dumbbell", "Dumbbells / kettlebell"], ["band", "Band / cable"], ["bodyweight", "Bodyweight"]].map(([id, l]) => (
                <button key={id} onClick={() => setEquipment(id)} style={chip(equipment === id)}>{l}</button>
              ))}
            </div>
            <div style={{ fontSize: "0.74rem", color: C.slate, marginTop: 6, lineHeight: 1.5 }}>
              {equipment === "barbell" && "We follow the plate to track the bar path and measure speed. Keep the plate end facing the camera and clear of other plates or racks. Speed assumes a full-size 45 lb or 20 kg plate."}
              {equipment === "dumbbell" && "There's no plate to follow, so we track your hands as the weight moves."}
              {equipment === "band" && "We track your hands as you pull or press, since a band has no fixed shape to follow."}
              {equipment === "bodyweight" && "We track your body only."}
            </div>
          </div>

          <div style={card}>
            <div style={{ ...label, marginBottom: 8 }}>How to film</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: "0.84rem", lineHeight: 1.6 }}>
              {setup.map((t) => <li key={t}>{t}</li>)}
              <li>Prop the phone up, use good light, and keep one person in frame. 3–8 reps works best.</li>
            </ul>
          </div>

          <div>
            <div style={{ ...label, marginBottom: 8 }}>4 · Add your clip</div>
            <input ref={capRef} type="file" accept="video/*" capture="environment" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
            <input ref={upRef} type="file" accept="video/*" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {touch && <button onClick={() => capRef.current?.click()} style={{ ...btn(true), flex: 1 }}>● Record a set</button>}
              <button onClick={() => upRef.current?.click()} style={{ ...btn(!touch), flex: 1 }}>Upload a clip</button>
            </div>
            <div style={{ fontSize: "0.72rem", color: C.slate, marginTop: 8, lineHeight: 1.5 }}>
              🔒 Your video is analysed on your phone or computer and is never uploaded or stored. Only the resulting numbers are saved on this device. Clips up to {60} seconds.
            </div>
          </div>

          {recurring.length > 0 && (
            <section>
              <div style={{ ...label, marginBottom: 8 }}>Recurring patterns</div>
              <div style={{ fontSize: "0.78rem", color: C.slate, marginBottom: 8 }}>These showed up in more than one of your last {recent.length} sets. Fixing them is where the biggest gains are.</div>
              <div style={{ display: "grid", gap: 10 }}>
                {recurring.map((f) => <CompensationCard key={f.comp} finding={{ ...f, severity: "warn" }} />)}
              </div>
            </section>
          )}

          {history.length > 0 && (
            <section>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={label}>Recent sets</div>
                <button onClick={() => saveHistory([])} style={{ background: "none", border: "none", color: C.slate, cursor: "pointer", fontSize: "0.72rem", textDecoration: "underline" }}>Clear history</button>
              </div>
              <div style={{ ...card, padding: 0 }}>
                {history.slice(0, 8).map((h, k) => (
                  <div key={h.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderTop: k ? `1px solid ${C.line}` : "none" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>{LIFTS[h.lift]?.label} · {h.view} view · {h.reps} reps</div>
                      <div style={{ fontSize: "0.72rem", color: C.slate }}>
                        {new Date(h.ts).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                        {h.comps?.length ? ` · ${h.comps.map((c) => COMPENSATIONS[c.comp]?.name).filter(Boolean).join(", ")}` : " · no compensations flagged"}
                      </div>
                    </div>
                    <button aria-label="Delete this set" onClick={() => saveHistory(history.filter((x) => x.id !== h.id))} style={{ background: "none", border: "none", cursor: "pointer", color: C.slate, fontSize: "1rem" }}>×</button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div style={{ fontSize: "0.72rem", color: C.slate, lineHeight: 1.5 }}>{DISCLAIMER}</div>
          {consent && <div><button onClick={() => setShowPrivacy(true)} style={{ background: "none", border: "none", color: C.slate, cursor: "pointer", fontSize: "0.72rem", textDecoration: "underline", padding: 0 }}>How your video is handled</button></div>}
        </div>
      )}
    </div>
  );
}
