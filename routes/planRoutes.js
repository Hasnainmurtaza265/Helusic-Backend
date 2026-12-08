const router = require("express").Router();
const auth = require("../middleware/auth"), admin = require("../middleware/admin");
const c = require("../controllers/planController"), a = require("../utils/asyncHandler");
router.get("/", a(c.list));
router.get("/admin", auth, admin, a(c.adminList));
router.post("/", auth, admin, a(c.create));
router.put("/:id", auth, admin, a(c.update));
router.delete("/:id", auth, admin, a(c.remove));
module.exports = router;