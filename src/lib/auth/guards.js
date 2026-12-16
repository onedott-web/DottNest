import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

function getBootstrapAdminIds() {
  const raw = process.env.ADMIN_BOOTSTRAP_USER_ID || "";
  return raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

/**
 * Verifies the active Supabase user via getUser() (cryptographically verified against Supabase Auth).
 */
export async function getAuthUser() {
  try {
    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user) return null;
    return data.user;
  } catch {
    return null;
  }
}

/**
 * Ensures a Prisma Profile row exists for the verified Supabase Auth user and returns it.
 */
export async function syncProfileFromUser(user) {
  if (!user?.id || !user?.email) return null;

  const email = user.email.trim().toLowerCase();
  const fullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.user_metadata?.user_name ||
    null;
  const avatarUrl = user.user_metadata?.avatar_url || user.user_metadata?.picture || null;
  const provider = user.app_metadata?.provider || "email";
  const emailVerified = Boolean(user.email_confirmed_at);
  const termsAcceptedAt = user.user_metadata?.terms_accepted_at
    ? new Date(user.user_metadata.terms_accepted_at)
    : null;
  const validTermsDate =
    termsAcceptedAt && !Number.isNaN(termsAcceptedAt.getTime()) ? termsAcceptedAt : null;
  const isBootstrapAdmin = getBootstrapAdminIds().includes(user.id);

  try {
    const existing = await prisma.profile.findUnique({ where: { id: user.id } });
    if (existing) {
      const updates = {
        email,
        lastSignInAt: new Date(),
        emailVerified,
        ...(validTermsDate && !existing.termsAcceptedAt ? { termsAcceptedAt: validTermsDate } : {}),
        ...(fullName && !existing.fullName ? { fullName } : {}),
        ...(avatarUrl && !existing.avatarUrl ? { avatarUrl } : {}),
        ...(isBootstrapAdmin && existing.role !== "OWNER" ? { role: "OWNER" } : {}),
      };
      return await prisma.profile.update({
        where: { id: user.id },
        data: updates,
      });
    }

    const profile = await prisma.profile.create({
      data: {
        id: user.id,
        email,
        fullName,
        avatarUrl,
        authProvider: provider,
        emailVerified,
        ...(validTermsDate ? { termsAcceptedAt: validTermsDate } : {}),
        role: isBootstrapAdmin ? "OWNER" : "USER",
        status: "ACTIVE",
        lastSignInAt: new Date(),
      },
    });

    // Attach any pending seat invites for this email automatically
    await prisma.seatInvite.updateMany({
      where: {
        invitedEmail: email,
        acceptedById: null,
        status: { in: ["PENDING", "VERIFIED"] },
      },
      data: {
        acceptedById: user.id,
      },
    });

    await recordUserActivity({
      userId: user.id,
      event: "SIGNUP",
      provider,
    });

    return profile;
  } catch (err) {
    console.error("[syncProfileFromUser] DB sync failed:", err?.message || err);
    return null;
  }
}

export async function getActiveProfile() {
  const user = await getAuthUser();
  if (!user) return { user: null, profile: null };
  const profile = await syncProfileFromUser(user);
  return { user, profile };
}

/**
 * Server Component / Layout guard for authenticated pages (e.g. /workspace).
 */
export async function requireUser(redirectTo = "/workspace") {
  const user = await getAuthUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(redirectTo)}`);
  }

  const profile = await syncProfileFromUser(user);
  if (profile && profile.status === "SUSPENDED") {
    redirect("/api/auth/suspended");
  }

  return { user, profile };
}

/**
 * Server Component / Layout guard for /admin pages.
 */
export async function requireAdmin(redirectTo = "/admin") {
  const { user, profile } = await requireUser(redirectTo);
  if (!profile || (profile.role !== "OWNER" && profile.role !== "ADMIN")) {
    redirect("/workspace");
  }
  return { user, profile };
}

/**
 * API route guard for authenticated endpoints.
 */
export async function requireApiUser() {
  const user = await getAuthUser();
  if (!user) {
    return { error: { code: "UNAUTHORIZED", message: "Authentication required.", status: 401 } };
  }
  const profile = await syncProfileFromUser(user);
  if (profile && profile.status === "SUSPENDED") {
    return { error: { code: "ACCOUNT_SUSPENDED", message: "This account is suspended.", status: 403 } };
  }
  return { user, profile };
}

/**
 * API route guard for /api/admin/* endpoints.
 */
export async function requireApiAdmin() {
  const auth = await requireApiUser();
  if (auth.error) return auth;
  if (!auth.profile || (auth.profile.role !== "OWNER" && auth.profile.role !== "ADMIN")) {
    return { error: { code: "FORBIDDEN", message: "Admin privileges required.", status: 403 } };
  }
  return auth;
}

/**
 * Record an admin action in AdminAuditLog.
 */
export async function recordAuditLog({ actorId, action, targetType, targetId = "system", metadata = null }) {
  try {
    await prisma.adminAuditLog.create({
      data: {
        actorId: actorId || null,
        action,
        targetType,
        targetId: targetId ? String(targetId) : "system",
        metadata: metadata ?? undefined,
      },
    });
  } catch (err) {
    console.error("[recordAuditLog] Failed:", err?.message || err);
  }
}

/**
 * Record a discrete user lifecycle event (SIGNUP, LOGIN, LOGOUT).
 */
export async function recordUserActivity({ userId, event, provider = null, userAgent = null }) {
  if (!userId || !event) return;
  try {
    await prisma.userActivityLog.create({
      data: {
        userId,
        event,
        provider: provider ? String(provider).slice(0, 40) : null,
        userAgent: userAgent ? String(userAgent).slice(0, 240) : null,
      },
    });
  } catch (err) {
    console.error("[recordUserActivity] Failed:", err?.message || err);
  }
}

/**
 * Upsert one compact daily usage row per user per UTC day (prevents log spam).
 */
export async function incrementDailyUsage({
  userId,
  deltaSeconds = 0,
  sessionDelta = 0,
  nestDelta = 0,
  exportDelta = 0,
}) {
  if (!userId) return null;
  const date = new Date().toISOString().slice(0, 10);
  const safeSeconds = Math.max(0, Math.min(300, Math.round(Number(deltaSeconds) || 0)));
  const safeSessions = Math.max(0, Math.min(10, Math.round(Number(sessionDelta) || 0)));
  const safeNests = Math.max(0, Math.min(20, Math.round(Number(nestDelta) || 0)));
  const safeExports = Math.max(0, Math.min(20, Math.round(Number(exportDelta) || 0)));

  try {
    return await prisma.userDailyUsage.upsert({
      where: {
        userId_date: { userId, date },
      },
      update: {
        activeSeconds: { increment: safeSeconds },
        sessionCount: { increment: safeSessions },
        nestCount: { increment: safeNests },
        exportCount: { increment: safeExports },
        lastActiveAt: new Date(),
      },
      create: {
        userId,
        date,
        activeSeconds: safeSeconds,
        sessionCount: safeSessions,
        nestCount: safeNests,
        exportCount: safeExports,
        lastActiveAt: new Date(),
      },
    });
  } catch (err) {
    console.error("[incrementDailyUsage] Failed:", err?.message || err);
    return null;
  }
}
