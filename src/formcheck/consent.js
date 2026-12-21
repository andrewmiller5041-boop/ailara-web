// Form Check consent: pure helpers, no React. The card that uses them is Consent.jsx.
//
// There are no accounts in Ailara, so the record lives on this device only, next to the saved sets. It stores which
// wording the person agreed to and when. Change CONSENT_TEXT or CONSENT_VERSION together: a new version asks again.
//
// NOT LEGAL ADVICE. Video of a body can count as biometric or health data under some laws (for example Illinois BIPA,
// Washington My Health My Data Act). Have a privacy lawyer review this wording before launch.

export const CONSENT_VERSION = "2026-12-v1";
export const CONSENT_KEY = "ailara:formConsent";
export const HISTORY_KEY = "ailara:formchecks";

/** What the person is told. Every line must stay true of the code: check them if the pipeline changes. */
export const CONSENT_POINTS = [
  { title: "Your video stays on your device", body: "Body tracking runs in your browser. Your video is not uploaded and is not saved." },
  { title: "What is saved", body: "Only the results of a set (rep count, measurements and flagged patterns) are saved, on this device, under Recent sets. They are not tied to an account." },
  { title: "What the AI coach sees", body: "If you tap Get coaching cues, only those measurements are sent to Ailara's AI coach: the lift, the camera view, the rep count and the check results. Never your video, and not your profile." },
  { title: "You stay in control", body: "Clear history deletes saved sets. You can also withdraw this consent at any time, which deletes them and asks again next time." },
];
export const CONSENT_AGREE = "I agree that Form Check can track my body movement on this device and save the results here.";
export const CONSENT_NOTE = "Form Check gives measurements, not medical advice or a diagnosis. If you feel pain, stop and see a qualified professional.";

const store = () => (typeof window !== "undefined" ? window.storage : null);

/** The saved consent, or null when there is none or it was given for older wording. */
export async function loadConsent() {
  try {
    const r = await store().get(CONSENT_KEY);
    if (!r || !r.value) return null;
    const c = JSON.parse(r.value);
    return c && c.version === CONSENT_VERSION && c.analysis === true ? c : null;
  } catch {
    return null;
  }
}

export async function saveConsent(now = new Date()) {
  const record = { version: CONSENT_VERSION, analysis: true, decidedAt: now.toISOString() };
  await store().set(CONSENT_KEY, JSON.stringify(record));
  return record;
}

/** Withdraw: delete the consent record and every saved set. */
export async function withdrawConsent() {
  const s = store();
  await Promise.allSettled([s.delete(CONSENT_KEY), s.delete(HISTORY_KEY)]);
}
