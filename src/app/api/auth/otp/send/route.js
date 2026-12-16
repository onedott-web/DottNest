import { ok, fail } from "@/lib/apiResponse";
import { prisma } from "@/lib/prisma";
import { checkAndConsumeRateLimit } from "@/lib/auth/rateLimit";
import { createEmailOtp } from "@/lib/auth/otp";
import { isPasswordValid } from "@/lib/auth/password";
import { isMailerConfigured, sendOtpEmail } from "@/lib/email/mailer";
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
    const purpose = body?.purpose === "PASSWORD_RESET" ? "PASSWORD_RESET" : body?.purpose === "SIGNUP" ? "SIGNUP" : "";
    const isResend = Boolean(body?.isResend);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail("INVALID_EMAIL", "Please enter a valid email address.", { status: 400 });
    }
    if (!purpose) {
      return fail("INVALID_PURPOSE", "Unsupported OTP purpose.", { status: 400 });
    }

    const rateAction =
      purpose === "PASSWORD_RESET"
        ? "forgot_password"
        : isResend
          ? "resend_verification"
          : "signup";

    const rate = checkAndConsumeRateLimit({
      action: rateAction,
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

    if (!isMailerConfigured()) {
      return fail(
        "MAILER_NOT_CONFIGURED",
        "Email service is not configured on the server yet. Add SMTP_USER and SMTP_PASS in .env.",
        { status: 503 },
      );
    }

    if (purpose === "SIGNUP") {
      if (!isResend && body?.acceptTerms !== true) {
        return fail("TERMS_REQUIRED", "Please accept the Terms and Privacy Policy to continue.", {
          status: 400,
        });
      }
      if (!isResend && body?.password !== undefined && !isPasswordValid(String(body.password))) {
        return fail("WEAK_PASSWORD", "Password does not meet the minimum security requirements.", {
          status: 400,
        });
      }

      const existingProfile = await prisma.profile.findUnique({ where: { email } });
      if (existingProfile?.emailVerified) {
        return fail(
          "EMAIL_EXISTS",
          "An account with this email already exists. Please sign in instead.",
          { status: 409 },
        );
      }

      const { code } = await createEmailOtp({ email, purpose: "SIGNUP" });
      await sendOtpEmail({ to: email, code, purpose: "SIGNUP" });

      return ok({ sent: true, purpose: "SIGNUP" }, { status: 200 });
    }

    // PASSWORD_RESET: never leak whether an email exists
    const profile = await prisma.profile.findUnique({ where: { email } });
    let accountExists = Boolean(profile);
    if (!accountExists) {
      try {
        const admin = getSupabaseAdminClient();
        const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 100 });
        accountExists = Boolean(data?.users?.some((u) => u.email?.toLowerCase() === email));
      } catch {
        accountExists = false;
      }
    }

    if (accountExists) {
      const { code } = await createEmailOtp({ email, purpose: "PASSWORD_RESET" });
      await sendOtpEmail({ to: email, code, purpose: "PASSWORD_RESET" });
    }

    return ok({ sent: true, purpose: "PASSWORD_RESET" }, { status: 200 });
  } catch (err) {
    return fail("INTERNAL_ERROR", err?.message || "Could not send verification code.", {
      status: 500,
    });
  }
}
