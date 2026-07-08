/**
 * ComplianceGuard API client.
 *
 * When VITE_API_MODE=insforge (InsForge deployment):
 *   - Auth: validates username/password against the `users` table in InsForge Postgres
 *   - Data: reads/writes directly to InsForge Postgres via the SDK
 *
 * Otherwise (local Express/SQLite):
 *   - All calls go to /api/* on the same origin
 */

// ── Detect mode ───────────────────────────────────────────────
const USE_INSFORGE = import.meta.env.VITE_API_MODE === "insforge";
const INSFORGE_URL = import.meta.env.VITE_INSFORGE_URL || "https://q3bnw3vt.us-east.insforge.app";
const INSFORGE_KEY = import.meta.env.VITE_INSFORGE_KEY || "ik_034d5f92462c0a208028b0f807ec9b0d";

// ── Token helpers ─────────────────────────────────────────────
export const getToken = () => sessionStorage.getItem("cg_token");
export const setToken = tok => sessionStorage.setItem("cg_token", tok);
export const clearToken = () => sessionStorage.removeItem("cg_token");

// ══════════════════════════════════════════════════════════════
// LOCAL EXPRESS MODE  (/api/*)
// ══════════════════════════════════════════════════════════════
const BASE = "/api";

function localHeaders() {
  const tok = getToken();
  return {
    "Content-Type": "application/json",
    ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
  };
}

async function localReq(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: localHeaders(),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (res.status === 401) { clearToken(); window.dispatchEvent(new Event("cg:session-expired")); return null; }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ══════════════════════════════════════════════════════════════
// INSFORGE MODE  (SDK → hosted Postgres)
// ══════════════════════════════════════════════════════════════
let _insforge = null;
async function getInsforge() {
  if (_insforge) return _insforge;
  const { createClient } = await import("@insforge/sdk");
  _insforge = createClient({ baseUrl: INSFORGE_URL, anonKey: INSFORGE_KEY });
  return _insforge;
}

async function ifDb() {
  const c = await getInsforge();
  return c.database;
}

// ── InsForge auth (username → email mapping) ──────────────────
async function ifLogin(username, password) {
  const db = await ifDb();
  const { data, error } = await db
    .from("users")
    .select("id, username, password_hash, display_name, role")
    .eq("username", username.trim().toLowerCase())
    .limit(1);
  if (error) throw new Error("Authentication service unavailable");
  if (!data?.length) throw new Error("Invalid username or password");
  const user = data[0];
  // bcrypt comparison — import dynamically to keep bundle lean
  const bcrypt = await import("bcryptjs");
  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) throw new Error("Invalid username or password");
  const payload = { id: user.id, username: user.username, role: user.role, ts: Date.now() };
  const token = btoa(JSON.stringify(payload));
  setToken(token);
  return { token, user: { id: user.id, username: user.username, displayName: user.display_name, role: user.role } };
}

function ifTokenValid() {
  const tok = getToken();
  if (!tok) return false;
  try {
    const p = JSON.parse(atob(tok));
    return Date.now() - p.ts < 8 * 60 * 60 * 1000;
  } catch { return false; }
}

// ── InsForge record mappers ───────────────────────────────────
function toRecord(row) {
  return {
    id: row.id, name: row.name, category: row.category,
    vendor: row.vendor || "—", dept: row.dept || "General",
    propName: row.prop_name || "Main Office", description: row.description || "",
    issueDate: row.issue_date, expiryDate: row.expiry_date,
    reminderDays: row.reminder_days, cost: Number(row.cost || 0),
    cycle: row.cycle, status: row.status, paid: !!row.paid,
    phone: row.phone || "", email: row.email || "",
    source: row.source, alertsSent: row.alerts_sent || [],
    lastAutoAlertDate: row.last_auto_alert_date || null,
    activeRenewalId: row.active_renewal_id || null,
    _edited: !!row.edited,
  };
}
function fromRecord(r) {
  return {
    id: r.id, name: r.name, category: r.category,
    vendor: r.vendor || "—", dept: r.dept || "General",
    prop_name: r.propName || "Main Office", description: r.description || "",
    issue_date: r.issueDate, expiry_date: r.expiryDate,
    reminder_days: r.reminderDays || 30, cost: r.cost || 0,
    cycle: r.cycle || "Yearly", status: r.status || "Active",
    paid: !!r.paid, phone: r.phone || "", email: r.email || "",
    source: r.source || "manual", alerts_sent: r.alertsSent || [],
    last_auto_alert_date: r.lastAutoAlertDate || null,
    active_renewal_id: r.activeRenewalId || null,
    edited: !!r._edited,
  };
}

// ══════════════════════════════════════════════════════════════
// UNIFIED EXPORTS — same interface regardless of mode
// ══════════════════════════════════════════════════════════════

// ── Auth ──────────────────────────────────────────────────────
export async function apiLogin(username, password) {
  if (USE_INSFORGE) return ifLogin(username, password);
  const data = await localReq("POST", "/auth/login", { username, password });
  if (data?.token) setToken(data.token);
  return data;
}

export async function apiMe() {
  if (USE_INSFORGE) {
    if (!ifTokenValid()) return null;
    const tok = getToken();
    const p = JSON.parse(atob(tok));
    const db = await ifDb();
    const { data } = await db.from("users").select("id, username, display_name, role").eq("id", p.id).limit(1);
    if (!data?.length) return null;
    return { id: data[0].id, username: data[0].username, displayName: data[0].display_name, role: data[0].role };
  }
  return localReq("GET", "/auth/me");
}

// ── Users ─────────────────────────────────────────────────────
export async function apiGetUsers() {
  if (USE_INSFORGE) {
    const db = await ifDb();
    const { data } = await db.from("users").select("id, username, display_name, role");
    return (data || []).map(u => ({ id: u.id, username: u.username, displayName: u.display_name, role: u.role }));
  }
  return localReq("GET", "/users");
}
export const apiCreateUser = async (u) => {
  if (USE_INSFORGE) throw new Error("User management via InsForge dashboard");
  return localReq("POST", "/users", u);
};
export const apiUpdateUser = async (id, u) => {
  if (USE_INSFORGE) throw new Error("User management via InsForge dashboard");
  return localReq("PUT", `/users/${id}`, u);
};
export const apiDeleteUser = async (id) => {
  if (USE_INSFORGE) throw new Error("User management via InsForge dashboard");
  return localReq("DELETE", `/users/${id}`);
};

// ── Records ───────────────────────────────────────────────────
export async function apiGetRecords() {
  if (USE_INSFORGE) {
    const db = await ifDb();
    const { data, error } = await db.from("records").select("*").order("expiry_date", { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []).map(toRecord);
  }
  return localReq("GET", "/records");
}
export async function apiBulkRecords(records) {
  if (USE_INSFORGE) {
    if (!records?.length) return { ok: true };
    const db = await ifDb();
    const { error } = await db.from("records").upsert(records.map(fromRecord));
    if (error) throw new Error(error.message);
    return { ok: true };
  }
  return localReq("POST", "/records/bulk", records);
}
export const apiUpdateRecord = async (id, r) => {
  if (USE_INSFORGE) {
    const db = await ifDb();
    await db.from("records").update(fromRecord(r)).eq("id", id);
    return { ok: true };
  }
  return localReq("PUT", `/records/${id}`, r);
};
export const apiDeleteRecord = async (id) => {
  if (USE_INSFORGE) {
    const db = await ifDb();
    await db.from("records").delete().eq("id", id);
    return { ok: true };
  }
  return localReq("DELETE", `/records/${id}`);
};
export const apiClearRecords = async () => {
  if (USE_INSFORGE) {
    const db = await ifDb();
    await db.from("records").delete().neq("id", "");
    return { ok: true };
  }
  return localReq("DELETE", "/records");
};

// ── Alert Log ─────────────────────────────────────────────────
export async function apiGetAlertLog() {
  if (USE_INSFORGE) {
    const db = await ifDb();
    const { data } = await db.from("alert_log").select("*").order("created_at", { ascending: false }).limit(200);
    return (data || []).map(r => ({ id: r.id, recordId: r.record_id, recordName: r.record_name, channels: r.channels || [], status: r.status, preview: r.preview, time: r.time }));
  }
  return localReq("GET", "/alert-log");
}
export async function apiAddAlertEntry(entry) {
  if (USE_INSFORGE) {
    const db = await ifDb();
    await db.from("alert_log").upsert({ id: entry.id, record_id: entry.recordId, record_name: entry.recordName, channels: entry.channels || [], status: entry.status || "sent", preview: entry.preview || "", time: entry.time || "" });
    return { ok: true };
  }
  return localReq("POST", "/alert-log", entry);
}

// ── Renewals ──────────────────────────────────────────────────
export async function apiGetRenewals() {
  if (USE_INSFORGE) {
    const db = await ifDb();
    const { data } = await db.from("renewals").select("data").order("created_at", { ascending: false });
    return (data || []).map(r => r.data);
  }
  return localReq("GET", "/renewals");
}
export async function apiBulkRenewals(renewals) {
  if (USE_INSFORGE) {
    const db = await ifDb();
    await db.from("renewals").delete().neq("id", "");
    if (renewals?.length) await db.from("renewals").insert(renewals.map(r => ({ id: r.id, data: r })));
    return { ok: true };
  }
  return localReq("POST", "/renewals/bulk", renewals);
}

// ── Config ────────────────────────────────────────────────────
export async function apiGetConfig() {
  if (USE_INSFORGE) {
    const db = await ifDb();
    const { data } = await db.from("config").select("value").eq("key", "alertConfig").limit(1);
    return data?.[0]?.value || null;
  }
  return localReq("GET", "/config");
}
export async function apiSaveConfig(cfg) {
  if (USE_INSFORGE) {
    const db = await ifDb();
    await db.from("config").upsert({ key: "alertConfig", value: cfg });
    return { ok: true };
  }
  return localReq("PUT", "/config", cfg);
}

// ── Health ────────────────────────────────────────────────────
export const apiHealth = () => USE_INSFORGE
  ? getInsforge().then(() => ({ ok: true }))
  : localReq("GET", "/health");
