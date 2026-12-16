import { ok, fail, parsePagination, buildPagination } from "@/lib/apiResponse";
import { requireApiAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

function buildLast14Days() {
  const days = [];
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const date = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    days.push({ date, label, activeMinutes: 0, sessions: 0 });
  }
  return days;
}

export async function GET(request, context) {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const { id } = await context.params;
    if (!id) {
      return fail("VALIDATION_ERROR", "User id is required.", { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 100 });
    const eventFilter = (searchParams.get("event") || "").trim().toUpperCase();

    const user = await prisma.profile.findUnique({
      where: { id },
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
    });

    if (!user) {
      return fail("NOT_FOUND", "User not found.", { status: 404 });
    }

    const days = buildLast14Days();
    const startDate = days[0].date;

    const logWhere = {
      userId: id,
      ...(["SIGNUP", "LOGIN", "LOGOUT"].includes(eventFilter) ? { event: eventFilter } : {}),
    };

    const [usageAgg, usageRows, totalLogs, activityLogs] = await Promise.all([
      prisma.userDailyUsage.aggregate({
        where: { userId: id },
        _sum: { activeSeconds: true, sessionCount: true, nestCount: true, exportCount: true },
      }),
      prisma.userDailyUsage.findMany({
        where: { userId: id, date: { gte: startDate } },
        orderBy: { date: "asc" },
      }),
      prisma.userActivityLog.count({ where: logWhere }),
      prisma.userActivityLog.findMany({
        where: logWhere,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const dayMap = new Map(days.map((d) => [d.date, d]));
    for (const row of usageRows) {
      const target = dayMap.get(row.date);
      if (target) {
        target.activeMinutes = Math.round((row.activeSeconds || 0) / 60);
        target.sessions = row.sessionCount || 0;
      }
    }

    return ok(
      {
        user,
        usageSummary: {
          totalActiveSeconds: usageAgg._sum.activeSeconds || 0,
          totalSessions: usageAgg._sum.sessionCount || 0,
          totalNests: usageAgg._sum.nestCount || 0,
          totalExports: usageAgg._sum.exportCount || 0,
        },
        dailyUsage: days,
        activityLogs,
      },
      { pagination: buildPagination({ page, limit, total: totalLogs }) }
    );
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to load user details.", {
      status: 500,
      details: err?.message,
    });
  }
}
