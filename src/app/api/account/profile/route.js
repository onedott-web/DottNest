import { ok, fail } from "@/lib/apiResponse";
import { getActiveProfile } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function PATCH(request) {
  try {
    const { user, profile } = await getActiveProfile();
    if (!user || !profile) {
      return fail("UNAUTHORIZED", "Authentication required.", { status: 401 });
    }
    if (profile.status === "SUSPENDED" || profile.deletedAt) {
      return fail("FORBIDDEN", "Account is unavailable.", { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
    if (!fullName || fullName.length > 100) {
      return fail("INVALID_NAME", "Full name must be between 1 and 100 characters.", { status: 400 });
    }

    const updated = await prisma.profile.update({
      where: { id: user.id },
      data: { fullName },
      select: { id: true, email: true, fullName: true },
    });

    try {
      const admin = getSupabaseAdminClient();
      await admin.auth.admin.updateUserById(user.id, {
        user_metadata: { ...(user.user_metadata || {}), full_name: fullName },
      });
    } catch {
      // Profile table is updated; metadata sync is best-effort
    }

    return ok({ profile: updated });
  } catch (err) {
    return fail("INTERNAL_ERROR", err?.message || "Could not update profile.", { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const { user, profile } = await getActiveProfile();
    if (!user || !profile) {
      return fail("UNAUTHORIZED", "Authentication required.", { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    if (body?.confirm !== "DELETE") {
      return fail("CONFIRMATION_REQUIRED", 'Type "DELETE" to confirm account deletion.', { status: 400 });
    }

    // Soft-delete: preserve Profile, UserDailyUsage, UserActivityLog, and WorkspaceSettings
    await prisma.profile.update({
      where: { id: user.id },
      data: {
        deletedAt: new Date(),
        status: "SUSPENDED",
      },
    });

    try {
      const admin = getSupabaseAdminClient();
      await admin.auth.admin.updateUserById(user.id, {
        ban_duration: "876000h",
      });
    } catch {
      // Soft delete in Prisma already blocks access
    }

    return ok({ deleted: true });
  } catch (err) {
    return fail("INTERNAL_ERROR", err?.message || "Could not delete account.", { status: 500 });
  }
}
