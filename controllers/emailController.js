const User = require("../models/User");
const EmailLog = require("../models/EmailLog");
const { sendMail } = require("../utils/email");

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));
const safeUrl = value => {
  try { const url = new URL(String(value || "")); return ["https:", "http:"].includes(url.protocol) ? url.href : ""; }
  catch { return ""; }
};
const buildEmail = blocks => {
  const content = (Array.isArray(blocks) ? blocks : []).slice(0, 40).map(block => {
    const align = ["left", "center", "right"].includes(block?.align) ? block.align : "left";
    if (block?.type === "image") {
      const src = safeUrl(block.url); if (!src) return "";
      const image = `<img src="${escapeHtml(src)}" alt="${escapeHtml(block.alt || "")}" style="display:block;width:100%;max-width:${Math.min(680,Math.max(120,Number(block.width)||600))}px;height:auto;border:0;border-radius:10px;margin:0 auto;"> `;
      const href = safeUrl(block.href);
      return `<div style="text-align:${align};padding:12px 0;">${href ? `<a href="${escapeHtml(href)}">${image}</a>` : image}</div>`;
    }
    if (block?.type === "button") {
      const href = safeUrl(block.url); if (!href) return "";
      const bg = /^#[0-9a-f]{3,8}$/i.test(block.background || "") ? block.background : "#6757e8";
      const color = /^#[0-9a-f]{3,8}$/i.test(block.color || "") ? block.color : "#ffffff";
      return `<div style="text-align:${align};padding:16px 0;"><a href="${escapeHtml(href)}" style="display:inline-block;background:${bg};color:${color};text-decoration:none;padding:13px 24px;border-radius:9px;font-weight:700;">${escapeHtml(block.text || "Open link")}</a></div>`;
    }
    const text = escapeHtml(block?.text || "").replace(/\n/g, "<br>");
    const href = safeUrl(block?.linkUrl);
    const linked = href ? `<div style="padding-top:8px;"><a href="${escapeHtml(href)}" style="color:#6757e8;">${escapeHtml(block?.linkText || block?.linkUrl || "Open link")}</a></div>` : "";
    const color = /^#[0-9a-f]{3,8}$/i.test(block?.color || "") ? block.color : "#25243a";
    const size = Math.min(32, Math.max(12, Number(block?.fontSize) || 16));
    return `<div style="text-align:${align};color:${color};font-size:${size}px;line-height:1.7;padding:8px 0;">${text}${linked}</div>`;
  }).join("");
  return `<!doctype html><html><body style="margin:0;background:#f4f4f8;font-family:Arial,Helvetica,sans-serif;"><div style="max-width:680px;margin:24px auto;background:#ffffff;padding:28px 32px;border-radius:14px;">${content || "<p>No email content added.</p>"}<div style="border-top:1px solid #ececf2;margin-top:24px;padding-top:16px;color:#8b8b99;font-size:12px;text-align:center;">Helusic · Music without limits</div></div></body></html>`;
};

exports.send = async (req, res) => {
  const { to, subject, message } = req.body;
  if (!to || !subject || !message) return res.status(400).json({ success: false, message: "Recipient, subject and message are required" });
  const limit = Number(req.user.membership.emailLimit || 0), sent = Number(req.user.membership.emailsSent || 0);
  if (limit > 0 && sent >= limit) return res.status(403).json({ success: false, message: "Your plan email limit has been reached" });
  try {
    await sendMail({ to, subject, text: message, html: `<div style="white-space:pre-wrap">${escapeHtml(message)}</div>` });
    await EmailLog.create({ user: req.user._id, to, subject, status: "sent" });
    req.user.membership.emailsSent = sent + 1; await req.user.save();
    res.json({ success: true, message: "Email sent" });
  } catch (error) {
    await EmailLog.create({ user: req.user._id, to, subject, status: "failed", error: error.message });
    res.status(502).json({ success: false, message: error.message });
  }
};
exports.history = async (req, res) => res.json({ success: true, emails: await EmailLog.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100) });
exports.adminHistory = async (_req, res) => res.json({ success: true, emails: await EmailLog.find({ campaign: true }).sort({ createdAt: -1 }).limit(200).lean() });

exports.adminSend = async (req, res) => {
  const { audience = "all", userIds = [], subject, blocks = [] } = req.body || {};
  if (!subject?.trim()) return res.status(400).json({ success: false, message: "Email subject is required" });
  if (!["all", "paid", "free", "selected"].includes(audience)) return res.status(400).json({ success: false, message: "Choose a valid audience" });
  if (!Array.isArray(blocks) || !blocks.length) return res.status(400).json({ success: false, message: "Add at least one content block" });
  const filter = { role: "user", email: { $exists: true, $ne: "" } }, now = new Date();
  if (audience === "paid") { filter["membership.status"] = "active"; filter["membership.expiresAt"] = { $gt: now }; }
  if (audience === "free") filter.$or = [
    { "membership.status": { $ne: "active" } },
    { "membership.expiresAt": { $lte: now } },
    { "membership.expiresAt": null }
  ];
  if (audience === "selected") {
    if (!Array.isArray(userIds) || !userIds.length) return res.status(400).json({ success: false, message: "Select at least one listener" });
    filter._id = { $in: userIds.slice(0, 500) };
  }
  const recipients = await User.find(filter).select("_id email").limit(500).lean();
  if (!recipients.length) return res.status(400).json({ success: false, message: "No users found for this audience" });
  const html = buildEmail(blocks);
  const text = blocks.map(b => [b.text, b.url, b.href, b.linkUrl].filter(Boolean).join(" ")).filter(Boolean).join("\n\n") || "Open this email in an HTML-compatible email client.";
  let sent = 0, failed = 0;
  const batches = [];
  for (let i = 0; i < recipients.length; i += 40) batches.push(recipients.slice(i, i + 40));
  for (const batch of batches) {
    let status = "sent", errorMessage = "";
    try {
      await sendMail({ to: process.env.SMTP_FROM || process.env.SMTP_USER, bcc: batch.map(r => r.email), subject: subject.trim(), html, text });
      sent += batch.length;
    } catch (error) {
      status = "failed";
      errorMessage = String(error.message || "Email failed").slice(0, 500);
      failed += batch.length;
    }
    await EmailLog.insertMany(batch.map(recipient => ({
      user: req.user._id, to: recipient.email, subject: subject.trim(),
      status, error: errorMessage, campaign: true, audience
    })));
  }
  res.json({ success: true, message: "Email campaign processed", audience, total: recipients.length, sent, failed });
};
