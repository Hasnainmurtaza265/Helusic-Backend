module.exports = async (req, res, next) => {
  const active = req.user && req.user.membership &&
    req.user.membership.status === "active" &&
    req.user.membership.expiresAt && new Date(req.user.membership.expiresAt) > new Date();
  if (!active) return res.status(403).json({ success: false, message: "An active paid membership is required" });
  next();
};