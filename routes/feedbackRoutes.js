const router = require("express").Router();
const auth = require("../middleware/auth"), admin = require("../middleware/admin");
const c = require("../controllers/feedbackController"), a = require("../utils/asyncHandler");
router.post("/", auth, a(c.create));
router.get("/mine", auth, a(c.mine));
router.get("/", auth, admin, a(c.adminList));
router.patch("/:id", auth, admin, a(c.update));
module.exports = router;