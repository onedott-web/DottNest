import { ok, fail } from "@/lib/apiResponse";
import { getActiveProfile } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const { user, profile } = await getActiveProfile();
    if (!user) {
      return fail("UNAUTHORIZED", "No active session.", { status: 401 });
    }

    let activeSubscription = null;
    if (profile) {
      activeSubscription = await prisma.subscription.findFirst({
        where: {
          ownerId: profile.id,
          status: { in: ["ACTIVE", "TRIALING", "PAST_DUE"] },
        },
        include: { plan: true },
        orderBy: { createdAt: "desc" },
      });
    }

    return ok({
      user: {
        id: user.id,
        email: user.email,
        emailConfirmedAt: user.email_confirmed_at || null,
      },
      profile,
      subscription: activeSubscription,
    });
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to load current user.", {
      status: 500,
      details: err?.message,
    });
  }
}
