const Feedback = require("../models/Feedback");
exports.create = async (req, res) => {
  const { type, subject, message } = req.body;
  if (!subject || !message) return res.status(400).json({ success: false, message: "Subject and message are required" });
  const feedback = await Feedback.create({ user: req.user._id, type, subject, message });
  res.status(201).json({ success: true, feedback });
};
exports.mine = async (req, res) => res.json({ success: true, feedback: await Feedback.find({ user: req.user._id }).sort({ createdAt: -1 }) });
exports.adminList = async (_req, res) => res.json({ success: true, feedback: await Feedback.find().populate("user", "name email").sort({ createdAt: -1 }) });
exports.update = async (req, res) => {
  const feedback = await Feedback.findByIdAndUpdate(req.params.id, { status: req.body.status, adminReply: req.body.adminReply }, { new: true, runValidators: true }).populate("user", "name email");
  if (!feedback) return res.status(404).json({ success: false, message: "Feedback not found" });
  res.json({ success: true, feedback });
};