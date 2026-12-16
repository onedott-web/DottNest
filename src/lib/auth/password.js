const COMMON_PASSWORDS = new Set([
  "123456",
  "1234567",
  "12345678",
  "123456789",
  "password",
  "password1",
  "password123",
  "qwerty",
  "qwerty123",
  "abc123",
  "admin123",
  "letmein",
  "welcome1",
  "dottnest",
  "dottnest1",
]);

/**
 * Evaluate mandatory password rules for registration and password reset.
 */
export function getPasswordRules(password = "") {
  const value = String(password || "");
  return {
    minLength: value.length >= 6,
    startsWithCapital: /^[A-Z]/.test(value),
    hasNumber: /\d/.test(value),
  };
}

export function isPasswordValid(password = "") {
  const rules = getPasswordRules(password);
  return rules.minLength && rules.startsWithCapital && rules.hasNumber;
}

/**
 * Estimate local password strength (1..4) without relying solely on mandatory rules.
 * Never transmits passwords externally.
 */
export function evaluatePasswordStrength(password = "") {
  const value = String(password || "");
  if (!value) {
    return { score: 0, label: "", tone: "neutral" };
  }

  const lower = value.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) {
    return { score: 1, label: "Weak", tone: "weak" };
  }

  let points = 0;

  if (value.length >= 6) points += 1;
  if (value.length >= 10) points += 1;
  if (value.length >= 14) points += 1;

  const hasLower = /[a-z]/.test(value);
  const hasUpper = /[A-Z]/.test(value);
  const hasDigit = /\d/.test(value);
  const hasSymbol = /[^A-Za-z0-9]/.test(value);
  const diversity = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  if (diversity >= 3) points += 1;
  if (diversity === 4) points += 1;

  // Penalize repeated characters (e.g. "aaa", "111") or sequential runs ("abc", "123", "qwe")
  if (/(.)\1{2,}/.test(value)) points -= 1;
  if (/(abc|bcd|cde|def|123|234|345|456|567|678|789|qwe|wer|ert|asd|sdf|zxc)/i.test(lower)) {
    points -= 2;
  }

  // Classic short pattern like "Abc123" or "Pass12" stays Weak
  if (value.length <= 7 && /^[A-Z][a-z]{1,4}\d{1,4}$/.test(value)) {
    points = Math.min(points, 1);
  }

  if (points <= 1) return { score: 1, label: "Weak", tone: "weak" };
  if (points === 2) return { score: 2, label: "Fair", tone: "fair" };
  if (points === 3) return { score: 3, label: "Good", tone: "good" };
  return { score: 4, label: "Strong", tone: "strong" };
}
