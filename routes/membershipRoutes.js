const router = require("express").Router();
const auth = require("../middleware/auth"), admin = require("../middleware/admin");
const c = require("../controllers/membershipController"), a = require("../utils/asyncHandler");\nconst redeemCodes = require("../controllers/redeemCodeController");
router.get("/me", auth, a(c.my));
router.post("/activate", auth, a(c.activate));\nrouter.post("/redeem", auth, a(redeemCodes.redeem));
router.patch("/users/:userId", auth, admin, a(c.grant));
module.exports = router;