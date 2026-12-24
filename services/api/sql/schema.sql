-- Nkana Water Digital: login schema (PostgreSQL)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS accounts (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_number TEXT UNIQUE NOT NULL,          -- e.g. NW-2026-001
  meter_number   TEXT UNIQUE,
  customer_name  TEXT NOT NULL,
  balance        NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone      TEXT UNIQUE NOT NULL,              -- E.164, e.g. +260971234567
  full_name  TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Multiple users per account. The owner's phone is the "registered" number.
CREATE TABLE IF NOT EXISTS account_users (
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role   IN ('owner','tenant')),
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('active','pending','revoked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, user_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_owner
  ON account_users(account_id) WHERE role = 'owner' AND status = 'active';

CREATE TABLE IF NOT EXISTS otps (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id  UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  phone       TEXT NOT NULL,
  method      TEXT NOT NULL,
  code_hash   TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  attempts    INT  NOT NULL DEFAULT 0,
  consumed_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS otps_lookup ON otps(account_id, phone, created_at DESC);

CREATE TABLE IF NOT EXISTS departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NOT NULL,
  email TEXT UNIQUE,
  department_id UUID REFERENCES departments(id),
  role TEXT NOT NULL DEFAULT 'staff',
  password_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_account TEXT,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open','in_progress','resolved','closed','escalated')),
  priority TEXT NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low','medium','high','urgent')),
  department_id UUID REFERENCES departments(id),
  assigned_staff_id UUID REFERENCES staff(id),
  created_by_staff_id UUID REFERENCES staff(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS complaint_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  staff_id UUID REFERENCES staff(id),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sample data for testing (account owner is registered with this number)
INSERT INTO accounts (account_number, meter_number, customer_name, balance)
VALUES ('1456264623', '0123456789', 'John Doe', 125.00)
ON CONFLICT DO NOTHING;
-- Replace 971234567 with a number you can receive SMS on (or watch the API console in dev)
INSERT INTO users (phone, full_name) VALUES ('+260971234567', 'John Doe') ON CONFLICT DO NOTHING;
INSERT INTO account_users (account_id, user_id, role, status)
SELECT a.id, u.id, 'owner', 'active'
FROM accounts a, users u
WHERE a.account_number = '1456264623' AND u.phone = '+260971234567'
ON CONFLICT DO NOTHING;
