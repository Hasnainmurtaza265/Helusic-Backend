const User = require("../models/User");
const bcrypt = require("bcryptjs");
const Membership = require("../models/Membership");
exports.profile = async (req, res) => res.json({ success: true, user: req.user });
exports.updateProfile = async (req, res) => {
  const { name, username, avatar } = req.body;
  if (name !== undefined) req.user.name = name;
  if (username !== undefined) req.user.username = username;
  if (avatar !== undefined) req.user.avatar = avatar;
  await req.user.save();
  res.json({ success: true, user: req.user });
};
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword || ""))) return res.status(400).json({ success: false, message: "Current password is incorrect" });
  if (!newPassword || newPassword.length < 8) return res.status(400).json({ success: false, message: "New password must be at least 8 characters" });
  user.password = newPassword; await user.save();
  res.json({ success: true, message: "Password updated" });
};
exports.myMembership = async (req, res) => {
  const items = await Membership.find({ user: req.user._id }).sort({ createdAt: -1 }).populate("plan");
  res.json({ success: true, memberships: items, current: req.user.membership });
};