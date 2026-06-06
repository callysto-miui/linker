const express = require("express");
const { v4: uuidv4 } = require("uuid");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// In-memory store: token -> { url, expiresAt }
const linkStore = new Map();

// Cleanup expired links every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [token, data] of linkStore.entries()) {
    if (data.expiresAt && now > data.expiresAt) {
      linkStore.delete(token);
    }
  }
}, 5 * 60 * 1000);

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Create a one-time link
app.post("/api/create", (req, res) => {
  const { url, expiryMinutes } = req.body;

  if (!url || typeof url !== "string") {
    return res.status(400).json({ error: "Invalid URL" });
  }

  // Basic URL validation
  try {
    new URL(url);
  } catch {
    return res.status(400).json({ error: "Please enter a valid URL including http:// or https://" });
  }

  const token = uuidv4().replace(/-/g, "").substring(0, 10);
  const expiresAt = expiryMinutes ? Date.now() + expiryMinutes * 60 * 1000 : null;

  linkStore.set(token, { url, expiresAt, createdAt: Date.now() });

  const baseUrl = req.protocol + "://" + req.get("host");
  res.json({ token, shortUrl: `${baseUrl}/v/${token}` });
});

// Check if link exists (without burning it)
app.get("/api/check/:token", (req, res) => {
  const { token } = req.params;
  const data = linkStore.get(token);

  if (!data) {
    return res.json({ exists: false });
  }

  if (data.expiresAt && Date.now() > data.expiresAt) {
    linkStore.delete(token);
    return res.json({ exists: false, reason: "expired" });
  }

  res.json({ exists: true });
});

// The viewer page — burns the link on first load
app.get("/v/:token", (req, res) => {
  const { token } = req.params;
  const data = linkStore.get(token);

  if (!data) {
    return res.sendFile(path.join(__dirname, "public", "burned.html"));
  }

  if (data.expiresAt && Date.now() > data.expiresAt) {
    linkStore.delete(token);
    return res.sendFile(path.join(__dirname, "public", "burned.html"));
  }

  // BURN the link immediately
  linkStore.delete(token);

  // Serve the viewer with the URL embedded (never exposed in address bar)
  const targetUrl = data.url;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>OneLink Viewer</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; }

    #overlay {
      position: fixed;
      inset: 0;
      background: #0a0a0a;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      font-family: 'Courier New', monospace;
      color: #e0ff60;
      transition: opacity 0.6s ease;
    }
    #overlay.fade-out { opacity: 0; pointer-events: none; }

    .burn-icon { font-size: 3rem; margin-bottom: 1rem; animation: pulse 1s infinite; }
    @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.15)} }

    .burn-text { font-size: 1rem; letter-spacing: 0.2em; text-transform: uppercase; margin-bottom: 0.5rem; }
    .burn-sub { font-size: 0.75rem; color: #888; letter-spacing: 0.1em; }

    iframe {
      width: 100%;
      height: 100%;
      border: none;
      display: block;
    }

    #warning-bar {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      background: rgba(10,10,10,0.85);
      color: #e0ff60;
      font-family: 'Courier New', monospace;
      font-size: 0.7rem;
      text-align: center;
      padding: 6px;
      letter-spacing: 0.1em;
      z-index: 1000;
      border-top: 1px solid #333;
    }
  </style>
</head>
<body>
  <div id="overlay">
    <div class="burn-icon">🔥</div>
    <div class="burn-text">Link Burned</div>
    <div class="burn-sub">This link has been destroyed. Loading content...</div>
  </div>

  <iframe id="frame" src="${targetUrl}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"></iframe>

  <div id="warning-bar">🔒 ONE-TIME LINK — Already burned. Real URL is hidden.</div>

  <script>
    setTimeout(() => {
      document.getElementById('overlay').classList.add('fade-out');
      setTimeout(() => document.getElementById('overlay').remove(), 700);
    }, 2000);
  </script>
</body>
</html>`;

  res.send(html);
});

// Fallback
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`OneLink server running on port ${PORT}`);
});
