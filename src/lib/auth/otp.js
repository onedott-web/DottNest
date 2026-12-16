import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";

export const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
export const OTP_MAX_ATTEMPTS = 5;

function getOtpSecret() {
  return (
    process.env.OTP_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.DATABASE_URL ||
    "dottnest-dev-otp-secret"
  );
}

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode({ email, purpose, code }) {
  const normalized = `${String(email).trim().toLowerCase()}:${purpose}:${String(code).trim()}`;
  return crypto.createHmac("sha256", getOtpSecret()).update(normalized).digest("hex");
}

function timingSafeHexEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

export async function createEmailOtp({ email, purpose }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const code = generateOtpCode();
  const codeHash = hashOtpCode({ email: normalizedEmail, purpose, code });
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

  // Invalidate previous unconsumed OTPs for this email & purpose
  await prisma.emailOtp.updateMany({
    where: {
      email: normalizedEmail,
      purpose,
      consumedAt: null,
    },
    data: {
      consumedAt: new Date(),
    },
  });

  await prisma.emailOtp.create({
    data: {
      email: normalizedEmail,
      purpose,
      codeHash,
      expiresAt,
    },
  });

  return { code, expiresAt };
}

export async function verifyEmailOtp({ email, purpose, code }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const cleanCode = String(code || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleanCode)) {
    return { valid: false, reason: "INVALID_FORMAT", message: "Enter the 6-digit verification code." };
  }

  const record = await prisma.emailOtp.findFirst({
    where: {
      email: normalizedEmail,
      purpose,
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!record) {
    return { valid: false, reason: "NOT_FOUND", message: "No active code found. Please request a new code." };
  }

  if (record.expiresAt.getTime() < Date.now()) {
    await prisma.emailOtp.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
    return { valid: false, reason: "EXPIRED", message: "This code has expired. Please request a new one." };
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await prisma.emailOtp.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
    return {
      valid: false,
      reason: "TOO_MANY_ATTEMPTS",
      message: "Too many incorrect attempts. Please request a new code.",
    };
  }

  const expectedHash = hashOtpCode({ email: normalizedEmail, purpose, code: cleanCode });
  const matches = timingSafeHexEqual(record.codeHash, expectedHash);

  if (!matches) {
    const nextAttempts = record.attempts + 1;
    await prisma.emailOtp.update({
      where: { id: record.id },
      data: {
        attempts: nextAttempts,
        ...(nextAttempts >= OTP_MAX_ATTEMPTS ? { consumedAt: new Date() } : {}),
      },
    });
    const remaining = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
    return {
      valid: false,
      reason: "MISMATCH",
      message:
        remaining > 0
          ? `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Too many incorrect attempts. Please request a new code.",
    };
  }

  await prisma.emailOtp.update({
    where: { id: record.id },
    data: { consumedAt: new Date() },
  });

  return { valid: true };
}
