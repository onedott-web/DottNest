import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const DEFAULT_PLANS = [
  {
    slug: "free",
    name: "Free",
    description: "Single-user local browser nesting with SVG, DXF, and PDF support.",
    priceMonthlyInr: 0,
    priceMonthlyUsd: 0,
    maxSeats: 1,
    maxSheetsPerJob: 20,
    isActive: true,
    sortOrder: 1,
    featuresJson: {
      formats: ["SVG", "DXF", "PDF", "PNG/JPG"],
      sharedSeats: false,
    },
  },
  {
    slug: "pro",
    name: "Pro",
    description: "Workshop plan with shared Gmail seat access for up to 3 team members.",
    priceMonthlyInr: 799,
    priceMonthlyUsd: 12,
    maxSeats: 3,
    maxSheetsPerJob: 20,
    isActive: true,
    sortOrder: 2,
    featuresJson: {
      formats: ["SVG", "DXF", "PDF", "ZIP", "PNG/JPG"],
      sharedSeats: true,
    },
  },
  {
    slug: "studio",
    name: "Studio",
    description: "Multi-operator fabrication team plan with up to 10 verified Gmail seats.",
    priceMonthlyInr: 1999,
    priceMonthlyUsd: 29,
    maxSeats: 10,
    maxSheetsPerJob: 20,
    isActive: true,
    sortOrder: 3,
    featuresJson: {
      formats: ["SVG", "DXF", "PDF", "ZIP", "JSON", "CSV"],
      sharedSeats: true,
    },
  },
];

async function main() {
  for (const plan of DEFAULT_PLANS) {
    await prisma.plan.upsert({
      where: { slug: plan.slug },
      update: {
        name: plan.name,
        description: plan.description,
        priceMonthlyInr: plan.priceMonthlyInr,
        priceMonthlyUsd: plan.priceMonthlyUsd,
        maxSeats: plan.maxSeats,
        maxSheetsPerJob: plan.maxSheetsPerJob,
        isActive: plan.isActive,
        sortOrder: plan.sortOrder,
        featuresJson: plan.featuresJson,
      },
      create: plan,
    });
  }

  const bootstrapId = process.env.ADMIN_BOOTSTRAP_USER_ID?.trim();
  if (bootstrapId) {
    await prisma.profile.updateMany({
      where: { id: bootstrapId },
      data: { role: "OWNER", status: "ACTIVE" },
    });
  }

  console.log("Seeded default plans: free, pro, studio.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
