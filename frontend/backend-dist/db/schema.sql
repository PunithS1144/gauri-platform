-- G.A.U.R.I PostgreSQL Schema
-- Supports both external PostgreSQL (pg) and embedded PGlite

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  persona TEXT NOT NULL DEFAULT 'Elderly Parent',
  guardian_email TEXT,
  simple_mode BOOLEAN NOT NULL DEFAULT TRUE,
  alert_contacts JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scan_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel TEXT NOT NULL,
  content TEXT NOT NULL,
  file_name TEXT,
  scam_probability REAL NOT NULL,
  threat_category TEXT NOT NULL,
  urgency_score REAL NOT NULL,
  fear_score REAL NOT NULL,
  pressure_score REAL NOT NULL,
  manipulation_score REAL NOT NULL,
  financial_risk REAL NOT NULL,
  identity_risk REAL NOT NULL,
  risk_score REAL NOT NULL,
  risk_level TEXT NOT NULL,
  threat_explanation TEXT NOT NULL,
  simple_summary TEXT NOT NULL,
  four_questions JSONB NOT NULL,
  indicators JSONB NOT NULL,
  estimated_loss_usd REAL NOT NULL DEFAULT 0,
  ai_confidence REAL NOT NULL,
  provider_used TEXT NOT NULL,
  model_name TEXT NOT NULL,
  failover_trace JSONB NOT NULL,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS voice_analyses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  duration_sec REAL NOT NULL,
  transcript TEXT NOT NULL,
  emotion TEXT NOT NULL,
  fear_detection REAL NOT NULL,
  urgency_detection REAL NOT NULL,
  pressure_tactics REAL NOT NULL,
  deepfake_probability REAL NOT NULL,
  voice_authenticity REAL NOT NULL,
  scam_probability REAL NOT NULL,
  voice_risk_score REAL NOT NULL,
  voice_trust_score REAL NOT NULL,
  risk_level TEXT NOT NULL,
  acoustic_markers JSONB NOT NULL,
  four_questions JSONB NOT NULL,
  investigation_report TEXT NOT NULL,
  provider_used TEXT NOT NULL,
  model_name TEXT NOT NULL,
  failover_trace JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS risk_snapshots (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  overall_scam_risk_score REAL NOT NULL,
  trust_score REAL NOT NULL,
  risk_level TEXT NOT NULL,
  risk_trend TEXT NOT NULL,
  score_delta REAL NOT NULL,
  ai_confidence REAL NOT NULL,
  potential_financial_loss REAL NOT NULL,
  inputs JSONB NOT NULL,
  contributing_factors JSONB NOT NULL,
  score_change_explanation TEXT NOT NULL,
  trigger_source TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pipeline_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT NOT NULL,
  channel TEXT,
  risk_delta REAL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  channel TEXT NOT NULL,
  severity TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',
  risk_score REAL NOT NULL,
  estimated_loss_usd REAL NOT NULL DEFAULT 0,
  recommended_action TEXT NOT NULL,
  source_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS copilot_messages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  structured_card JSONB,
  provider_used TEXT,
  model_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS risk_twins (
  id TEXT PRIMARY KEY,
  user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  persona TEXT NOT NULL,
  vulnerability_score REAL NOT NULL,
  resilience_score REAL NOT NULL,
  top_vulnerable_channels JSONB NOT NULL,
  protective_controls JSONB NOT NULL,
  simulated_savings_usd REAL NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dataset_samples (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  channel TEXT NOT NULL,
  category TEXT NOT NULL,
  target_group TEXT NOT NULL,
  severity TEXT NOT NULL,
  sample_text TEXT NOT NULL,
  indicators JSONB NOT NULL,
  avg_financial_loss_usd REAL NOT NULL,
  prevalence_trend TEXT NOT NULL,
  detection_rate REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  report_type TEXT NOT NULL,
  risk_score REAL NOT NULL,
  risk_level TEXT NOT NULL,
  summary TEXT NOT NULL,
  markdown_body TEXT NOT NULL,
  recommendations JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS investigations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alert_id TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',
  mitigation_status TEXT NOT NULL,
  response_timeline JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sms_deliveries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alert_id TEXT,
  recipient TEXT NOT NULL,
  message TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_label TEXT NOT NULL,
  failover_trace JSONB NOT NULL,
  queue_status TEXT NOT NULL,
  status TEXT NOT NULL,
  delivered_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS email_deliveries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alert_id TEXT,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_label TEXT NOT NULL,
  failover_trace JSONB NOT NULL,
  delivery_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scans_user_created ON scan_records(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_voice_user_created ON voice_analyses(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_risk_user_created ON risk_snapshots(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_user_created ON pipeline_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_user_status ON alerts(user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sms_user_created ON sms_deliveries(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_user_created ON email_deliveries(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inv_user_created ON investigations(user_id, created_at DESC);
