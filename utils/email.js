const nodemailer = require("nodemailer");
exports.sendMail = async ({ to, bcc, subject, html, text }) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) throw new Error("Email service is not configured. Add SMTP settings to backend .env");
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST, port: Number(SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE) === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  return transporter.sendMail({ from: SMTP_FROM || SMTP_USER, to, ...(bcc?.length ? { bcc } : {}), subject, html, text });
};
