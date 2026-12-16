export const AUTH_RATE_LIMIT_WINDOW_MS = 60_000;
export const AUTH_RATE_LIMIT_MAX_REQUESTS = 2;

export const ALLOWED_AUTH_RATE_ACTIONS = new Set([
  "login",
  "signup",
  "forgot_password",
  "reset_password",
  "resend_verification",
]);

const storeKey = "__dottnest_auth_rate_limit_store__";
const store = globalThis[storeKey] || new Map();
if (!globalThis[storeKey]) {
  globalThis[storeKey] = store;
}

function pruneTimestamps(timestamps, now) {
  const cutoff = now - AUTH_RATE_LIMIT_WINDOW_MS;
  return timestamps.filter((ts) => ts > cutoff);
}

function cleanupExpired(now) {
  if (store.size < 500) return;
  for (const [key, list] of store.entries()) {
    const active = pruneTimestamps(list, now);
    if (active.length === 0) store.delete(key);
    else store.set(key, active);
  }
}

export function checkAndConsumeRateLimit({ action, ip = "local", email = "" }) {
  if (!ALLOWED_AUTH_RATE_ACTIONS.has(action)) {
    return { allowed: false, invalidAction: true, retryAfterSeconds: 0, remaining: 0 };
  }

  const now = Date.now();
  cleanupExpired(now);

  const normalizedIp = String(ip || "local").trim().toLowerCase() || "local";
  const normalizedEmail = String(email || "").trim().toLowerCase();

  const keys = [`${action}:ip:${normalizedIp}`];
  if (normalizedEmail) {
    keys.push(`${action}:email:${normalizedEmail}`);
  }

  let maxRetryMs = 0;
  let minRemaining = AUTH_RATE_LIMIT_MAX_REQUESTS;

  for (const key of keys) {
    const active = pruneTimestamps(store.get(key) || [], now);
    if (active.length >= AUTH_RATE_LIMIT_MAX_REQUESTS) {
      const oldest = active[0];
      const retryMs = Math.max(1000, oldest + AUTH_RATE_LIMIT_WINDOW_MS - now);
      if (retryMs > maxRetryMs) maxRetryMs = retryMs;
      minRemaining = 0;
    } else {
      const rem = AUTH_RATE_LIMIT_MAX_REQUESTS - active.length - 1;
      if (rem < minRemaining) minRemaining = rem;
    }
    store.set(key, active);
  }

  if (maxRetryMs > 0) {
    return {
      allowed: false,
      invalidAction: false,
      retryAfterSeconds: Math.ceil(maxRetryMs / 1000),
      remaining: 0,
    };
  }

  for (const key of keys) {
    const active = pruneTimestamps(store.get(key) || [], now);
    active.push(now);
    store.set(key, active);
  }

  return {
    allowed: true,
    invalidAction: false,
    retryAfterSeconds: 0,
    remaining: Math.max(0, minRemaining),
  };
}
