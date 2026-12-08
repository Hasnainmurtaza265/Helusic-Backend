const mongoose = require("mongoose");
module.exports = mongoose.model("Plan", new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  price: { type: Number, required: true, min: 0 },
  currency: { type: String, default: "PKR" },
  durationDays: { type: Number, required: true, min: 1 },
  features: [{ type: String }],
  emailLimit: { type: Number, default: 0, min: 0 },
  active: { type: Boolean, default: true }
}, { timestamps: true }));