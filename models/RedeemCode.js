const mongoose = require("mongoose");

const redeemCodeSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true, uppercase: true, index: true },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: "Plan", required: true },
  active: { type: Boolean, default: true },
  expiresAt: { type: Date, default: null },
  claimedAt: { type: Date, default: null },
  claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });

module.exports = mongoose.model("RedeemCode", redeemCodeSchema);
