const User = require("../models/User");
const Ad = require("../models/Ad");
const Plan = require("../models/Plan");
const Membership = require("../models/Membership");
const Feedback = require("../models/Feedback");
const EmailLog = require("../models/EmailLog");
exports.stats = async (_req, res) => {
  const [users, ads, plans, activeMemberships, feedback, emailCount] = await Promise.all([
    User.countDocuments({ role: "user" }), Ad.countDocuments({ active: true, expiresAt: { $gt: new Date() } }),
    Plan.countDocuments({ active: true }), User.countDocuments({ "membership.status": "active", "membership.expiresAt": { $gt: new Date() } }),
    Feedback.countDocuments({ status: "pending" }), EmailLog.countDocuments({ status: "sent" })
  ]);
  res.json({ success: true, stats: { users, ads, plans, activeMemberships, pendingFeedback: feedback, emailsSent: emailCount } });
};
exports.users = async (_req, res) => res.json({ success: true, users: await User.find({ role: "user" }).select("-password").sort({ createdAt: -1 }) });
exports.deleteUser = async (req, res) => { if (req.params.userId === String(req.user._id)) return res.status(400).json({ success: false, message: "Cannot delete your own admin account" }); await User.findByIdAndDelete(req.params.userId); res.json({ success: true, message: "User deleted" }); };
