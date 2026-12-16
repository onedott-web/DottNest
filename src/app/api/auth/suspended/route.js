import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request) {
  try {
    const supabase = await getSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {
    // Best-effort cookie clear
  }
  const url = new URL("/login?error=account_suspended", request.url);
  return NextResponse.redirect(url);
}
