import { ok, fail } from "@/lib/apiResponse";
import { getActiveProfile } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

const ALLOWED_CATEGORIES = new Set(["BUG", "FEATURE", "GENERAL"]);

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const category = ALLOWED_CATEGORIES.has(body?.category) ? body.category : "GENERAL";
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const pagePath = typeof body?.pagePath === "string" ? body.pagePath.trim().slice(0, 120) : null;
    const rawEmail = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (message.length < 10 || message.length > 2000) {
      return fail("INVALID_MESSAGE", "Feedback must be between 10 and 2000 characters.", {
        status: 400,
      });
    }

    const { user, profile } = await getActiveProfile().catch(() => ({ user: null, profile: null }));
    const email = profile?.email || user?.email || (rawEmail || null);

    const entry = await prisma.feedbackEntry.create({
      data: {
        userId: user?.id || null,
        email,
        category,
        message,
        pagePath,
      },
      select: {
        id: true,
        category: true,
        createdAt: true,
      },
    });

    return ok({ entry }, { status: 201 });
  } catch (err) {
    return fail("INTERNAL_ERROR", err?.message || "Could not submit feedback.", { status: 500 });
  }
}
