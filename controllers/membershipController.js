
const mongoose = require("mongoose");
const Plan = require("../models/Plan");
const Membership = require("../models/Membership");
const User = require("../models/User");

const DAY = 24 * 60 * 60 * 1000;

// Helper: membership expire hone par status update
const expireMembership = async (user) => {
  const membership = user.membership;

  if (
    membership?.status === "active" &&
    membership.expiresAt &&
    new Date(membership.expiresAt) <= new Date()
  ) {
    membership.status = "expired";
    await user.save();

    await Membership.updateMany(
      {
        user: user._id,
        status: "active",
        expiresAt: { $lte: new Date() }
      },
      { $set: { status: "expired" } }
    );
  }
};

// Helper: membership grant karna
const grantMembership = async ({ user, plan, days, source = "admin" }) => {
  const duration = Number(days || plan.durationDays);

  if (!Number.isInteger(duration) || duration < 1) {
    const error = new Error("Enter valid membership days");
    error.statusCode = 400;
    throw error;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + duration * DAY);

  // Previous active membership history close karo
  await Membership.updateMany(
    {
      user: user._id,
      status: "active",
      expiresAt: { $gt: now }
    },
    {
      $set: { status: "cancelled" }
    }
  );

  // User ki current membership update
  user.membership = {
    plan: plan._id,
    expiresAt,
    status: "active",
    emailLimit: plan.emailLimit || 0,
    emailsSent: 0
  };

  await user.save();

  // New membership history
  const membership = await Membership.create({
    user: user._id,
    plan: plan._id,
    planName: plan.name,
    startsAt: now,
    expiresAt,
    source: "admin",
    status: "active"
  });

  return membership;
};

// Logged-in user's membership
exports.my = async (req, res) => {
  await expireMembership(req.user);

  res.json({
    success: true,
    membership: req.user.membership
  });
};

// Public activation without verified payment is not allowed
exports.activate = async (req, res) => {
  const plan = await Plan.findOne({
    _id: req.body.planId,
    active: true
  });

  if (!plan) {
    return res.status(404).json({
      success: false,
      message: "Active plan not found"
    });
  }

  return res.status(400).json({
    success: false,
    message:
      "Membership activation requires verified payment or admin approval."
  });
};

// Admin: grant membership using User ID
exports.grant = async (req, res) => {
  const { planId, days } = req.body;

  if (!mongoose.isValidObjectId(req.params.userId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid user ID"
    });
  }

  if (!planId || !mongoose.isValidObjectId(planId)) {
    return res.status(400).json({
      success: false,
      message: "Valid plan ID is required"
    });
  }

  const user = await User.findById(req.params.userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found"
    });
  }

  const plan = await Plan.findOne({
    _id: planId,
    active: true
  });

  if (!plan) {
    return res.status(404).json({
      success: false,
      message: "Active plan not found"
    });
  }

  const membership = await grantMembership({
    user,
    plan,
    days
  });

  res.status(201).json({
    success: true,
    message: "Membership granted successfully",
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      membership: user.membership
    },
    membership
  });
};

// Admin: search user by email
exports.searchUser = async (req, res) => {
  const email = String(req.query.email || "")
    .trim()
    .toLowerCase();

  if (!email) {
    return res.status(400).json({
      success: false,
      message: "Email is required"
    });
  }

  const user = await User.findOne({ email })
    .select("name email username role membership");

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "No user found with this email"
    });
  }

  await expireMembership(user);

  res.json({
    success: true,
    user
  });
};

// Admin: list memberships with filters
exports.adminList = async (req, res) => {
  const { type = "all", planId } = req.query;

  const allowedTypes = [
    "all",
    "active",
    "paid",
    "purchased",
    "granted",
    "expired"
  ];

  if (!allowedTypes.includes(type)) {
    return res.status(400).json({
      success: false,
      message: "Invalid membership filter"
    });
  }

  const filter = {};

  if (planId) {
    if (!mongoose.isValidObjectId(planId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan ID"
      });
    }

    filter.plan = planId;
  }

  const now = new Date();

  if (type === "active") {
    filter.status = "active";
    filter.expiresAt = { $gt: now };
  }

  if (type === "paid" || type === "purchased") {
    filter.source = "purchase";
  }

  if (type === "granted") {
    filter.source = "admin";
  }

  if (type === "expired") {
    filter.$or = [
      { status: "expired" },
      {
        status: "active",
        expiresAt: { $lte: now }
      }
    ];
  }

  const memberships = await Membership.find(filter)
    .populate("user", "name email username")
    .populate("plan", "name price durationDays")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: memberships.length,
    memberships
  });
};

// Admin: grant membership using email
exports.grantByEmail = async (req, res) => {
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();

  const { planId, days } = req.body;

  if (!email || !planId) {
    return res.status(400).json({
      success: false,
      message: "Email and plan are required"
    });
  }

  if (!mongoose.isValidObjectId(planId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid plan ID"
    });
  }

  const user = await User.findOne({ email });

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found with this email"
    });
  }

  const plan = await Plan.findOne({
    _id: planId,
    active: true
  });

  if (!plan) {
    return res.status(404).json({
      success: false,
      message: "Active plan not found"
    });
  }

  const membership = await grantMembership({
    user,
    plan,
    days
  });

  res.status(201).json({
    success: true,
    message: `Membership granted successfully to ${user.email}`,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      membership: user.membership
    },
    membership
  });
};

exports.grantMembership = grantMembership;
