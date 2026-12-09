require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173,http://localhost:5174")
  .split(",").map(v => v.trim()).filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed by CORS"));
  },
  credentials: true
}));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (_req, res) => res.json({
  success: true, message: "Helusic API is running",
  endpoints: ["/api/auth", "/api/users", "/api/ads", "/api/plans", "/api/memberships", "/api/feedback", "/api/email", "/api/admin"]
}));

// Route mounts support both /api/... (recommended) and legacy /... paths.
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const adRoutes = require("./routes/adRoutes");
const planRoutes = require("./routes/planRoutes");
const membershipRoutes = require("./routes/membershipRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const emailRoutes = require("./routes/emailRoutes");
const adminRoutes = require("./routes/adminRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/ads", adRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/memberships", membershipRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/email", emailRoutes);
app.use("/api/admin", adminRoutes);

// Backward compatibility for frontend builds that call routes without /api.
app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/ads", adRoutes);
app.use("/plans", planRoutes);
app.use("/memberships", membershipRoutes);
app.use("/feedback", feedbackRoutes);
app.use("/email", emailRoutes);
app.use("/admin", adminRoutes);

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ success: false, message: err.message || "Server error" });
});

const PORT = process.env.PORT || 4000;
connectDB().then(() => app.listen(PORT, () => console.log(`Helusic API running on ${PORT}`)))
  .catch(err => { console.error("MongoDB connection failed:", err.message); process.exit(1); });
