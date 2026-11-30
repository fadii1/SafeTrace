-- SafeTrace PostgreSQL / Supabase Schema
-- Run this in your Supabase SQL Editor when connecting an external Supabase project.

CREATE TABLE IF NOT EXISTS safetrace_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, -- Format: scrypt:<salt>:<hash>
  role TEXT NOT NULL CHECK (role IN ('citizen', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Citizen reports NEVER store user_id or email to preserve anonymity.
CREATE TABLE IF NOT EXISTS safetrace_reports (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  ai_suggested_category TEXT NOT NULL,
  ai_confidence_label TEXT NOT NULL,
  ai_rationale TEXT NOT NULL,
  district_id TEXT NOT NULL,
  district_name TEXT NOT NULL,
  observed_date TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  summary TEXT NOT NULL,
  encrypted_description TEXT NOT NULL, -- AES-256-GCM ciphertext
  encryption_iv TEXT NOT NULL,
  encryption_tag TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending Review',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  privacy_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  privacy_flag_types JSONB NOT NULL DEFAULT '[]'::jsonb,
  duplicate_flag JSONB NOT NULL DEFAULT '{"isDuplicate":false}'::jsonb,
  reviewer_note TEXT
);

CREATE TABLE IF NOT EXISTS safetrace_review_history (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES safetrace_reports(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  reviewer TEXT NOT NULL,
  timestamp TEXT NOT NULL,
  note TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS safetrace_support_inquiries (
  id TEXT PRIMARY KEY,
  support_topic TEXT NOT NULL,
  district_name TEXT NOT NULL,
  preferred_channel TEXT NOT NULL,
  encrypted_notes TEXT NOT NULL, -- AES-256-GCM ciphertext
  encryption_iv TEXT NOT NULL,
  encryption_tag TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Optional evidence photos attached to anonymous reports.
-- The server re-validates each photo as JPEG, strips EXIF/GPS metadata, and stores it
-- AES-256-GCM encrypted. Only authenticated moderators can retrieve the decrypted image.
CREATE TABLE IF NOT EXISTS safetrace_report_evidence (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES safetrace_reports(id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg')),
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 1048576),
  encrypted_data TEXT NOT NULL, -- AES-256-GCM ciphertext (base64)
  encryption_iv TEXT NOT NULL,
  encryption_tag TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS safetrace_report_evidence_report_id_idx
  ON safetrace_report_evidence (report_id);

-- Enable Row Level Security (backend uses service_role key strictly on server)
ALTER TABLE safetrace_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE safetrace_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE safetrace_review_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE safetrace_support_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE safetrace_report_evidence ENABLE ROW LEVEL SECURITY;

-- Newer Supabase projects do not grant table access automatically. Only the server's
-- service_role gets access; anon/authenticated (browser keys) get nothing.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  safetrace_users,
  safetrace_reports,
  safetrace_review_history,
  safetrace_support_inquiries,
  safetrace_report_evidence
TO service_role;
REVOKE ALL ON
  safetrace_users,
  safetrace_reports,
  safetrace_review_history,
  safetrace_support_inquiries,
  safetrace_report_evidence
FROM anon, authenticated;
