require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");

const app = express();
app.set("trust proxy", 1);

const configuredOrigins = (process.env.CLIENT_URL || "")
  .split(",").map(v => v.trim().replace(/\/$/, "")).filter(Boolean);
const allowedOrigins = new Set([
  "https://helusic.vercel.app",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  ...configuredOrigins
]);

app.use(cors({
  origin(origin, callback) {
    const isHelusicPreview = /^https:\/\/helusic-[a-z0-9-]+\.vercel\.app$/i.test(origin || "");\n    const isAdminPreview = /^https:\/\/helusic-admin(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(origin || "");
    if (!origin || allowedOrigins.has(origin.replace(/\/$/, "")) || isHelusicPreview || isAdminPreview) {
      return callback(null, true);
    }
    return callback(new Error("Origin not allowed by CORS"));
  },
  credentials: true
}));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (_req, res) => res.json({
  success: true,
  message: "Helusic API is running",
  endpoints: ["/api/auth", "/api/users", "/api/ads", "/api/plans", "/api/memberships", "/api/feedback", "/api/email", "/api/admin"]
}));

// Connect once per serverless instance before API routes access MongoDB.
let databaseConnection;
app.use(async (_req, res, next) => {
  try {
    if (!databaseConnection) databaseConnection = connectDB();
    await databaseConnection;
    next();
  } catch (error) {
    databaseConnection = null;
    console.error("MongoDB connection failed:", error.message);
    res.status(503).json({ success: false, message: "Database connection unavailable" });
  }
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/ads", require("./routes/adRoutes"));
app.use("/api/plans", require("./routes/planRoutes"));
app.use("/api/memberships", require("./routes/membershipRoutes"));
app.use("/api/feedback", require("./routes/feedbackRoutes"));
app.use("/api/email", require("./routes/emailRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ success: false, message: err.message || "Server error" });
});

module.exports = app;
