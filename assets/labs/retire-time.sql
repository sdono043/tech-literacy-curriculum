-- A small, made-up copy of the retire-time database for the SQL playground.
-- Loaded fresh for every run, so nothing you change is saved.
-- "Today" in these exercises is 2026-12-01.

CREATE TABLE profiles (
  id           TEXT PRIMARY KEY,
  email        TEXT NOT NULL,
  role         TEXT NOT NULL CHECK (role IN ('client', 'advisor', 'admin')),
  created_at   TEXT NOT NULL,
  last_sign_in TEXT
);

CREATE TABLE positions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES profiles(id),
  ticker     TEXT NOT NULL,
  shares     NUMERIC NOT NULL,
  avg_cost   NUMERIC NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE retirement_plans (
  id                   TEXT PRIMARY KEY,
  user_id              TEXT NOT NULL REFERENCES profiles(id),
  target_age           INTEGER NOT NULL,
  monthly_contribution NUMERIC NOT NULL
);

INSERT INTO profiles VALUES
  ('u1', 'ana@example.com',  'client', '2026-01-10', '2026-11-30'),
  ('u2', 'ben@example.com',  'client', '2026-02-14', '2026-06-01'),
  ('u3', 'cara@example.com', 'admin',  '2025-11-01', '2026-12-01'),
  ('u4', 'dev@example.com',  'client', '2026-03-03', '2026-08-15'),
  ('u5', 'eli@example.com',  'client', '2026-10-20', '2026-10-21'),
  ('u6', 'fay@example.com',  'client', '2026-11-25', NULL);

INSERT INTO positions VALUES
  ('p1', 'u1', 'AAPL', 10, 175.50, '2026-01-12'),
  ('p2', 'u1', 'VTI',  25, 220.00, '2026-02-01'),
  ('p3', 'u1', 'BND',  40,  72.10, '2026-03-15'),
  ('p4', 'u2', 'AAPL',  5, 150.00, '2026-02-20'),
  ('p5', 'u2', 'SPY',   8, 410.00, '2026-02-21'),
  ('p6', 'u3', 'VTI',  12, 200.00, '2025-11-05'),
  ('p7', 'u3', 'QQQ',   6, 380.00, '2026-04-02'),
  ('p8', 'u4', 'AAPL',  0, 160.00, '2026-03-10'),
  ('p9', 'u4', 'GLD',  15, 185.00, '2026-03-11');

INSERT INTO retirement_plans VALUES
  ('r1', 'u1', 62, 800),
  ('r2', 'u3', 60, 1500),
  ('r3', 'u4', 65, 400);
