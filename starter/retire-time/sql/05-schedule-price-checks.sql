-- retire-time starter kit · step 5 of 5: schedule the price checks (Module 11)
-- Do this last, after you've deployed the price-alerts Edge Function (Modules 8 and 10).
--
-- Before you run it:
--   1. Database → Extensions: turn on pg_cron and pg_net.
--   2. Make up a long random string to be your cron secret. Save it in TWO places:
--        a. Edge Functions → Secrets: name CRON_SECRET, value = your string
--        b. Below, in the vault.create_secret line (replace the placeholder)
--   3. Replace YOUR-PROJECT-REF with your project's reference ID
--      (Settings → General, or the part before .supabase.co in your project URL).
--
-- The secret goes in Supabase Vault (encrypted storage inside your database) instead of
-- being pasted straight into the job, so it doesn't sit in plain text in cron.job.

SELECT vault.create_secret('REPLACE-WITH-YOUR-CRON-SECRET', 'cron_secret');

-- Every 15 minutes, Monday to Friday, 14:00–21:59 UTC. pg_cron runs on UTC, not your
-- local time. US market hours (9:30am–4pm Eastern) are 14:30–21:00 UTC in winter
-- and 13:30–20:00 UTC in summer; see Module 11 for how to handle the shift.
SELECT cron.schedule(
  'check-prices',
  '*/15 14-21 * * 1-5',
  $job$
  SELECT net.http_post(
    url     := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/price-alerts',
    headers := jsonb_build_object(
                 'Content-Type',  'application/json',
                 'x-cron-secret', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret')),
    body    := '{"action": "check_prices"}'::jsonb
  );
  $job$
);

-- Check on it (Module 11, Lab 2):
--   SELECT jobname, schedule, active FROM cron.job;
--   SELECT status, start_time, return_message FROM cron.job_run_details ORDER BY start_time DESC LIMIT 5;
--   SELECT status_code, content FROM net._http_response ORDER BY created DESC LIMIT 5;
--
-- To stop it:  SELECT cron.unschedule('check-prices');
