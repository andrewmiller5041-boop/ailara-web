// Form Check consent card, in the same look as the rest of Form Check. First use shows the agree checkbox; afterwards the
// same card opens in review mode, with a way to withdraw. The wording lives in consent.js.
import { useState } from "react";
import { CONSENT_POINTS, CONSENT_AGREE, CONSENT_NOTE } from "./consent.js";

const C = { paper: "#FFFFFF", cream: "#FBF7EF", ink: "#141414", slate: "#5B6572", line: "#E6E4DF", accent: "#F4B400", bad: "#C0392B" };
const FONT = "'Archivo','Inter','Segoe UI',sans-serif";
const btn = (primary) => ({
  background: primary ? C.accent : C.paper, color: C.ink, border: `1px solid ${C.ink}`, padding: "12px 18px", cursor: "pointer",
  fontFamily: FONT, fontWeight: 800, fontSize: "0.78rem", letterSpacing: "0.03em", textTransform: "uppercase",
});

export default function Consent({ review = false, onAgree, onClose, onWithdraw }) {
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn) => {
    setBusy(true); setError("");
    try { await fn(); } catch { setError("Couldn't save that. Please try again."); } finally { setBusy(false); }
  };
  return (
    <div role="dialog" aria-labelledby="fc-consent-title" style={{ display: "grid", gap: 14 }}>
      <div>
        <div id="fc-consent-title" style={{ fontFamily: FONT, fontSize: "1.5rem", fontWeight: 900, color: C.ink, letterSpacing: "-0.02em", textTransform: "uppercase", lineHeight: 1.05 }}>
          {review ? "How your video is handled" : "Before your first form check"}
        </div>
        <div style={{ fontSize: "0.82rem", color: C.slate, marginTop: 6, lineHeight: 1.5 }}>
          Form Check uses your camera, or a video you choose, to track your body during a lift.
        </div>
      </div>
      <div style={{ border: `1px solid ${C.ink}`, background: C.paper, padding: "4px 14px" }}>
        {CONSENT_POINTS.map((p, k) => (
          <div key={p.title} style={{ padding: "11px 0", borderTop: k ? `1px solid ${C.line}` : "none" }}>
            <div style={{ fontWeight: 800, fontSize: "0.88rem" }}>{p.title}</div>
            <div style={{ fontSize: "0.8rem", color: C.slate, lineHeight: 1.5, marginTop: 2 }}>{p.body}</div>
          </div>
        ))}
      </div>
      {!review && (
        <label style={{ display: "flex", gap: 10, alignItems: "flex-start", border: `1px solid ${C.ink}`, background: C.cream, padding: 12, cursor: "pointer", fontSize: "0.82rem", lineHeight: 1.45 }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ marginTop: 3, width: 18, height: 18, flexShrink: 0 }} />
          <span>{CONSENT_AGREE}</span>
        </label>
      )}
      <div style={{ fontSize: "0.74rem", color: C.slate, lineHeight: 1.5 }}>{CONSENT_NOTE}</div>
      {error && <div role="alert" style={{ color: C.bad, fontSize: "0.8rem" }}>{error}</div>}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {review ? (
          <>
            <button onClick={onClose} style={btn(true)}>Close</button>
            <button disabled={busy} onClick={() => run(onWithdraw)} style={{ ...btn(false), opacity: busy ? 0.6 : 1 }}>Withdraw and delete my saved sets</button>
          </>
        ) : (
          <button disabled={!agree || busy} onClick={() => run(onAgree)} style={{ ...btn(true), opacity: agree && !busy ? 1 : 0.5, cursor: agree && !busy ? "pointer" : "not-allowed" }}>
            {busy ? "Saving…" : "Continue to form check"}
          </button>
        )}
      </div>
    </div>
  );
}
