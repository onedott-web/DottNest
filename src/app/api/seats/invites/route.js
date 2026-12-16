import crypto from "node:crypto";
import { ok, fail, parsePagination, buildPagination } from "@/lib/apiResponse";
import { requireApiUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

const GMAIL_REGEX = /^[^\s@]+@(gmail\.com|googlemail\.com)$/i;

export async function GET(request) {
  const auth = await requireApiUser();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 50 });

    const subscription = await prisma.subscription.findFirst({
      where: {
        ownerId: auth.profile.id,
        status: { in: ["ACTIVE", "TRIALING"] },
      },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    });

    if (!subscription) {
      return ok(
        { subscription: null, invites: [] },
        { pagination: buildPagination({ page, limit, total: 0 }) }
      );
    }

    const [total, invites] = await Promise.all([
      prisma.seatInvite.count({ where: { subscriptionId: subscription.id } }),
      prisma.seatInvite.findMany({
        where: { subscriptionId: subscription.id },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return ok(
      { subscription, invites },
      { pagination: buildPagination({ page, limit, total }) }
    );
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to load shared seats.", {
      status: 500,
      details: err?.message,
    });
  }
}

export async function POST(request) {
  const auth = await requireApiUser();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const body = await request.json();
    const invitedEmail = String(body?.invitedEmail || "").trim().toLowerCase();

    if (!GMAIL_REGEX.test(invitedEmail)) {
      return fail("VALIDATION_ERROR", "Please enter a valid @gmail.com address.", { status: 400 });
    }
    if (invitedEmail === auth.profile.email.toLowerCase()) {
      return fail("VALIDATION_ERROR", "You already own this subscription.", { status: 400 });
    }

    const subscription = await prisma.subscription.findFirst({
      where: {
        ownerId: auth.profile.id,
        status: { in: ["ACTIVE", "TRIALING"] },
      },
      include: {
        plan: true,
        seatInvites: { where: { status: { in: ["PENDING", "VERIFIED"] } } },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!subscription) {
      return fail("FORBIDDEN", "An active multi-seat subscription is required to invite team members.", {
        status: 403,
      });
    }

    const maxSeats = subscription.seatsLimit || subscription.plan.maxSeats;
    if (1 + subscription.seatInvites.length >= maxSeats) {
      return fail("CONFLICT", `All ${maxSeats} seats on your ${subscription.plan.name} plan are used.`, {
        status: 409,
      });
    }

    const invite = await prisma.seatInvite.create({
      data: {
        subscriptionId: subscription.id,
        invitedEmail,
        invitedById: auth.profile.id,
        token: crypto.randomBytes(24).toString("hex"),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return ok({ invite }, { status: 201 });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to send seat invite.", {
      status: 500,
      details: err?.message,
    });
  }
}
