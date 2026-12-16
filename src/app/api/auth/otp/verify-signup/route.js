import { ok, fail } from "@/lib/apiResponse";
import { verifyEmailOtp } from "@/lib/auth/otp";
import { isPasswordValid } from "@/lib/auth/password";
import { recordUserActivity, syncProfileFromUser } from "@/lib/auth/guards";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const code = typeof body?.code === "string" ? body.code : "";
    const acceptTerms = body?.acceptTerms === true;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail("INVALID_EMAIL", "Please enter a valid email address.", { status: 400 });
    }
    if (!fullName) {
      return fail("INVALID_NAME", "Please enter your full name.", { status: 400 });
    }
    if (!acceptTerms) {
      return fail("TERMS_REQUIRED", "Please accept the Terms and Privacy Policy to continue.", {
        status: 400,
      });
    }
    if (!isPasswordValid(password)) {
      return fail("WEAK_PASSWORD", "Password does not meet the minimum security requirements.", {
        status: 400,
      });
    }

    const otpResult = await verifyEmailOtp({ email, purpose: "SIGNUP", code });
    if (!otpResult.valid) {
      return fail(otpResult.reason || "INVALID_OTP", otpResult.message, { status: 400 });
    }

    const acceptedAt = new Date().toISOString();
    const admin = getSupabaseAdminClient();
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        terms_accepted_at: acceptedAt,
      },
    });

    let authUser = created?.user || null;

    if (createErr) {
      if (/already|exists|registered/i.test(createErr.message)) {
        const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
        const existing = listData?.users?.find((u) => u.email?.toLowerCase() === email);
        if (!existing) {
          return fail("EMAIL_EXISTS", "An account with this email already exists. Please sign in instead.", {
            status: 409,
          });
        }
        if (existing.email_confirmed_at) {
          return fail("EMAIL_EXISTS", "An account with this email already exists. Please sign in instead.", {
            status: 409,
          });
        }
        const { data: updated, error: updErr } = await admin.auth.admin.updateUserById(existing.id, {
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
            terms_accepted_at: acceptedAt,
          },
        });
        if (updErr || !updated?.user) {
          return fail("SIGNUP_FAILED", "Could not complete account creation. Please try again.", {
            status: 500,
          });
        }
        authUser = updated.user;
      } else {
        return fail("SIGNUP_FAILED", createErr.message || "Could not create account.", {
          status: 400,
        });
      }
    }

    if (authUser) {
      await syncProfileFromUser(authUser);
      await recordUserActivity({
        userId: authUser.id,
        event: "SIGNUP",
        provider: "email",
        userAgent: request.headers.get("user-agent"),
      });
    }

    return ok({ verified: true }, { status: 201 });
  } catch (err) {
    return fail("INTERNAL_ERROR", err?.message || "Verification failed.", { status: 500 });
  }
}
