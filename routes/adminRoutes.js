
const router = require("express").Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const a = require("../utils/asyncHandler");

const stats = require("../controllers/adminController");
const users = require("../controllers/adminController");
const membership = require("../controllers/membershipController");
const feedback = require("../controllers/feedbackController");
const email = require("../controllers/emailController");
const ads = require("../controllers/adController");
const plans = require("../controllers/planController");
const redeemCodes = require("../controllers/redeemCodeController");

router.use(auth, admin);

// Dashboard
router.get("/stats", a(stats.stats));

// Users
router.get("/users", a(users.users));
router.get("/users/search", a(membership.searchUser));
router.delete("/users/:userId", a(users.deleteUser));
router.patch("/users/:userId/membership", a(membership.grant));

// Membership management
router.get("/memberships", a(membership.adminList));
router.post("/memberships/grant", a(membership.grantByEmail));

// Ads
router.get("/ads", a(ads.adminList));
router.post("/ads", a(ads.create));
router.patch("/ads/:id", a(ads.update));
router.delete("/ads/:id", a(ads.remove));

// Membership plans
router.get("/plans", a(plans.adminList));
router.get("/plans/active", a(plans.activeList));
router.post("/plans", a(plans.create));
router.patch("/plans/:id", a(plans.update));
router.delete("/plans/:id", a(plans.remove));

// One-time redeem codes
router.get("/redeem-codes", a(redeemCodes.adminList));
router.post("/redeem-codes", a(redeemCodes.create));

// Feedback
router.get("/feedback", a(feedback.adminList));
router.patch("/feedback/:id", a(feedback.update));

// Emails
router.post("/emails/send", a(email.adminSend));

module.exports = router;
