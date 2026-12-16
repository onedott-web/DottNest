import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/apiResponse";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok({
      service: "dottnest",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return fail("DATABASE_UNAVAILABLE", "Database health check failed.", {
      status: 503,
      details: err?.message || "Unknown database error",
    });
  }
}
