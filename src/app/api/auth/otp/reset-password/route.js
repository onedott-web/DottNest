import { ok, fail } from "@/lib/apiResponse";
import { prisma } from "@/lib/prisma";
import { verifyEmailOtp } from "@/lib/auth/otp";
import { isPasswordValid } from "@/lib/auth/password";
import { checkAndConsumeRateLimit } from "@/lib/auth/rateLimit";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") || request.headers.get("cf-connecting-ip") || "local";
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail("INVALID_EMAIL", "Please enter a valid email address.", { status: 400 });
    }
    if (!isPasswordValid(password)) {
      return fail("WEAK_PASSWORD", "Password does not meet the minimum security requirements.", {
        status: 400,
      });
    }

    const rate = checkAndConsumeRateLimit({
      action: "reset_password",
      ip: getClientIp(request),
      email,
    });
    if (!rate.allowed) {
      return fail(
        "RATE_LIMITED",
        `Too many attempts. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
        {
          status: 429,
          details: { retryAfterSeconds: rate.retryAfterSeconds },
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    const otpResult = await verifyEmailOtp({ email, purpose: "PASSWORD_RESET", code });
    if (!otpResult.valid) {
      return fail(otpResult.reason || "INVALID_OTP", otpResult.message, { status: 400 });
    }

    const admin = getSupabaseAdminClient();
    const profile = await prisma.profile.findUnique({ where: { email } });
    let userId = profile?.id || "";

    if (!userId) {
      const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const found = listData?.users?.find((u) => u.email?.toLowerCase() === email);
      userId = found?.id || "";
    }

    if (!userId) {
      return fail("INVALID_OTP", "No matching account found for this reset request.", { status: 400 });
    }

    const { error: updErr } = await admin.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
    });

    if (updErr) {
      return fail("RESET_FAILED", updErr.message || "Could not update password.", { status: 400 });
    }

    return ok({ updated: true }, { status: 200 });
  } catch (err) {
    return fail("INTERNAL_ERROR", err?.message || "Password reset failed.", { status: 500 });
  }
}
