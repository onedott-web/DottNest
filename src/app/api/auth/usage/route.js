import { ok, fail } from "@/lib/apiResponse";
import { incrementDailyUsage, requireApiUser } from "@/lib/auth/guards";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request) {
  try {
    const auth = await requireApiUser();
    if (auth.error) {
      if (auth.error.code === "ACCOUNT_SUSPENDED") {
        const supabase = await getSupabaseServerClient();
        await supabase.auth.signOut();
      }
      return fail(auth.error.code, auth.error.message, { status: auth.error.status });
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const usage = await incrementDailyUsage({
      userId: auth.user.id,
      deltaSeconds: body?.deltaSeconds ?? 0,
      nestDelta: body?.nestDelta ?? 0,
      exportDelta: body?.exportDelta ?? 0,
    });

    return ok({ usage });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to record usage.", {
      status: 500,
      details: err?.message,
    });
  }
}
