require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

(async () => {
  try {
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI missing");
    await mongoose.connect(process.env.MONGO_URI);

    const name = process.env.ADMIN_NAME || "Helusic Admin";
    const email = (process.env.ADMIN_EMAIL || "").toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "";

    if (!email || password.length < 8) {
      throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (minimum 8 characters) in .env");
    }

    let user = await User.findOne({ email });

    if (user) {
      user.role = "admin";
      user.password = password;

      // Older user records may contain the string "free" here,
      // but membership.plan must be a MongoDB Plan ObjectId.
      user.set("membership.plan", null);
      await user.save();
    } else {
      user = await User.create({
        name,
        email,
        password,
        role: "admin",
        membership: { plan: null, status: "inactive" }
      });
    }

    console.log("Admin ready:", user.email);
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
