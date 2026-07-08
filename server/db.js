/**
 * Database client — Neon Postgres via `pg`.
 *
 * Connection string is read from DATABASE_URL environment variable.
 * Set this in .env (local) and in Vercel environment variables (production).
 *
 * Falls back to a local SQLite-compatible shim is NOT supported here —
 * always use a real Postgres connection string.
 */
import pg from "pg";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error("FATAL: DATABASE_URL is not defined.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
});

// ── Schema bootstrap ─────────────────────────────────────────
export async function bootstrap() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id           TEXT PRIMARY KEY,
      username     TEXT UNIQUE NOT NULL,
      password     TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role         TEXT NOT NULL DEFAULT 'viewer',
      created_at   TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS records (
      id                   TEXT PRIMARY KEY,
      name                 TEXT NOT NULL,
      category             TEXT NOT NULL DEFAULT 'custom',
      vendor               TEXT DEFAULT '—',
      dept                 TEXT DEFAULT 'General',
      prop_name            TEXT DEFAULT 'Main Office',
      description          TEXT DEFAULT '',
      issue_date           TEXT,
      expiry_date          TEXT NOT NULL,
      reminder_days        INTEGER DEFAULT 30,
      cost                 NUMERIC DEFAULT 0,
      cycle                TEXT DEFAULT 'Yearly',
      status               TEXT DEFAULT 'Active',
      paid                 BOOLEAN DEFAULT FALSE,
      phone                TEXT DEFAULT '',
      email                TEXT DEFAULT '',
      source               TEXT DEFAULT 'manual',
      alerts_sent          JSONB DEFAULT '[]',
      last_auto_alert_date TEXT,
      active_renewal_id    TEXT,
      edited               BOOLEAN DEFAULT FALSE,
      created_at           TIMESTAMPTZ DEFAULT NOW(),
      updated_at           TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS alert_log (
      id          TEXT PRIMARY KEY,
      record_id   TEXT,
      record_name TEXT,
      channels    JSONB DEFAULT '[]',
      status      TEXT DEFAULT 'sent',
      preview     TEXT,
      time        TEXT,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS renewals (
      id         TEXT PRIMARY KEY,
      data       JSONB NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS config (
      key   TEXT PRIMARY KEY,
      value JSONB NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_records_expiry   ON records(expiry_date);
    CREATE INDEX IF NOT EXISTS idx_alert_log_record ON alert_log(record_id);
    CREATE INDEX IF NOT EXISTS idx_users_username   ON users(username);
  `);

  // Seed default users if none exist
  const { rows } = await pool.query("SELECT COUNT(*) AS c FROM users");
  if (parseInt(rows[0].c) === 0) {
    await pool.query(
      "INSERT INTO users (id, username, password, display_name, role) VALUES ($1,$2,$3,$4,$5)",
      ["u1", "admin", bcrypt.hashSync("admin123", 10), "Administrator", "admin"]
    );
    await pool.query(
      "INSERT INTO users (id, username, password, display_name, role) VALUES ($1,$2,$3,$4,$5)",
      ["u2", "manager", bcrypt.hashSync("manager123", 10), "Manager", "manager"]
    );
    await pool.query(
      "INSERT INTO users (id, username, password, display_name, role) VALUES ($1,$2,$3,$4,$5)",
      ["u3", "bookends", bcrypt.hashSync("bookends123", 10), "Bookends", "viewer"]
    );
    console.log("Default users seeded.");
  }
}

export default pool;
