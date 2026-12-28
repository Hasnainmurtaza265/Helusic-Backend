const crypto = require("crypto");
const mongoose = require("mongoose");
const RedeemCode = require("../models/RedeemCode");
const Plan = require("../models/Plan");
const { grantMembership } = require("./membershipController");

const makeCode = () => "HELU-" + crypto.randomBytes(5).toString("hex").toUpperCase();

exports.adminList = async (_req, res) => {
  const codes = await RedeemCode.find().populate("plan", "name durationDays price currency").populate("claimedBy", "name email").sort({ createdAt: -1 }).limit(300);
  res.json({ success: true, codes });
};

exports.create = async (req, res) => {
  const planId = req.body.planId;
  if (!mongoose.isValidObjectId(planId)) return res.status(400).json({ success: false, message: "Select a valid plan." });
  const plan = await Plan.findOne({ _id: planId, active: true });
  if (!plan) return res.status(404).json({ success: false, message: "Active plan not found." });

  const code = String(req.body.code || makeCode()).trim().toUpperCase().replace(/\\s+/g, "");
  if (!/^[A-Z0-9-]{5,40}$/.test(code)) return res.status(400).json({ success: false, message: "Code must be 5–40 characters (letters, numbers or hyphens)." });
  const expiresAt = req.body.expiresAt ? new Date(String(req.body.expiresAt).length === 10 ? String(req.body.expiresAt) + "T23:59:59.999" : req.body.expiresAt) : null;
  if (expiresAt && (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date())) return res.status(400).json({ success: false, message: "Expiry must be a future date." });
  try {
    const item = await RedeemCode.create({ code, plan: plan._id, expiresAt, active: true });
    const populated = await RedeemCode.findById(item._id).populate("plan", "name durationDays price currency");
    res.status(201).json({ success: true, code: populated, message: "Redeem code created." });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "This redeem code already exists." });
    throw error;
  }
};

exports.redeem = async (req, res) => {
  const code = String(req.body.code || "").trim().toUpperCase().replace(/\\s+/g, "");
  if (!code) return res.status(400).json({ success: false, message: "Enter a redeem code." });

  const now = new Date();
  const claimed = await RedeemCode.findOneAndUpdate(
    { code, active: true, claimedAt: null, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
    { $set: { claimedAt: now, claimedBy: req.user._id } },
    { new: true }
  ).populate("plan");

  if (!claimed) {
    const existing = await RedeemCode.findOne({ code });
    if (!existing || !existing.active) return res.status(404).json({ success: false, message: "Invalid or inactive redeem code." });
    if (existing.claimedAt) return res.status(409).json({ success: false, message: "Already claimed — this code has been used." });
    if (existing.expiresAt && existing.expiresAt <= now) return res.status(410).json({ success: false, message: "This redeem code has expired." });
    return res.status(400).json({ success: false, message: "This code cannot be redeemed." });
  }

  try {
    if (!claimed.plan || !claimed.plan.active) throw Object.assign(new Error("The linked plan is no longer active."), { statusCode: 409 });
    const membership = await grantMembership({ user: req.user, plan: claimed.plan, source: "redeem" });
    return res.status(200).json({
      success: true,
      message: "Redeem code accepted. Your " + claimed.plan.name + " membership is now active.",
      membership: { planName: membership.planName, startsAt: membership.startsAt, expiresAt: membership.expiresAt, status: membership.status }
    });
  } catch (error) {
    await RedeemCode.updateOne({ _id: claimed._id, claimedBy: req.user._id }, { $set: { claimedAt: null, claimedBy: null } });
    throw error;
  }
};
