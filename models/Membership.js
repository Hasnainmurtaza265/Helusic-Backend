
const mongoose = require("mongoose");

const membershipSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Plan",
      default: null
    },
    planName: {
      type: String,
      required: true
    },
    startsAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: ["active", "expired", "cancelled"],
      default: "active"
    },

    source: {
      type: String,
      enum: ["admin", "manual", "purchase", "redeem"],
      default: "manual"
    }

  },
  { timestamps: true }
);

module.exports = mongoose.model("Membership", membershipSchema);
