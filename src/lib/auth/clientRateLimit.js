"use client";

export async function checkAuthRateLimit(action, email = "") {
  try {
    const res = await fetch("/api/auth/rate-limit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, email }),
    });
    const json = await res.json().catch(() => null);
    if (res.status === 429) {
      const retryAfterSeconds = Number(json?.error?.details?.retryAfterSeconds) || 60;
      return {
        allowed: false,
        retryAfterSeconds,
        message:
          json?.error?.message ||
          `Too many attempts. Please wait ${retryAfterSeconds} seconds before trying again.`,
      };
    }
    return { allowed: true, retryAfterSeconds: 0, message: "" };
  } catch {
    return { allowed: true, retryAfterSeconds: 0, message: "" };
  }
}
