const EmailLog = require("../models/EmailLog");
const { sendMail } = require("../utils/email");
exports.send = async (req, res) => {
  const { to, subject, message } = req.body;
  if (!to || !subject || !message) return res.status(400).json({ success: false, message: "Recipient, subject and message are required" });
  const limit = Number(req.user.membership.emailLimit || 0);
  const sent = Number(req.user.membership.emailsSent || 0);
  if (limit > 0 && sent >= limit) return res.status(403).json({ success: false, message: "Your plan email limit has been reached" });
  try {
    await sendMail({ to, subject, text: message, html: `<div style="white-space:pre-wrap">${String(message).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]))}</div>` });
    await EmailLog.create({ user: req.user._id, to, subject, status: "sent" });
    req.user.membership.emailsSent = sent + 1; await req.user.save();
    res.json({ success: true, message: "Email sent" });
  } catch (error) {
    await EmailLog.create({ user: req.user._id, to, subject, status: "failed", error: error.message });
    res.status(502).json({ success: false, message: error.message });
  }
};
exports.history = async (req, res) => res.json({ success: true, emails: await EmailLog.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100) });
exports.adminSend = async (req, res) => {
  const { to, subject, message } = req.body;
  if (!to || !subject || !message) return res.status(400).json({ success: false, message: "Recipient, subject and message are required" });
  await sendMail({ to, subject, text: message, html: `<p>${String(message).replace(/</g, "&lt;")}</p>` });
  res.json({ success: true, message: "Email sent" });
};