// The app's side of buying Pro. All it keeps is a signed pass; the server decides what that pass is worth.
import { deviceId } from './deviceId.js';

const KEY = 'ailara:pass';

export function savedPass() {
  try { return localStorage.getItem(KEY) || undefined; } catch { return undefined; }
}
function savePass(pass) {
  try {
    if (pass) localStorage.setItem(KEY, pass);
    else localStorage.removeItem(KEY);
  } catch { /* private browsing: Pro lasts until the tab closes */ }
}

// Sent with every AI request, so the server can count it against the right plan.
export const requester = () => ({ deviceId: deviceId(), pass: savedPass() });

async function call(action, body) {
  const res = await fetch('/api/pro', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...body }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

export async function startCheckout() {
  const { url } = await call('checkout');
  window.location.assign(url);
}

export async function openBillingPage() {
  const { url } = await call('portal', { pass: savedPass() });
  window.location.assign(url);
}

export const emailSignInLink = (email) => call('restore', { email });

// Run once when the app opens: finish a checkout or an emailed link if the address carries one, otherwise check
// that the saved pass still stands. Returns { pro, message }.
export async function checkPlan() {
  const params = new URLSearchParams(window.location.search);
  const session = params.get('checkout');
  const token = params.get('restore');
  if (session || token) {
    // Out of the address bar and history before anything else.
    window.history.replaceState(null, '', window.location.pathname);
    try {
      const data = session ? await call('activate', { session }) : await call('redeem', { token });
      savePass(data.pass);
      return { pro: true, message: 'Pro is on. Thank you.' };
    } catch (err) {
      return { pro: Boolean(savedPass()), message: err.message };
    }
  }
  const pass = savedPass();
  if (!pass) return { pro: false };
  try {
    const data = await call('status', { pass });
    savePass(data.pro ? data.pass : null);
    return { pro: data.pro, message: data.pro ? undefined : 'Your Pro subscription has ended.' };
  } catch {
    return { pro: true }; // cannot check right now: the server still decides what each request may do
  }
}
