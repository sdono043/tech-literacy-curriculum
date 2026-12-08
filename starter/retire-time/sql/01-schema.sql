-- retire-time starter kit · step 1 of 5: the tables
-- Paste this whole file into your Supabase project's SQL Editor and click Run.
-- It's safe to run on a brand-new, empty project. (Modules 5 and 6)
--
-- This is a cleaned-up copy of the retire-time database: the same tables and
-- columns, with no real users or data. Step 2 adds made-up users to practice on.

-- ---------------------------------------------------------------------------
-- profiles: one row per user. Supabase keeps sign-in details in auth.users;
-- this is our own table of app data about each user.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id           uuid PRIMARY KEY,           -- the same id as auth.users.id for real sign-ups
  email        text NOT NULL,
  role         text NOT NULL DEFAULT 'client',
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_sign_in timestamptz,
  -- The ORIGINAL rule only allowed two roles. Step 3 is the migration that adds 'admin',
  -- exactly the change retire-time had to make (Modules 6 and 13).
  CONSTRAINT profiles_role_check CHECK (role IN ('advisor', 'client'))
);
-- Note: in the real app, profiles.id also REFERENCES auth.users(id). The starter kit
-- leaves that out so the made-up practice users in step 2 can exist without real accounts.

CREATE TABLE IF NOT EXISTS positions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  ticker     text NOT NULL CHECK (ticker ~ '^[A-Z.]{1,6}$'),
  shares     numeric NOT NULL CHECK (shares >= 0),
  avg_cost   numeric NOT NULL CHECK (avg_cost >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS positions_user_id_idx ON positions (user_id);

CREATE TABLE IF NOT EXISTS retirement_plans (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_age           integer NOT NULL CHECK (target_age BETWEEN 40 AND 90),
  monthly_contribution numeric NOT NULL DEFAULT 0 CHECK (monthly_contribution >= 0),
  expected_return_pct  numeric NOT NULL DEFAULT 6 CHECK (expected_return_pct BETWEEN 0 AND 20),
  created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS price_alerts (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  ticker            text NOT NULL CHECK (ticker ~ '^[A-Z.]{1,6}$'),
  direction         text NOT NULL CHECK (direction IN ('above', 'below')),
  target_price      numeric NOT NULL CHECK (target_price > 0),
  active            boolean NOT NULL DEFAULT true,
  last_triggered_at timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- One row per user per device (Module 10). The endpoint is what makes a device unique,
-- so re-subscribing the same browser replaces its row instead of adding a duplicate.
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subscription jsonb NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS push_subscriptions_endpoint_idx ON push_subscriptions ((subscription->>'endpoint'));

-- ---------------------------------------------------------------------------
-- Row Level Security (Module 6): every user sees and changes only their own rows.
-- ---------------------------------------------------------------------------
ALTER TABLE profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE positions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE retirement_plans   ENABLE ROW LEVEL SECURITY;
ALTER TABLE price_alerts       ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);
-- There is deliberately NO update policy on profiles. If users could update their own
-- row, they could also run: UPDATE profiles SET role = 'admin' WHERE id = auth.uid();
-- Role changes happen only in the SQL Editor (as the project owner) or in trusted code.

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['positions', 'retirement_plans', 'price_alerts', 'push_subscriptions'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Users can view own %1$s" ON %1$I', t);
    EXECUTE format('CREATE POLICY "Users can view own %1$s" ON %1$I FOR SELECT USING (auth.uid() = user_id)', t);
    EXECUTE format('DROP POLICY IF EXISTS "Users can insert own %1$s" ON %1$I', t);
    EXECUTE format('CREATE POLICY "Users can insert own %1$s" ON %1$I FOR INSERT WITH CHECK (auth.uid() = user_id)', t);
    EXECUTE format('DROP POLICY IF EXISTS "Users can update own %1$s" ON %1$I', t);
    EXECUTE format('CREATE POLICY "Users can update own %1$s" ON %1$I FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)', t);
    EXECUTE format('DROP POLICY IF EXISTS "Users can delete own %1$s" ON %1$I', t);
    EXECUTE format('CREATE POLICY "Users can delete own %1$s" ON %1$I FOR DELETE USING (auth.uid() = user_id)', t);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- Keep profiles in step with Supabase sign-ins (Modules 6 and 7).
-- A new sign-up gets a profile automatically; each sign-in updates last_sign_in.
-- SECURITY DEFINER lets these run with the owner's rights; search_path is pinned so
-- nobody can trick them into using a look-alike table in another schema.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO profiles (id, email, last_sign_in)
  VALUES (NEW.id, COALESCE(NEW.email, ''), NEW.last_sign_in_at)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_user_sign_in()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE profiles SET last_sign_in = NEW.last_sign_in_at WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS on_auth_user_signed_in ON auth.users;
CREATE TRIGGER on_auth_user_signed_in AFTER UPDATE OF last_sign_in_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_sign_in();

-- Done. Next: 02-seed.sql adds made-up users to practice on.
