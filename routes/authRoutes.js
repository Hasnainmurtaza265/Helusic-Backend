const router = require("express").Router();

const c = require("../controllers/authController");
const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const rateLimit = require("express-rate-limit");
const upload = require("../middleware/upload");

// Login rate limit
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false
});


// Register
router.post(
  "/register",
  asyncHandler(c.register)
);

router.post(
  "/signup",
  asyncHandler(c.register)
);


// Login
router.post(
  "/login",
  loginLimit,
  asyncHandler(c.login)
);


// Get logged-in user
router.get(
  "/me",
  auth,
  asyncHandler(c.me)
);


// Check username availability
router.get(
  "/check-username",
  asyncHandler(c.checkUsername)
);


// Update profile
router.put(
  "/profile",
  auth,
  asyncHandler(c.updateProfile)
);

router.put(
  "/profile/avatar",
  auth,
  upload.single("avatar"),
  asyncHandler(c.updateAvatar)
);


module.exports = router;
