const router = require("express").Router();

const UPSTREAM_BASE = (process.env.SAAVN_API_BASE || "https://saavn.bycomsolutions.com").replace(/\/$/, "");

// Proxy music requests through this backend so browser CORS restrictions on the
// third-party music API do not block search/playback metadata.
router.get("*", async (req, res) => {
  const routePath = req.path || "/";
  if (!routePath.startsWith("/") || routePath.includes("..")) {
    return res.status(400).json({ success: false, message: "Invalid music API path" });
  }

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query || {})) {
    if (Array.isArray(value)) value.forEach(item => query.append(key, String(item)));
    else if (value !== undefined) query.set(key, String(value));
  }

  const upstreamUrl = `${UPSTREAM_BASE}/api${routePath}${query.toString() ? `?${query}` : ""}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    });
    const body = await upstream.text();
    res.status(upstream.status);
    res.set("Content-Type", upstream.headers.get("content-type") || "application/json");
    res.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
    return res.send(body);
  } catch (error) {
    console.error("Saavn proxy request failed:", error.message);
    return res.status(502).json({
      success: false,
      message: "Music provider is temporarily unreachable. Please try again.",
    });
  }
});

module.exports = router;
