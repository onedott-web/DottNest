import { ok, fail, parsePagination, buildPagination } from "@/lib/apiResponse";
import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

const ALLOWED_STATUSES = new Set(["OPEN", "REVIEWED", "RESOLVED"]);

export async function GET(request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const { page, pageSize, skip, take } = parsePagination(searchParams);

    const [items, total] = await Promise.all([
      prisma.feedbackEntry.findMany({
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.feedbackEntry.count(),
    ]);

    return ok({ items }, { pagination: buildPagination({ page, pageSize, total }) });
  } catch (err) {
    return fail("INTERNAL_ERROR", err?.message || "Failed to load feedback.", { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === "string" ? body.id : "";
    const status = ALLOWED_STATUSES.has(body?.status) ? body.status : "";

    if (!id || !status) {
      return fail("INVALID_INPUT", "Valid feedback id and status are required.", { status: 400 });
    }

    const updated = await prisma.feedbackEntry.update({
      where: { id },
      data: { status },
    });

    return ok({ item: updated });
  } catch (err) {
    return fail("INTERNAL_ERROR", err?.message || "Failed to update feedback.", { status: 500 });
  }
}
