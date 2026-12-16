import crypto from "node:crypto";
import { ok, fail, parsePagination, buildPagination } from "@/lib/apiResponse";
import { requireApiAdmin, recordAuditLog } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

const GMAIL_REGEX = /^[^\s@]+@(gmail\.com|googlemail\.com)$/i;

export async function GET(request) {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 100 });
    const subscriptionId = (searchParams.get("subscriptionId") || "").trim();

    const where = subscriptionId ? { subscriptionId } : {};

    const [total, invites] = await Promise.all([
      prisma.seatInvite.count({ where }),
      prisma.seatInvite.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          subscription: {
            select: {
              id: true,
              owner: { select: { email: true, fullName: true } },
              plan: { select: { name: true, slug: true } },
            },
          },
          invitedBy: { select: { id: true, email: true } },
          acceptedBy: { select: { id: true, email: true, fullName: true } },
        },
      }),
    ]);

    return ok(
      { invites },
      { pagination: buildPagination({ page, limit, total }) }
    );
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to load seat invites.", {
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
    const subscriptionId = String(body?.subscriptionId || "").trim();
    const invitedEmail = String(body?.invitedEmail || "").trim().toLowerCase();

    if (!subscriptionId || !invitedEmail) {
      return fail("VALIDATION_ERROR", "subscriptionId and invitedEmail are required.", { status: 400 });
    }
    if (!GMAIL_REGEX.test(invitedEmail)) {
      return fail("VALIDATION_ERROR", "Only verified Gmail addresses (@gmail.com) are allowed for shared seats.", {
        status: 400,
      });
    }

    const subscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: {
        plan: true,
        seatInvites: { where: { status: { in: ["PENDING", "VERIFIED"] } } },
      },
    });

    if (!subscription) {
      return fail("NOT_FOUND", "Subscription not found.", { status: 404 });
    }

    const maxSeats = subscription.seatsLimit || subscription.plan.maxSeats;
    const activeInvitedCount = subscription.seatInvites.length;
    if (1 + activeInvitedCount >= maxSeats) {
      return fail("CONFLICT", `Seat limit reached (${maxSeats} total seats on ${subscription.plan.name}).`, {
        status: 409,
      });
    }

    const existingUser = await prisma.profile.findUnique({ where: { email: invitedEmail } });
    const token = crypto.randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invite = await prisma.seatInvite.upsert({
      where: {
        subscriptionId_invitedEmail: {
          subscriptionId,
          invitedEmail,
        },
      },
      update: {
        status: "PENDING",
        token,
        expiresAt,
        invitedById: auth.profile.id,
        acceptedById: existingUser?.id || null,
      },
      create: {
        subscriptionId,
        invitedEmail,
        invitedById: auth.profile.id,
        acceptedById: existingUser?.id || null,
        token,
        expiresAt,
      },
    });

    await recordAuditLog({
      actorId: auth.profile.id,
      action: "SEAT_INVITE_CREATED",
      targetType: "SeatInvite",
      targetId: invite.id,
      metadata: { subscriptionId, invitedEmail },
    });

    return ok({ invite }, { status: 201 });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to create seat invite.", {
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
    const { id, action } = body || {};
    if (!id || !["REVOKE", "VERIFY"].includes(action)) {
      return fail("VALIDATION_ERROR", "id and valid action (REVOKE or VERIFY) are required.", { status: 400 });
    }

    const data =
      action === "REVOKE"
        ? { status: "REVOKED" }
        : { status: "VERIFIED", verifiedAt: new Date() };

    const updated = await prisma.seatInvite.update({
      where: { id },
      data,
    });

    await recordAuditLog({
      actorId: auth.profile.id,
      action: action === "REVOKE" ? "SEAT_INVITE_REVOKED" : "SEAT_INVITE_VERIFIED",
      targetType: "SeatInvite",
      targetId: id,
      metadata: { invitedEmail: updated.invitedEmail, status: updated.status },
    });

    return ok({ invite: updated });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to update seat invite.", {
      status: 500,
      details: err?.message,
    });
  }
}
