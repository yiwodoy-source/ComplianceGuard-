import dotenv from "dotenv";
dotenv.config();

import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { bootstrap } from "./db.js";
import app from "./app.js";

const __dir = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3003;
const HOST = process.env.HOST || "0.0.0.0";

// Serve built frontend for local production use
import { createRequire } from "module";
import express from "express";
const distDir = join(__dir, "../dist");
app.use(express.static(distDir, {
  setHeaders(res, filePath) {
    if (filePath.endsWith(".html")) res.setHeader("Cache-Control", "no-store");
    else res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  },
}));
app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(join(distDir, "index.html")));

bootstrap().then(() => {
  app.listen(PORT, HOST, () => console.log(`ComplianceGuard running at http://${HOST}:${PORT}`));
}).catch(e => { console.error("DB bootstrap failed:", e.message); process.exit(1); });
