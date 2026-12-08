const Plan = require("../models/Plan");
exports.list = async (_req, res) => res.json({ success: true, plans: await Plan.find({ active: true }).sort({ price: 1 }) });
exports.adminList = async (_req, res) => res.json({ success: true, plans: await Plan.find().sort({ createdAt: -1 }) });
exports.create = async (req, res) => {
  const { name, price, durationDays, features, emailLimit, description, currency } = req.body;
  if (!name || price === undefined || !Number.isInteger(Number(durationDays)) || Number(durationDays) < 1) return res.status(400).json({ success: false, message: "Name, price and valid durationDays are required" });
  const plan = await Plan.create({ name, price: Number(price), durationDays: Number(durationDays), features: Array.isArray(features) ? features : String(features || "").split(",").map(x => x.trim()).filter(Boolean), emailLimit: Number(emailLimit || 0), description, currency });
  res.status(201).json({ success: true, plan });
};
exports.update = async (req, res) => { const plan = await Plan.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }); if (!plan) return res.status(404).json({ success: false, message: "Plan not found" }); res.json({ success: true, plan }); };
exports.remove = async (req, res) => { await Plan.findByIdAndDelete(req.params.id); res.json({ success: true, message: "Plan deleted" }); };





exports.activeList = async (req, res) => {
  const plans = await Plan.find({ active: true })
    .select("name description price currency durationDays features emailLimit")
    .sort({ price: 1 });

  res.json({
    success: true,
    plans
  });
};
