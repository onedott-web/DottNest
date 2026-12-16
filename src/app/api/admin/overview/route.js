import { ok, fail } from "@/lib/apiResponse";
import { requireApiAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

function buildLastNDays(n = 14) {
  const days = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const date = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    days.push({ date, label, activeMinutes: 0, sessions: 0, logins: 0 });
  }
  return days;
}

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const days = buildLastNDays(14);
    const startDate = days[0].date;
    const todayDate = days[days.length - 1].date;
    const startDateTime = new Date(`${startDate}T00:00:00.000Z`);

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      activeSubscriptions,
      pendingInvites,
      usageTotals,
      activeTodayCount,
      dailyUsageRows,
      recentActivityRows,
      recentUsers,
      providerGroups,
      activityLogs14d,
    ] = await Promise.all([
      prisma.profile.count(),
      prisma.profile.count({ where: { status: "ACTIVE" } }),
      prisma.profile.count({ where: { status: "SUSPENDED" } }),
      prisma.subscription.count({ where: { status: { in: ["ACTIVE", "TRIALING"] } } }),
      prisma.seatInvite.count({ where: { status: "PENDING" } }),
      prisma.userDailyUsage.aggregate({
        _sum: { activeSeconds: true, sessionCount: true },
      }),
      prisma.userDailyUsage.count({ where: { date: todayDate } }),
      prisma.userDailyUsage.groupBy({
        by: ["date"],
        where: { date: { gte: startDate } },
        _sum: { activeSeconds: true, sessionCount: true },
      }),
      prisma.userActivityLog.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, email: true, fullName: true } },
        },
      }),
      prisma.profile.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          authProvider: true,
          emailVerified: true,
          lastSignInAt: true,
          createdAt: true,
        },
      }),
      prisma.profile.groupBy({
        by: ["authProvider"],
        _count: { id: true },
      }),
      prisma.userActivityLog.findMany({
        where: {
          createdAt: { gte: startDateTime },
          event: "LOGIN",
        },
        select: { createdAt: true },
      }),
    ]);

    const chartMap = new Map(days.map((d) => [d.date, d]));
    for (const row of dailyUsageRows) {
      const target = chartMap.get(row.date);
      if (target) {
        target.activeMinutes = Math.round((row._sum.activeSeconds || 0) / 60);
        target.sessions = row._sum.sessionCount || 0;
      }
    }
    for (const log of activityLogs14d) {
      const dateKey = log.createdAt.toISOString().slice(0, 10);
      const target = chartMap.get(dateKey);
      if (target) {
        target.logins += 1;
      }
    }

    return ok({
      metrics: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        activeToday: activeTodayCount,
        totalUsageSeconds: usageTotals._sum.activeSeconds || 0,
        totalSessions: usageTotals._sum.sessionCount || 0,
        activeSubscriptions,
        pendingInvites,
      },
      dailyChart: days,
      providerBreakdown: providerGroups.map((g) => ({
        provider: g.authProvider || "email",
        count: g._count.id,
      })),
      recentActivity: recentActivityRows,
      recentUsers,
    });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to load admin overview.", {
      status: 500,
      details: err?.message,
    });
  }
}
