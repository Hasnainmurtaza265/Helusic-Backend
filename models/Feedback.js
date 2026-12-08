const mongoose = require("mongoose");
module.exports = mongoose.model("Feedback", new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: ["bug", "suggestion", "complaint", "other"], default: "other" },
  subject: { type: String, required: true, maxlength: 140 },
  message: { type: String, required: true, maxlength: 4000 },
  status: { type: String, enum: ["pending", "reviewing", "resolved"], default: "pending" },
  adminReply: { type: String, default: "" }
}, { timestamps: true }));