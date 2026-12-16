import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { incrementDailyUsage, recordUserActivity, syncProfileFromUser } from "@/lib/auth/guards";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  const oauthError = searchParams.get("error");
  const next = searchParams.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/workspace";

  if (oauthError) {
    const mapped = oauthError === "access_denied" ? "oauth_cancelled" : "oauth_callback_failed";
    return NextResponse.redirect(`${origin}/login?error=${mapped}`);
  }

  if (!code && !(tokenHash && otpType)) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  try {
    const supabase = await getSupabaseServerClient();
    const result = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType });

    const { data, error } = result;
    if (error || !data?.user) {
      return NextResponse.redirect(`${origin}/login?error=oauth_callback_failed`);
    }

    const profile = await syncProfileFromUser(data.user);
    if (profile?.status === "SUSPENDED") {
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/login?error=account_suspended`);
    }

    await Promise.all([
      recordUserActivity({
        userId: data.user.id,
        event: "LOGIN",
        provider: data.user.app_metadata?.provider || "oauth",
        userAgent: request.headers.get("user-agent"),
      }),
      incrementDailyUsage({ userId: data.user.id, sessionDelta: 1 }),
    ]);

    const targetPath = otpType === "recovery" ? "/reset-password" : safeNext;
    return NextResponse.redirect(`${origin}${targetPath}`);
  } catch {
    return NextResponse.redirect(`${origin}/login?error=oauth_callback_failed`);
  }
}
