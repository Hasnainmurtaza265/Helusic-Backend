const router = require("express").Router();
const auth = require("../middleware/auth"), c = require("../controllers/userController"), a = require("../utils/asyncHandler");
router.use(auth);
router.get("/profile", a(c.profile));
router.put("/profile", a(c.updateProfile));
router.patch("/profile", a(c.updateProfile));
router.put("/password", a(c.changePassword));
router.get("/membership", a(c.myMembership));
module.exports = router;