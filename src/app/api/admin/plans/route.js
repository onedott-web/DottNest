import { ok, fail, parsePagination, buildPagination } from "@/lib/apiResponse";
import { requireApiAdmin, recordAuditLog } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

export async function GET(request) {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 100 });
    const search = (searchParams.get("search") || "").trim();
    const activeOnly = searchParams.get("active") === "true";

    const where = {};
    if (search) {
      where.OR = [
        { slug: { contains: search, mode: "insensitive" } },
        { name: { contains: search, mode: "insensitive" } },
      ];
    }
    if (activeOnly) {
      where.isActive = true;
    }

    const [total, plans] = await Promise.all([
      prisma.plan.count({ where }),
      prisma.plan.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        include: {
          _count: { select: { subscriptions: true } },
        },
      }),
    ]);

    return ok(
      { plans },
      { pagination: buildPagination({ page, limit, total }) }
    );
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to load plans.", {
      status: 500,
      details: err?.message,
    });
  }
}

export async function POST(request) {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const body = await request.json();
    const slug = String(body?.slug || body?.code || "").trim().toLowerCase().replace(/[^a-z0-9-_]/g, "");
    const name = String(body?.name || "").trim();
    const description = body?.description ? String(body.description).trim() : null;
    const priceMonthlyUsd = Math.max(0, Math.round(Number(body?.priceMonthlyUsd ?? 0)));
    const priceMonthlyInr = Math.max(0, Math.round(Number(body?.priceMonthlyInr ?? 0)));
    const maxSeats = Math.max(1, Math.round(Number(body?.maxSeats ?? 1)));
    const maxSheetsPerJob = Math.max(1, Math.round(Number(body?.maxSheetsPerJob ?? 20)));
    const sortOrder = Math.round(Number(body?.sortOrder ?? 10));
    const isActive = body?.isActive !== false;
    const featuresJson = body?.featuresJson ?? body?.features ?? null;

    if (!slug || !name) {
      return fail("VALIDATION_ERROR", "Plan slug and name are required.", { status: 400 });
    }

    const existing = await prisma.plan.findUnique({ where: { slug } });
    if (existing) {
      return fail("CONFLICT", `Plan slug "${slug}" already exists.`, { status: 409 });
    }

    const plan = await prisma.plan.create({
      data: {
        slug,
        name,
        description,
        priceMonthlyUsd,
        priceMonthlyInr,
        maxSeats,
        maxSheetsPerJob,
        sortOrder,
        isActive,
        featuresJson,
      },
    });

    await recordAuditLog({
      actorId: auth.profile.id,
      action: "PLAN_CREATED",
      targetType: "Plan",
      targetId: plan.id,
      metadata: { slug: plan.slug, maxSeats: plan.maxSeats },
    });

    return ok({ plan }, { status: 201 });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to create plan.", {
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
    const { id, name, description, priceMonthlyUsd, priceMonthlyInr, maxSeats, maxSheetsPerJob, isActive, sortOrder, featuresJson } = body || {};
    if (!id || typeof id !== "string") {
      return fail("VALIDATION_ERROR", "Plan id is required.", { status: 400 });
    }

    const existing = await prisma.plan.findUnique({ where: { id } });
    if (!existing) {
      return fail("NOT_FOUND", "Plan not found.", { status: 404 });
    }

    const updated = await prisma.plan.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(description !== undefined ? { description: description ? String(description).trim() : null } : {}),
        ...(priceMonthlyUsd !== undefined ? { priceMonthlyUsd: Math.max(0, Math.round(Number(priceMonthlyUsd))) } : {}),
        ...(priceMonthlyInr !== undefined ? { priceMonthlyInr: Math.max(0, Math.round(Number(priceMonthlyInr))) } : {}),
        ...(maxSeats !== undefined ? { maxSeats: Math.max(1, Math.round(Number(maxSeats))) } : {}),
        ...(maxSheetsPerJob !== undefined ? { maxSheetsPerJob: Math.max(1, Math.round(Number(maxSheetsPerJob))) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
        ...(sortOrder !== undefined ? { sortOrder: Math.round(Number(sortOrder)) } : {}),
        ...(featuresJson !== undefined ? { featuresJson } : {}),
      },
    });

    await recordAuditLog({
      actorId: auth.profile.id,
      action: "PLAN_UPDATED",
      targetType: "Plan",
      targetId: id,
      metadata: { slug: updated.slug, isActive: updated.isActive, maxSeats: updated.maxSeats },
    });

    return ok({ plan: updated });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to update plan.", {
      status: 500,
      details: err?.message,
    });
  }
}
