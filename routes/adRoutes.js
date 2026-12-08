const router = require("express").Router();
const auth = require("../middleware/auth"), admin = require("../middleware/admin");
const c = require("../controllers/adController"), a = require("../utils/asyncHandler");
router.get("/", a(async (req, res) => {
  if (req.headers.authorization) {
    try {
      await new Promise((resolve, reject) => auth(req, res, err => err ? reject(err) : resolve()));
      if (req.user.role !== "admin" && req.user.hasActiveMembership()) return res.json({ success: true, ads: [] });
    } catch (_) {}
  }
  return c.listActive(req, res);
}));
router.post("/", auth, admin, a(c.create));
router.put("/:id", auth, admin, a(c.update));
router.delete("/:id", auth, admin, a(c.remove));
module.exports = router;