const mongoose = require("mongoose");
module.exports = mongoose.model("EmailLog", new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  to: { type: String, required: true },
  subject: { type: String, required: true },
  status: { type: String, enum: ["sent", "failed"], required: true },
  error: { type: String, default: "" },
  campaign: { type: Boolean, default: false },
  audience: { type: String, default: "" }
}, { timestamps: true }));
