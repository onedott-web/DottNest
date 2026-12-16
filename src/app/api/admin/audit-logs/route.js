import { ok, fail, parsePagination, buildPagination } from "@/lib/apiResponse";
import { requireApiAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

export async function GET(request) {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 25, maxLimit: 100 });
    const type = (searchParams.get("type") || "activity").trim().toLowerCase();
    const filter = (searchParams.get("filter") || searchParams.get("action") || "").trim();

    if (type === "audit") {
      const where = filter ? { action: { contains: filter, mode: "insensitive" } } : {};
      const [total, logs] = await Promise.all([
        prisma.adminAuditLog.count({ where }),
        prisma.adminAuditLog.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          include: {
            actor: { select: { id: true, email: true, fullName: true } },
          },
        }),
      ]);

      return ok(
        { type: "audit", logs },
        { pagination: buildPagination({ page, limit, total }) }
      );
    }

    const upperFilter = filter.toUpperCase();
    const where = {};
    if (["SIGNUP", "LOGIN", "LOGOUT"].includes(upperFilter)) {
      where.event = upperFilter;
    } else if (filter) {
      where.user = {
        OR: [
          { email: { contains: filter, mode: "insensitive" } },
          { fullName: { contains: filter, mode: "insensitive" } },
        ],
      };
    }

    const [total, activityLogs] = await Promise.all([
      prisma.userActivityLog.count({ where }),
      prisma.userActivityLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, email: true, fullName: true, role: true } },
        },
      }),
    ]);

    return ok(
      { type: "activity", activityLogs },
      { pagination: buildPagination({ page, limit, total }) }
    );
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to load logs.", {
      status: 500,
      details: err?.message,
    });
  }
}
