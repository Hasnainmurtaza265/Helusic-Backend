
const Ad = require("../models/Ad");

// Public: Show active ads only
exports.listActive = async (req, res) => {
  const now = new Date();

  await Ad.updateMany(
    { active: true, expiresAt: { $lte: now } },
    { $set: { active: false } }
  );

  const ads = await Ad.find({
    active: true,
    startsAt: { $lte: now },
    expiresAt: { $gt: now }
  }).sort({ createdAt: -1 });

  res.json({ success: true, ads });
};

// Admin: Show all ads
exports.adminList = async (req, res) => {
  const now = new Date();

  await Ad.updateMany(
    { active: true, expiresAt: { $lte: now } },
    { $set: { active: false } }
  );

  const ads = await Ad.find().sort({ createdAt: -1 });

  res.json({ success: true, ads });
};

// Admin: Create ad
exports.create = async (req, res) => {
  const {
    title,
    description,
    imageUrl,
    targetUrl,
    placement,
    startsAt,
    durationDays,
    active
  } = req.body;

  const days = Number(durationDays);

  if (!title || !imageUrl || !Number.isInteger(days) || days < 1) {
    return res.status(400).json({
      success: false,
      message: "Title, imageUrl and durationDays (minimum 1) are required"
    });
  }

  const start = startsAt ? new Date(startsAt) : new Date();

  if (Number.isNaN(start.getTime())) {
    return res.status(400).json({
      success: false,
      message: "Invalid start date"
    });
  }

  const expiresAt = new Date(
    start.getTime() + days * 86400000
  );

  const ad = await Ad.create({
    title,
    description,
    imageUrl,
    targetUrl,
    placement: placement || "home",
    startsAt: start,
    durationDays: days,
    expiresAt,
    active: active !== false,
    createdBy: req.user._id
  });

  res.status(201).json({ success: true, ad });
};

// Admin: Update ad
exports.update = async (req, res) => {
  const ad = await Ad.findById(req.params.id);

  if (!ad) {
    return res.status(404).json({
      success: false,
      message: "Ad not found"
    });
  }

  Object.assign(ad, req.body);

  if (
    req.body.durationDays !== undefined ||
    req.body.startsAt !== undefined
  ) {
    ad.durationDays = Number(
      req.body.durationDays ?? ad.durationDays
    );

    ad.startsAt = req.body.startsAt
      ? new Date(req.body.startsAt)
      : ad.startsAt;

    if (
      !Number.isInteger(ad.durationDays) ||
      ad.durationDays < 1 ||
      Number.isNaN(ad.startsAt.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid duration or start date"
      });
    }

    ad.expiresAt = new Date(
      ad.startsAt.getTime() + ad.durationDays * 86400000
    );
  }

  await ad.save();

  res.json({ success: true, ad });
};

// Admin: Delete ad
exports.remove = async (req, res) => {
  const ad = await Ad.findByIdAndDelete(req.params.id);

  if (!ad) {
    return res.status(404).json({
      success: false,
      message: "Ad not found"
    });
  }

  res.json({
    success: true,
    message: "Ad deleted"
  });
};
