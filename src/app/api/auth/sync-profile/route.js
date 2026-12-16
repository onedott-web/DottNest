import { ok, fail } from "@/lib/apiResponse";
import { getAuthUser, incrementDailyUsage, recordUserActivity, syncProfileFromUser } from "@/lib/auth/guards";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return fail("UNAUTHORIZED", "Authentication required.", { status: 401 });
    }

    let logLogin = false;
    try {
      const body = await request.json();
      logLogin = Boolean(body?.logLogin);
    } catch {
      // Optional JSON body
    }

    const profile = await syncProfileFromUser(user);
    if (profile?.status === "SUSPENDED") {
      const supabase = await getSupabaseServerClient();
      await supabase.auth.signOut();
      return fail("ACCOUNT_SUSPENDED", "Your account is currently suspended. Contact helloonedott@gmail.com for assistance.", {
        status: 403,
      });
    }
    if (logLogin) {
      await Promise.all([
        recordUserActivity({
          userId: user.id,
          event: "LOGIN",
          provider: user.app_metadata?.provider || "email",
          userAgent: request.headers.get("user-agent"),
        }),
        incrementDailyUsage({ userId: user.id, sessionDelta: 1 }),
      ]);
    }

    return ok({ profile });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to sync profile.", {
      status: 500,
      details: err?.message,
    });
  }
}
