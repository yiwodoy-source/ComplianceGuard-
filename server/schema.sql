-- ComplianceGuard schema for InsForge (PostgreSQL)

-- Records table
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

-- Alert log table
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

-- Renewals table
CREATE TABLE IF NOT EXISTS renewals (
  id         TEXT PRIMARY KEY,
  data       JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Config table
CREATE TABLE IF NOT EXISTS config (
  key   TEXT PRIMARY KEY,
  value JSONB NOT NULL
);

-- Enable Row Level Security
ALTER TABLE records   ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE renewals  ENABLE ROW LEVEL SECURITY;
ALTER TABLE config    ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users full access to all tables
CREATE POLICY "auth_all_records"   ON records   FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_alert_log" ON alert_log FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_renewals"  ON renewals  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all_config"    ON config    FOR ALL TO authenticated USING (true) WITH CHECK (true);
