import { ok, fail, parsePagination, buildPagination } from "@/lib/apiResponse";
import { requireApiAdmin, recordAuditLog } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

const VALID_ROLES = new Set(["OWNER", "ADMIN", "USER"]);
const VALID_STATUSES = new Set(["ACTIVE", "SUSPENDED"]);

export async function GET(request) {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 100 });
    const search = (searchParams.get("search") || "").trim();
    const role = (searchParams.get("role") || "").trim().toUpperCase();
    const status = (searchParams.get("status") || "").trim().toUpperCase();

    const where = {};
    if (search) {
      where.OR = [
        { email: { contains: search, mode: "insensitive" } },
        { fullName: { contains: search, mode: "insensitive" } },
      ];
    }
    if (VALID_ROLES.has(role)) {
      where.role = role;
    }
    if (VALID_STATUSES.has(status)) {
      where.status = status;
    }

    const [total, users] = await Promise.all([
      prisma.profile.count({ where }),
      prisma.profile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          fullName: true,
          avatarUrl: true,
          role: true,
          status: true,
          authProvider: true,
          emailVerified: true,
          lastSignInAt: true,
          createdAt: true,
        },
      }),
    ]);

    const userIds = users.map((u) => u.id);
    const usageSums = userIds.length
      ? await prisma.userDailyUsage.groupBy({
          by: ["userId"],
          where: { userId: { in: userIds } },
          _sum: { activeSeconds: true, sessionCount: true },
        })
      : [];

    const usageMap = new Map(
      usageSums.map((row) => [
        row.userId,
        {
          totalActiveSeconds: row._sum.activeSeconds || 0,
          totalSessions: row._sum.sessionCount || 0,
        },
      ])
    );

    const enrichedUsers = users.map((u) => ({
      ...u,
      totalActiveSeconds: usageMap.get(u.id)?.totalActiveSeconds || 0,
      totalSessions: usageMap.get(u.id)?.totalSessions || 0,
    }));

    return ok(
      { users: enrichedUsers },
      { pagination: buildPagination({ page, limit, total }) }
    );
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to load users.", {
      status: 500,
      details: err?.message,
    });
  }
}

export async function PATCH(request) {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const body = await request.json();
    const { userId, status, fullName } = body || {};
    if (!userId || typeof userId !== "string") {
      return fail("VALIDATION_ERROR", "userId is required.", { status: 400 });
    }

    const target = await prisma.profile.findUnique({ where: { id: userId } });
    if (!target) {
      return fail("NOT_FOUND", "User profile not found.", { status: 404 });
    }

    if (userId === auth.profile.id && status === "SUSPENDED") {
      return fail("CONFLICT", "You cannot suspend your own active admin account.", { status: 409 });
    }

    if (status !== undefined && !VALID_STATUSES.has(status)) {
      return fail("VALIDATION_ERROR", "Invalid status.", { status: 400 });
    }

    const updated = await prisma.profile.update({
      where: { id: userId },
      data: {
        ...(status !== undefined ? { status } : {}),
        ...(fullName !== undefined ? { fullName: String(fullName).trim() || null } : {}),
      },
    });

    await recordAuditLog({
      actorId: auth.profile.id,
      action: "USER_UPDATED",
      targetType: "Profile",
      targetId: userId,
      metadata: {
        previousStatus: target.status,
        nextStatus: updated.status,
      },
    });

    return ok({ user: updated });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to update user.", {
      status: 500,
      details: err?.message,
    });
  }
}
