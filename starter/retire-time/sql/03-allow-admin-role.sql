-- retire-time starter kit · step 3 of 5: a real migration (Modules 6 and 13)
--
-- The original profiles_role_check only allowed 'advisor' and 'client'. Try this
-- BEFORE running the migration, and read the error:
--
--   UPDATE profiles SET role = 'admin' WHERE email = 'cara@example.com';
--   -- ERROR: new row for relation "profiles" violates check constraint "profiles_role_check"
--
-- The fix is a migration: drop the old rule by name, and add it back with 'admin' included.
-- Existing rows ('advisor', 'client') still pass the new rule, so nothing else changes.

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('advisor', 'client', 'admin'));

-- Now make YOURSELF the admin. Do this after you've signed in to your app once
-- (Module 7), so your profile exists. Put your own email address in the quotes:
--
--   UPDATE profiles SET role = 'admin' WHERE email = 'you@example.com';
--
-- And confirm a made-up role is still rejected:
--
--   UPDATE profiles SET role = 'superuser' WHERE email = 'ana@example.com';  -- should fail
