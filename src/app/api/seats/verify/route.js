import { ok, fail } from "@/lib/apiResponse";
import { requireApiUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

export async function POST(request) {
  const auth = await requireApiUser();
  if (auth.error) {
    return fail(auth.error.code, auth.error.message, { status: auth.error.status });
  }

  try {
    const body = await request.json();
    const token = String(body?.token || "").trim();
    if (!token) {
      return fail("VALIDATION_ERROR", "Invite token is required.", { status: 400 });
    }

    const invite = await prisma.seatInvite.findUnique({ where: { token } });
    if (!invite) {
      return fail("NOT_FOUND", "Seat invite not found.", { status: 404 });
    }
    if (invite.status === "REVOKED") {
      return fail("FORBIDDEN", "This seat invite has been revoked.", { status: 403 });
    }
    if (invite.expiresAt < new Date()) {
      await prisma.seatInvite.update({
        where: { id: invite.id },
        data: { status: "EXPIRED" },
      });
      return fail("EXPIRED", "This seat invite has expired.", { status: 410 });
    }
    if (invite.invitedEmail.toLowerCase() !== auth.profile.email.toLowerCase()) {
      return fail("FORBIDDEN", "Signed-in Gmail does not match the invited address.", { status: 403 });
    }

    const verified = await prisma.seatInvite.update({
      where: { id: invite.id },
      data: {
        status: "VERIFIED",
        acceptedById: auth.profile.id,
        verifiedAt: new Date(),
      },
    });

    return ok({ invite: verified });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to verify seat invite.", {
      status: 500,
      details: err?.message,
    });
  }
}
