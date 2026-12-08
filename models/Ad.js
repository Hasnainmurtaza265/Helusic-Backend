const mongoose = require("mongoose");
module.exports = mongoose.model("Ad", new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  imageUrl: { type: String, required: true },
  targetUrl: { type: String, default: "" },
  placement: { type: String, enum: ["home", "sidebar", "player", "top", "middle", "bottom"], default: "home" },
  startsAt: { type: Date, default: Date.now },
  durationDays: { type: Number, required: true, min: 1 },
  expiresAt: { type: Date, required: true },
  active: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true }));