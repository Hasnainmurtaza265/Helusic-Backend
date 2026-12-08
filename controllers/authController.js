
const User = require("../models/User");
const { signToken } = require("../utils/token");
const fs = require("fs");
const path = require("path");

const validUsername = username =>
  /^[a-z0-9._]{3,30}$/.test(username);

const safeUser = user => ({
  id: user._id,
  name: user.name,
  username: user.username,
  email: user.email,
  avatar: user.avatar,
  role: user.role,
  membership: user.membership,
  isVerified: user.isVerified
});

// REGISTER
exports.register = async (req, res) => {
  try {
    const { name, email, password, username } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername =
      typeof username === "string"
        ? username.trim().toLowerCase()
        : "";

    if (
      normalizedUsername &&
      !validUsername(normalizedUsername)
    ) {
      return res.status(400).json({
        success: false,
        message: "Username must be 3-30 characters and contain only letters, numbers, dots or underscores"
      });
    }

    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    if (
      normalizedUsername &&
      await User.findOne({ username: normalizedUsername })
    ) {
      return res.status(409).json({
        success: false,
        message: "Username already exists"
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      username: normalizedUsername || undefined
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token: signToken(user),
      user: safeUser(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0];

      return res.status(409).json({
        success: false,
        message: field === "username"
          ? "Username already exists"
          : "Email already registered"
      });
    }

    res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      email: (email || "").trim().toLowerCase()
    }).select("+password");

    if (!user || !(await user.comparePassword(password || ""))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    res.json({
      success: true,
      token: signToken(user),
      user: safeUser(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
};

// GET LOGGED-IN USER
exports.me = async (req, res) => {
  res.json({
    success: true,
    user: safeUser(req.user)
  });
};

// CHECK USERNAME
exports.checkUsername = async (req, res) => {
  try {
    const username = (req.query.username || "")
      .trim()
      .toLowerCase();

    if (!validUsername(username)) {
      return res.status(400).json({
        success: false,
        available: false,
        message: "Username must be 3-30 characters and use only letters, numbers, dots or underscores"
      });
    }

    const existingUser = await User.findOne({
      username
    }).select("_id");

    res.json({
      success: true,
      available: !existingUser,
      message: existingUser
        ? "Username already exists"
        : "Username is available"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to check username"
    });
  }
};

// UPDATE PROFILE
exports.updateProfile = async (req, res) => {
  try {
    const { name, username } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty"
        });
      }

      user.name = name.trim();
    }

    if (username !== undefined) {
      if (typeof username !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid username"
        });
      }

      const normalizedUsername = username.trim().toLowerCase();

      if (!validUsername(normalizedUsername)) {
        return res.status(400).json({
          success: false,
          message: "Username must be 3-30 characters and use only letters, numbers, dots or underscores"
        });
      }

      const existingUser = await User.findOne({
        username: normalizedUsername,
        _id: { $ne: user._id }
      }).select("_id");

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Username already exists"
        });
      }

      user.username = normalizedUsername;
    }

    await user.save();

    res.json({
      success: true,
      message: "Profile updated successfully",
      user: safeUser(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Username already exists"
      });
    }

    res.status(500).json({
      success: false,
      message: "Profile update failed"
    });
  }
};

// UPDATE PROFILE AVATAR
exports.updateAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a profile picture"
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      fs.unlink(req.file.path, () => { });
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Delete previous locally stored avatar
    if (user.avatar && user.avatar.startsWith("/uploads/")) {
      const oldPath = path.join(
        __dirname,
        "..",
        user.avatar.replace(/^\/+/, "")
      );

      if (fs.existsSync(oldPath)) {
        fs.unlink(oldPath, () => { });
      }
    }

    user.avatar = `/uploads/profiles/${req.file.filename}`;

    await user.save();

    res.json({
      success: true,
      message: "Profile picture updated successfully",
      user: safeUser(user)
    });
  } catch (error) {
    if (req.file?.path) {
      fs.unlink(req.file.path, () => { });
    }

    res.status(500).json({
      success: false,
      message: "Profile picture update failed"
    });
  }
};
  