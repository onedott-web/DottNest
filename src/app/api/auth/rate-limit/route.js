import { ok, fail } from "@/lib/apiResponse";
import {
  AUTH_RATE_LIMIT_MAX_REQUESTS,
  AUTH_RATE_LIMIT_WINDOW_MS,
  checkAndConsumeRateLimit,
} from "@/lib/auth/rateLimit";

function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip") ||
    "local"
  );
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const action = typeof body?.action === "string" ? body.action.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    const result = checkAndConsumeRateLimit({
      action,
      ip: getClientIp(request),
      email,
    });

    if (result.invalidAction) {
      return fail("INVALID_ACTION", "Unsupported rate-limit action.", { status: 400 });
    }

    if (!result.allowed) {
      return fail(
        "RATE_LIMITED",
        `Too many attempts. Please wait ${result.retryAfterSeconds} seconds before trying again.`,
        {
          status: 429,
          details: {
            retryAfterSeconds: result.retryAfterSeconds,
            limit: AUTH_RATE_LIMIT_MAX_REQUESTS,
            windowSeconds: Math.round(AUTH_RATE_LIMIT_WINDOW_MS / 1000),
          },
          headers: {
            "Retry-After": String(result.retryAfterSeconds),
            "Cache-Control": "no-store",
          },
        },
      );
    }

    return ok(
      {
        allowed: true,
        remaining: result.remaining,
        limit: AUTH_RATE_LIMIT_MAX_REQUESTS,
        windowSeconds: Math.round(AUTH_RATE_LIMIT_WINDOW_MS / 1000),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return fail("INTERNAL_ERROR", "Rate limit check failed.", { status: 500 });
  }
}
