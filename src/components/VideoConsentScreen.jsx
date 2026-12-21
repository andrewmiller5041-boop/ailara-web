// AILARA video consent screen.
// Drop-in component for the trainer-platform branch. Matches the app's inline-style,
// dark-green look and window.storage pattern. No hooks inside .map() callbacks.
//
// Two separate consents:
//   1. analysis (required to use form analysis): pose tracking runs on the device;
//      only measured findings are saved.
//   2. training (optional, OFF by default): the user allows short clips of their sets
//      to be uploaded and used to improve AILARA's accuracy.
// Each decision is stored with the consent text version and a timestamp, so you can
// prove what each user agreed to. Bump CONSENT_VERSION whenever the wording changes
// and ask again.
//
// IMPORTANT: this is a product template, not legal advice. Body video may count as
// biometric or consumer health data under some state laws (e.g., Illinois BIPA,
// Washington My Health My Data Act). Have a privacy lawyer review the wording,
// retention period and withdrawal flow before release.

import { useState } from "react";

export const CONSENT_VERSION = "2026-12-v1";
export const CONSENT_KEY = "ailara:videoConsent";

export async function loadVideoConsent() {
  try {
    const res = await window.storage.get(CONSENT_KEY);
    if (!res || !res.value) return null;
    const parsed = JSON.parse(res.value);
    if (parsed.version !== CONSENT_VERSION) return null; // wording changed: ask again
    return parsed;
  } catch {
    return null;
  }
}

export function canUseClipForTraining(consent) {
  return Boolean(consent && consent.version === CONSENT_VERSION && consent.training === true);
}

const POINTS = [
  { icon: "📱", title: "Your video stays on your phone", body: "Pose tracking runs on your device. AILARA saves the measurements (joint angles, rep scores, flagged faults), not the video." },
  { icon: "🧠", title: "What the AI sees", body: "Only those measurements and your profile are sent to AILARA's AI coach to explain your results." },
  { icon: "🗑️", title: "You stay in control", body: "You can delete your form-analysis history or change these choices anytime in Profile → Privacy." },
];

export default function VideoConsentScreen({ onDone, onCancel, privacyUrl = "/privacy" }) {
  const [analysis, setAnalysis] = useState(false);
  const [training, setTraining] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!analysis) return;
    setSaving(true);
    setError("");
    const record = {
      version: CONSENT_VERSION,
      analysis: true,
      training: training === true,
      decidedAt: new Date().toISOString(),
    };
    try {
      await window.storage.set(CONSENT_KEY, JSON.stringify(record));
      // TODO: also POST `record` to your backend so consent is stored server-side,
      // tied to the user ID. Local storage alone is not a reliable consent record.
      onDone && onDone(record);
    } catch {
      setError("Couldn't save your choice. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const checkboxRow = (checked, onToggle, title, body, tag) => (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      style={{
        display: "flex", alignItems: "flex-start", gap: 12, width: "100%", textAlign: "left",
        background: checked ? "rgba(16,185,129,0.08)" : "rgba(255,255,255,0.03)",
        border: `1px solid ${checked ? "rgba(16,185,129,0.45)" : "rgba(255,255,255,0.08)"}`,
        borderRadius: 12, padding: "12px 14px", cursor: "pointer", marginBottom: 10,
        fontFamily: "'Inter',sans-serif",
      }}
    >
      <span
        style={{
          width: 20, height: 20, borderRadius: 6, flexShrink: 0, marginTop: 1,
          border: `2px solid ${checked ? "#10B981" : "#3D6B4D"}`,
          background: checked ? "#10B981" : "transparent",
          color: "white", fontSize: 13, fontWeight: 800, lineHeight: "16px", textAlign: "center",
        }}
      >
        {checked ? "✓" : ""}
      </span>
      <span style={{ flex: 1 }}>
        <span style={{ display: "block", fontWeight: 700, color: "#ECFDF5", fontSize: "0.8rem" }}>
          {title} <span style={{ fontWeight: 600, color: tag === "Required" ? "#FCD34D" : "#5A8A68", fontSize: "0.62rem" }}>{tag}</span>
        </span>
        <span style={{ display: "block", color: "#9CA3AF", fontSize: "0.7rem", marginTop: 3, lineHeight: 1.5 }}>{body}</span>
      </span>
    </button>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ailara-consent-title"
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(16px)", zIndex: 300, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
    >
      <div style={{ background: "#0A130A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "24px 24px 0 0", padding: "20px 20px 36px", width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ width: 36, height: 4, background: "rgba(255,255,255,0.15)", borderRadius: 2, margin: "0 auto 16px" }} />
        <div id="ailara-consent-title" style={{ fontFamily: "'Playfair Display',serif", fontWeight: 800, color: "#ECFDF5", fontSize: "1.2rem", marginBottom: 6 }}>
          Before your first form check
        </div>
        <div style={{ color: "#5A8A68", fontSize: "0.75rem", marginBottom: 16, lineHeight: 1.5 }}>
          AILARA's form analysis uses your camera to track your body during a lift. Here is how your video is handled.
        </div>

        {POINTS.map(p => (
          <div key={p.title} style={{ display: "flex", gap: 12, marginBottom: 12 }}>
            <span style={{ fontSize: 18, flexShrink: 0 }}>{p.icon}</span>
            <div>
              <div style={{ fontWeight: 700, color: "#ECFDF5", fontSize: "0.78rem" }}>{p.title}</div>
              <div style={{ color: "#9CA3AF", fontSize: "0.7rem", marginTop: 2, lineHeight: 1.5 }}>{p.body}</div>
            </div>
          </div>
        ))}

        <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", margin: "14px 0" }} />

        {checkboxRow(
          analysis,
          () => setAnalysis(v => !v),
          "Analyze my lifts",
          "I agree that AILARA can track my body movement on this device during form checks and save the resulting measurements to my account.",
          "Required"
        )}
        {checkboxRow(
          training,
          () => setTraining(v => !v),
          "Help improve AILARA (optional)",
          "Allow AILARA to upload short clips of my sets so certified trainers can review them and improve accuracy. Clips are stored securely, never sold or made public, and deleted when I withdraw. Saying no does not change any feature.",
          "Optional"
        )}

        <div style={{ color: "#6B7280", fontSize: "0.64rem", lineHeight: 1.5, margin: "6px 0 14px" }}>
          Form analysis gives coaching feedback, not medical advice. If you feel pain, stop and see a qualified professional.{" "}
          <a href={privacyUrl} target="_blank" rel="noreferrer" style={{ color: "#10B981" }}>Read the privacy policy</a>.
        </div>

        {error && <div style={{ color: "#FCA5A5", fontSize: "0.7rem", marginBottom: 10 }}>{error}</div>}

        <button
          type="button"
          onClick={save}
          disabled={!analysis || saving}
          style={{
            width: "100%", background: analysis ? "#10B981" : "rgba(255,255,255,0.06)", border: "none",
            borderRadius: 12, padding: "12px 16px", color: analysis ? "white" : "#3D6B4D",
            cursor: analysis && !saving ? "pointer" : "not-allowed", fontSize: "0.82rem", fontWeight: 800,
            fontFamily: "'Inter',sans-serif", marginBottom: 8,
          }}
        >
          {saving ? "Saving…" : "Continue to form check"}
        </button>
        <button
          type="button"
          onClick={() => onCancel && onCancel()}
          style={{ width: "100%", background: "transparent", border: "none", color: "#5A8A68", cursor: "pointer", fontSize: "0.72rem", fontFamily: "'Inter',sans-serif", padding: 6 }}
        >
          Not now
        </button>
      </div>
    </div>
  );
}
