-- retire-time starter kit · step 2 of 5: made-up users to practice on
-- Run after 01-schema.sql. Every person here is fictional; the email addresses use
-- example.com, which can never receive mail. Dates are relative to today, so the
-- "dormant" and "new this week" queries in Module 14 always have something to find.
--
-- These users can't sign in (they have no Supabase account). They exist so your
-- queries and the admin dashboard have data. You'll sign up as yourself in Module 7.
-- Safe to re-run: it deletes and re-adds only these six practice users.

DELETE FROM profiles WHERE id IN (
  '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000004',
  '00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000006');

INSERT INTO profiles (id, email, role, created_at, last_sign_in) VALUES
  ('00000000-0000-4000-8000-000000000001', 'ana@example.com',  'client',  now() - interval '325 days', now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000000002', 'ben@example.com',  'client',  now() - interval '290 days', now() - interval '183 days'),
  ('00000000-0000-4000-8000-000000000003', 'cara@example.com', 'advisor', now() - interval '395 days', now()),
  ('00000000-0000-4000-8000-000000000004', 'dev@example.com',  'client',  now() - interval '273 days', now() - interval '108 days'),
  ('00000000-0000-4000-8000-000000000005', 'eli@example.com',  'client',  now() - interval '42 days',  now() - interval '41 days'),
  ('00000000-0000-4000-8000-000000000006', 'fay@example.com',  'client',  now() - interval '6 days',   NULL);

INSERT INTO positions (user_id, ticker, shares, avg_cost, created_at) VALUES
  ('00000000-0000-4000-8000-000000000001', 'AAPL', 10, 175.50, now() - interval '320 days'),
  ('00000000-0000-4000-8000-000000000001', 'VTI',  25, 220.00, now() - interval '300 days'),
  ('00000000-0000-4000-8000-000000000001', 'BND',  40,  72.10, now() - interval '260 days'),
  ('00000000-0000-4000-8000-000000000002', 'AAPL',  5, 150.00, now() - interval '285 days'),
  ('00000000-0000-4000-8000-000000000002', 'SPY',   8, 410.00, now() - interval '280 days'),
  ('00000000-0000-4000-8000-000000000003', 'VTI',  12, 200.00, now() - interval '390 days'),
  ('00000000-0000-4000-8000-000000000003', 'QQQ',   6, 380.00, now() - interval '200 days'),
  ('00000000-0000-4000-8000-000000000004', 'AAPL',  0, 160.00, now() - interval '270 days'),
  ('00000000-0000-4000-8000-000000000004', 'GLD',  15, 185.00, now() - interval '250 days');

INSERT INTO retirement_plans (user_id, target_age, monthly_contribution, expected_return_pct) VALUES
  ('00000000-0000-4000-8000-000000000001', 62, 800, 6),
  ('00000000-0000-4000-8000-000000000003', 60, 1500, 7),
  ('00000000-0000-4000-8000-000000000004', 67, 300, 5);

INSERT INTO price_alerts (user_id, ticker, direction, target_price) VALUES
  ('00000000-0000-4000-8000-000000000001', 'AAPL', 'above', 200),
  ('00000000-0000-4000-8000-000000000003', 'QQQ',  'below', 350);

-- Try it (Module 5): SELECT * FROM positions ORDER BY ticker;
