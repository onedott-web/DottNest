import path from "node:path";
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
  const badge = isReset ? "PASSWORD RESET" : "EMAIL VERIFICATION";
  const heading = isReset ? "Reset your DottNest password" : "Verify your DottNest account";
  const intro = isReset
    ? "Enter the 6-digit code below to reset your password. This code expires in 10 minutes."
    : "Enter the 6-digit code below to verify your email address and activate your DottNest account. This code expires in 10 minutes.";

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#FFFCF2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#252422;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:36px 16px;background-color:#FFFCF2;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:500px;background-color:#FFFFFF;border:1px solid #E5E3DF;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(37,36,34,0.06);">
          <tr>
            <td style="height:4px;background-color:#FB6107;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:22px 28px;border-bottom:1px solid #F2EEE5;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="left" style="vertical-align:middle;">
                    <img src="cid:dottnest-wordmark" alt="DottNest" width="142" style="display:block;width:142px;height:auto;border:0;" />
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#FFF4EC;border:1px solid #F4C095;color:#A63A00;font-size:10px;font-weight:700;letter-spacing:0.06em;">${badge}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 28px 24px;">
              <h1 style="margin:0 0 10px;font-size:21px;line-height:1.3;font-weight:700;color:#252422;">${heading}</h1>
              <p style="margin:0 0 22px;font-size:14.5px;line-height:1.6;color:#403D39;">${intro}</p>
              <div style="background-color:#FFF4EC;border:1px solid #F4C095;border-radius:12px;padding:18px 16px;text-align:center;margin:0 0 22px;">
                <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#A63A00;margin-bottom:6px;">Your 6-digit code</div>
                <span style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:0.28em;color:#252422;">${code}</span>
              </div>
              <p style="margin:0;font-size:12.5px;line-height:1.55;color:#76736E;">
                If you did not request this code, you can safely ignore this email. For your security, never share this code with anyone.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background-color:#FAF7F0;border-top:1px solid #F2EEE5;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="left" style="vertical-align:middle;">
                    <span style="font-size:11.5px;color:#696259;">A product by</span>
                    <img src="cid:onedott-logo" alt="OneDott" width="66" style="display:inline-block;vertical-align:middle;margin-left:6px;width:66px;height:auto;border:0;" />
                  </td>
                  <td align="right" style="vertical-align:middle;font-size:11.5px;color:#696259;">
                    <a href="mailto:helloonedott@gmail.com" style="color:#A63A00;text-decoration:none;">helloonedott@gmail.com</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

  const text = `${heading}\n\n${intro}\n\nYour code: ${code}\n\nIf you did not request this, you can safely ignore this email.\n\nDottNest by OneDott · helloonedott@gmail.com`;

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
    attachments: [
      {
        filename: "dottnest-wordmark.png",
        path: path.join(process.cwd(), "public", "dottnest-wordmark.png"),
        cid: "dottnest-wordmark",
      },
      {
        filename: "onedott-logo.png",
        path: path.join(process.cwd(), "public", "onedott-logo.png"),
        cid: "onedott-logo",
      },
    ],
  });
}
