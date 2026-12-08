const router = require("express").Router();
const auth = require("../middleware/auth"), admin = require("../middleware/admin"), paid = require("../middleware/membership");
const c = require("../controllers/emailController"), a = require("../utils/asyncHandler");
router.post("/send", auth, paid, a(c.send));
router.get("/history", auth, paid, a(c.history));
router.post("/admin-send", auth, admin, a(c.adminSend));
module.exports = router;