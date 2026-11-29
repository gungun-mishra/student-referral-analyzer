// Turns whatever someone typed as their LinkedIn into a safe, clickable URL (or null).
// Anything with a non-http scheme (javascript:, data:, ...) is refused.
export function safeUrl(value) {
  const t = String(value || '').trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[a-z][a-z0-9+.\-]*:/i.test(t)) return null;
  return `https://${t}`;
}
