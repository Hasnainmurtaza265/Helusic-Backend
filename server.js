require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");

const app = express();
app.set("trust proxy", 1);

const defaultOrigins = [
  "https://helusic.vercel.app",
  "http://localhost:5173",
  "http://localhost:5174",
];
const configuredOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map(value => value.trim().replace(/\/$/, ""))
  .filter(Boolean);
const allowedOrigins = [...new Set([...defaultOrigins, ...configuredOrigins])];

const corsOptions = {
  origin(origin, callback) {
    const normalizedOrigin = origin ? origin.replace(/\/$/, "") : "";
    // Requests without an Origin (health checks/server-to-server) are allowed.
    // For browser requests, only the configured origins receive CORS headers.
    if (!origin || allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Accept"],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (_req, res) => res.json({
  success: true,
  message: "Helusic API is running",
  endpoints: ["/api/auth", "/api/users", "/api/ads", "/api/plans", "/api/memberships", "/api/feedback", "/api/email", "/api/admin", "/api/music"],
}));

app.use("/api/music", require("./routes/musicRoutes"));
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

const PORT = process.env.PORT || 4000;
connectDB().then(() => app.listen(PORT, () => console.log(`Helusic API running on ${PORT}`)))
  .catch(err => { console.error("MongoDB connection failed:", err.message); process.exit(1); });
