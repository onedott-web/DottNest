import nodemailer from "nodemailer";

let cachedTransporter = null;

function getSmtpConfig() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  const user = process.env.SMTP_USER || "";
  const pass = process.env.SMTP_PASS || "";
  const from = process.env.SMTP_FROM || (user ? `DottNest <${user}>` : "DottNest <helloonedott@gmail.com>");

  return { host, port, secure, user, pass, from };
}

export function isMailerConfigured() {
  const { user, pass } = getSmtpConfig();
  return Boolean(user && pass && !pass.includes("<"));
}

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;
  const { host, port, secure, user, pass } = getSmtpConfig();
  if (!user || !pass) {
    throw new Error("SMTP credentials (SMTP_USER / SMTP_PASS) are not configured.");
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
  return cachedTransporter;
}

export async function sendOtpEmail({ to, code, purpose }) {
  const { from } = getSmtpConfig();
  const transporter = getTransporter();

  const isReset = purpose === "PASSWORD_RESET";
  const subject = isReset
    ? `${code} is your DottNest password reset code`
    : `${code} is your DottNest verification code`;
  const heading = isReset ? "Reset your DottNest password" : "Verify your DottNest account";
  const intro = isReset
    ? "Use the 6-digit code below to reset your password. This code expires in 10 minutes."
    : "Use the 6-digit code below to verify your email address and activate your DottNest account. This code expires in 10 minutes.";

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#FFFCF2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#252422;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background-color:#FFFFFF;border:1px solid #E5E3DF;border-radius:14px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px 18px;border-bottom:1px solid #F2EEE5;">
              <span style="font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#252422;">Dott<span style="color:#FB6107;">Nest</span></span>
              <span style="font-size:12px;color:#76736E;margin-left:8px;">by OneDott</span>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px;">
              <h1 style="margin:0 0 10px;font-size:20px;font-weight:700;color:#252422;">${heading}</h1>
              <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#403D39;">${intro}</p>
              <div style="background-color:#FFF4EC;border:1px solid #F4C095;border-radius:10px;padding:16px;text-align:center;margin:0 0 22px;">
                <span style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:30px;font-weight:700;letter-spacing:0.28em;color:#252422;">${code}</span>
              </div>
              <p style="margin:0;font-size:12.5px;line-height:1.5;color:#76736E;">
                If you did not request this code, you can safely ignore this email. Never share this code with anyone.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:14px 28px;background-color:#FAF7F0;border-top:1px solid #F2EEE5;font-size:11.5px;color:#76736E;">
              DottNest · True-shape nesting for laser cutting · helloonedott@gmail.com
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

  const text = `${heading}\n\n${intro}\n\nYour code: ${code}\n\nIf you did not request this, you can safely ignore this email.`;

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });
}
