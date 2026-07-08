import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

dotenv.config();
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import pool, { bootstrap } from "./db.js";

const __dir = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3003;
const HOST = process.env.HOST || "0.0.0.0";
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error("FATAL: JWT_SECRET is not defined.");
  process.exit(1);
}

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "10mb" }));

// ── Serve built React app ─────────────────────────────────────
const distDir = join(__dir, "../dist");
app.use(express.static(distDir, {
  setHeaders(res, filePath) {
    if (filePath.endsWith(".html")) {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    } else {
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    }
  },
}));

// ── Auth middleware ───────────────────────────────────────────
function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Unauthorized" });
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Admin only" });
  next();
}

// ── Auth routes ───────────────────────────────────────────────
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 20,
  standardHeaders: true, legacyHeaders: false,
  message: { error: "Too many login attempts. Try again in 15 minutes." },
});

app.post("/api/auth/login", loginLimiter, async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: "Username and password required" });
  try {
    const { rows } = await pool.query("SELECT * FROM users WHERE username = $1", [username.trim().toLowerCase()]);
    const user = rows[0];
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: "Invalid username or password" });
    }
    const token = jwt.sign(
      { id: user.id, username: user.username, displayName: user.display_name, role: user.role },
      JWT_SECRET,
      { expiresIn: "8h" }
    );
    res.json({ token, user: { id: user.id, username: user.username, displayName: user.display_name, role: user.role } });
  } catch (e) {
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/auth/me", auth, async (req, res) => {
  const { rows } = await pool.query("SELECT id, username, display_name, role FROM users WHERE id = $1", [req.user.id]);
  if (!rows.length) return res.status(404).json({ error: "User not found" });
  const u = rows[0];
  res.json({ id: u.id, username: u.username, displayName: u.display_name, role: u.role });
});

// ── Users ─────────────────────────────────────────────────────
app.get("/api/users", auth, adminOnly, async (_req, res) => {
  const { rows } = await pool.query("SELECT id, username, display_name, role FROM users ORDER BY created_at");
  res.json(rows.map(u => ({ id: u.id, username: u.username, displayName: u.display_name, role: u.role })));
});

app.post("/api/users", auth, adminOnly, async (req, res) => {
  const { username, password, displayName, role } = req.body;
  if (!username || !password || !displayName) return res.status(400).json({ error: "Missing fields" });
  const id = "u" + Date.now();
  try {
    await pool.query(
      "INSERT INTO users (id, username, password, display_name, role) VALUES ($1,$2,$3,$4,$5)",
      [id, username.toLowerCase(), bcrypt.hashSync(password, 10), displayName, role || "viewer"]
    );
    res.json({ id, username, displayName, role: role || "viewer" });
  } catch {
    res.status(409).json({ error: "Username already exists" });
  }
});

app.put("/api/users/:id", auth, adminOnly, async (req, res) => {
  const { username, password, displayName, role } = req.body;
  const { rows } = await pool.query("SELECT * FROM users WHERE id = $1", [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: "User not found" });
  const user = rows[0];
  const newPw = password ? bcrypt.hashSync(password, 10) : user.password;
  await pool.query(
    "UPDATE users SET username=$1, password=$2, display_name=$3, role=$4 WHERE id=$5",
    [username || user.username, newPw, displayName || user.display_name, role || user.role, req.params.id]
  );
  res.json({ ok: true });
});

app.delete("/api/users/:id", auth, adminOnly, async (req, res) => {
  const { rows } = await pool.query("SELECT COUNT(*) AS c FROM users");
  if (parseInt(rows[0].c) <= 1) return res.status(400).json({ error: "Cannot delete the last user" });
  await pool.query("DELETE FROM users WHERE id = $1", [req.params.id]);
  res.json({ ok: true });
});

// ── Record mapper ─────────────────────────────────────────────
const toRecord = row => ({
  id: row.id, name: row.name, category: row.category,
  vendor: row.vendor || "—", dept: row.dept || "General",
  propName: row.prop_name || "Main Office", description: row.description || "",
  issueDate: row.issue_date, expiryDate: row.expiry_date,
  reminderDays: row.reminder_days, cost: Number(row.cost || 0),
  cycle: row.cycle, status: row.status, paid: !!row.paid,
  phone: row.phone || "", email: row.email || "",
  source: row.source,
  alertsSent: Array.isArray(row.alerts_sent) ? row.alerts_sent : JSON.parse(row.alerts_sent || "[]"),
  lastAutoAlertDate: row.last_auto_alert_date || null,
  activeRenewalId: row.active_renewal_id || null,
  _edited: !!row.edited,
});

// ── Records ───────────────────────────────────────────────────
app.get("/api/records", auth, async (_req, res) => {
  const { rows } = await pool.query("SELECT * FROM records ORDER BY expiry_date ASC");
  res.json(rows.map(toRecord));
});

app.post("/api/records/bulk", auth, async (req, res) => {
  const records = req.body;
  if (!Array.isArray(records)) return res.status(400).json({ error: "Expected array" });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const r of records) {
      await client.query(`
        INSERT INTO records (id,name,category,vendor,dept,prop_name,description,issue_date,expiry_date,
          reminder_days,cost,cycle,status,paid,phone,email,source,alerts_sent,last_auto_alert_date,
          active_renewal_id,edited,updated_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,NOW())
        ON CONFLICT(id) DO UPDATE SET
          name=EXCLUDED.name, category=EXCLUDED.category, vendor=EXCLUDED.vendor,
          dept=EXCLUDED.dept, prop_name=EXCLUDED.prop_name, description=EXCLUDED.description,
          issue_date=EXCLUDED.issue_date, expiry_date=EXCLUDED.expiry_date,
          reminder_days=EXCLUDED.reminder_days, cost=EXCLUDED.cost, cycle=EXCLUDED.cycle,
          status=EXCLUDED.status, paid=EXCLUDED.paid, phone=EXCLUDED.phone, email=EXCLUDED.email,
          alerts_sent=EXCLUDED.alerts_sent, last_auto_alert_date=EXCLUDED.last_auto_alert_date,
          active_renewal_id=EXCLUDED.active_renewal_id, edited=EXCLUDED.edited, updated_at=NOW()
      `, [
        r.id, r.name, r.category, r.vendor || "—", r.dept || "General", r.propName || "Main Office",
        r.description || "", r.issueDate, r.expiryDate, r.reminderDays || 30, r.cost || 0,
        r.cycle || "Yearly", r.status || "Active", !!r.paid, r.phone || "", r.email || "",
        r.source || "manual", JSON.stringify(r.alertsSent || []),
        r.lastAutoAlertDate || null, r.activeRenewalId || null, !!r._edited,
      ]);
    }
    await client.query("COMMIT");
    res.json({ ok: true, count: records.length });
  } catch (e) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});

app.put("/api/records/:id", auth, async (req, res) => {
  const r = req.body;
  await pool.query(`
    UPDATE records SET name=$1,category=$2,vendor=$3,dept=$4,prop_name=$5,description=$6,
      issue_date=$7,expiry_date=$8,reminder_days=$9,cost=$10,cycle=$11,status=$12,paid=$13,
      phone=$14,email=$15,alerts_sent=$16,last_auto_alert_date=$17,active_renewal_id=$18,
      edited=$19,updated_at=NOW() WHERE id=$20
  `, [
    r.name, r.category, r.vendor || "—", r.dept || "General", r.propName || "Main Office",
    r.description || "", r.issueDate, r.expiryDate, r.reminderDays || 30, r.cost || 0,
    r.cycle || "Yearly", r.status || "Active", !!r.paid, r.phone || "", r.email || "",
    JSON.stringify(r.alertsSent || []), r.lastAutoAlertDate || null, r.activeRenewalId || null,
    !!r._edited, req.params.id,
  ]);
  res.json({ ok: true });
});

app.delete("/api/records/:id", auth, async (req, res) => {
  if (req.user?.role === "viewer") return res.status(403).json({ error: "Viewers cannot delete records" });
  await pool.query("DELETE FROM records WHERE id = $1", [req.params.id]);
  res.json({ ok: true });
});

app.delete("/api/records", auth, adminOnly, async (_req, res) => {
  await pool.query("DELETE FROM records");
  res.json({ ok: true });
});

// ── Alert Log ─────────────────────────────────────────────────
app.get("/api/alert-log", auth, async (_req, res) => {
  const { rows } = await pool.query("SELECT * FROM alert_log ORDER BY created_at DESC LIMIT 200");
  res.json(rows.map(r => ({
    id: r.id, recordId: r.record_id, recordName: r.record_name,
    channels: Array.isArray(r.channels) ? r.channels : JSON.parse(r.channels || "[]"),
    status: r.status, preview: r.preview, time: r.time,
  })));
});

app.post("/api/alert-log", auth, async (req, res) => {
  const e = req.body;
  await pool.query(`
    INSERT INTO alert_log (id,record_id,record_name,channels,status,preview,time)
    VALUES ($1,$2,$3,$4,$5,$6,$7)
    ON CONFLICT(id) DO UPDATE SET
      channels=EXCLUDED.channels, status=EXCLUDED.status,
      preview=EXCLUDED.preview, time=EXCLUDED.time
  `, [e.id, e.recordId, e.recordName, JSON.stringify(e.channels || []), e.status || "sent", e.preview || "", e.time || ""]);
  res.json({ ok: true });
});

// ── Renewals ──────────────────────────────────────────────────
app.get("/api/renewals", auth, async (_req, res) => {
  const { rows } = await pool.query("SELECT data FROM renewals ORDER BY created_at DESC");
  res.json(rows.map(r => r.data));
});

app.post("/api/renewals/bulk", auth, async (req, res) => {
  const renewals = req.body;
  if (!Array.isArray(renewals)) return res.status(400).json({ error: "Expected array" });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM renewals");
    for (const r of renewals) {
      await client.query("INSERT INTO renewals (id, data) VALUES ($1, $2)", [r.id, JSON.stringify(r)]);
    }
    await client.query("COMMIT");
    res.json({ ok: true });
  } catch (e) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});

// ── Config ────────────────────────────────────────────────────
app.get("/api/config", auth, async (_req, res) => {
  const { rows } = await pool.query("SELECT value FROM config WHERE key = 'alertConfig'");
  res.json(rows.length ? rows[0].value : null);
});

app.put("/api/config", auth, adminOnly, async (req, res) => {
  await pool.query(
    "INSERT INTO config (key, value) VALUES ('alertConfig', $1) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value",
    [JSON.stringify(req.body)]
  );
  res.json({ ok: true });
});

// ── AI Proxy ──────────────────────────────────────────────────
app.post("/api/ai-proxy", auth, express.json({ limit: "15mb" }), async (req, res) => {
  const { provider, endpoint, body } = req.body;
  if (!provider || !endpoint || !body) return res.status(400).json({ error: "Missing provider, endpoint, or body" });
  try {
    const headers = { "Content-Type": "application/json" };
    if (provider === "anthropic") {
      headers["x-api-key"] = req.headers["x-anthropic-key"];
      headers["anthropic-version"] = "2023-06-01";
    } else if (provider === "openai") {
      headers["Authorization"] = `Bearer ${req.headers["x-openai-key"]}`;
    }
    const url = provider === "gemini" ? `${endpoint}&key=${req.headers["x-gemini-key"]}` : endpoint;
    const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Health ────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// ── Error handler ─────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: process.env.NODE_ENV === "production" ? "Internal Server Error" : err.message });
});

// ── SPA fallback ──────────────────────────────────────────────
app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(join(distDir, "index.html")));

// ── Start ─────────────────────────────────────────────────────
bootstrap().then(() => {
  app.listen(PORT, HOST, () => {
    console.log(`ComplianceGuard running at http://${HOST}:${PORT}`);
  });
}).catch(e => {
  console.error("Failed to bootstrap database:", e.message);
  process.exit(1);
});
