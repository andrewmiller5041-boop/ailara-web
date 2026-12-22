// A random ID for this browser, used by the server to count today's AI questions. It identifies nobody.
export function deviceId() {
  try {
    let id = localStorage.getItem('ailara:deviceId');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('ailara:deviceId', id);
    }
    return id;
  } catch {
    return undefined;
  }
}
