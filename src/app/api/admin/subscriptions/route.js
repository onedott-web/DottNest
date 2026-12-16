import { ok, fail, parsePagination, buildPagination } from "@/lib/apiResponse";
import { requireApiAdmin, recordAuditLog } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

const VALID_SUB_STATUSES = new Set(["TRIALING", "ACTIVE", "PAST_DUE", "CANCELED"]);

export async function GET(request) {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 100 });
    const status = (searchParams.get("status") || "").trim().toUpperCase();
    const search = (searchParams.get("search") || "").trim();

    const where = {};
    if (VALID_SUB_STATUSES.has(status)) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { owner: { email: { contains: search, mode: "insensitive" } } },
        { owner: { fullName: { contains: search, mode: "insensitive" } } },
        { plan: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [total, subscriptions] = await Promise.all([
      prisma.subscription.count({ where }),
      prisma.subscription.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          owner: { select: { id: true, email: true, fullName: true } },
          plan: { select: { id: true, slug: true, name: true, maxSeats: true } },
          seatInvites: {
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              invitedEmail: true,
              status: true,
              verifiedAt: true,
              createdAt: true,
            },
          },
        },
      }),
    ]);

    return ok(
      { subscriptions },
      { pagination: buildPagination({ page, limit, total }) }
    );
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to load subscriptions.", {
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
    const ownerEmail = String(body?.ownerEmail || "").trim().toLowerCase();
    const planSlug = String(body?.planSlug || body?.planCode || "").trim().toLowerCase();
    const status = VALID_SUB_STATUSES.has(body?.status) ? body.status : "ACTIVE";

    if (!ownerEmail || !planSlug) {
      return fail("VALIDATION_ERROR", "ownerEmail and planSlug are required.", { status: 400 });
    }

    const [owner, plan] = await Promise.all([
      prisma.profile.findUnique({ where: { email: ownerEmail } }),
      prisma.plan.findUnique({ where: { slug: planSlug } }),
    ]);

    if (!owner) {
      return fail("NOT_FOUND", `No user profile found for ${ownerEmail}.`, { status: 404 });
    }
    if (!plan) {
      return fail("NOT_FOUND", `No plan found with slug "${planSlug}".`, { status: 404 });
    }

    const seatsLimit =
      body?.seatsLimit !== undefined && body?.seatsLimit !== ""
        ? Math.max(1, Math.round(Number(body.seatsLimit)))
        : plan.maxSeats;

    const subscription = await prisma.subscription.create({
      data: {
        ownerId: owner.id,
        planId: plan.id,
        status,
        seatsLimit,
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
      include: {
        owner: { select: { id: true, email: true, fullName: true } },
        plan: { select: { id: true, slug: true, name: true, maxSeats: true } },
      },
    });

    await recordAuditLog({
      actorId: auth.profile.id,
      action: "SUBSCRIPTION_CREATED",
      targetType: "Subscription",
      targetId: subscription.id,
      metadata: { ownerEmail, planSlug, status },
    });

    return ok({ subscription }, { status: 201 });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to create subscription.", {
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
    const { id, status, seatsLimit } = body || {};
    if (!id) {
      return fail("VALIDATION_ERROR", "Subscription id is required.", { status: 400 });
    }
    if (status !== undefined && !VALID_SUB_STATUSES.has(status)) {
      return fail("VALIDATION_ERROR", "Invalid subscription status.", { status: 400 });
    }

    const updated = await prisma.subscription.update({
      where: { id },
      data: {
        ...(status !== undefined ? { status } : {}),
        ...(seatsLimit !== undefined && seatsLimit !== ""
          ? { seatsLimit: Math.max(1, Math.round(Number(seatsLimit))) }
          : {}),
      },
    });

    await recordAuditLog({
      actorId: auth.profile.id,
      action: "SUBSCRIPTION_UPDATED",
      targetType: "Subscription",
      targetId: id,
      metadata: { status: updated.status, seatsLimit: updated.seatsLimit },
    });

    return ok({ subscription: updated });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to update subscription.", {
      status: 500,
      details: err?.message,
    });
  }
}
