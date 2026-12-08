-- retire-time starter kit · step 4 of 5: admin functions (Modules 13 and 14)
-- Run after 03-allow-admin-role.sql.
--
-- These are SECURITY DEFINER functions: they run with the owner's rights, so they can
-- read every user's rows despite Row Level Security. That makes the first lines of each
-- one the entire security model: check that the caller is an admin, or stop.

-- A per-user summary for analytics. security_invoker means RLS still applies when someone
-- queries the view directly: an ordinary user sees only their own row. The admin functions
-- below read it with the owner's rights, so they see everyone.
DROP VIEW IF EXISTS admin_user_summary;
CREATE VIEW admin_user_summary WITH (security_invoker = true) AS
SELECT
  p.id, p.email, p.role, p.created_at, p.last_sign_in,
  (SELECT COUNT(*) FROM positions x WHERE x.user_id = p.id AND x.shares > 0)       AS open_positions,
  (SELECT COUNT(*) FROM retirement_plans x WHERE x.user_id = p.id)                 AS plans_count,
  (SELECT COUNT(*) FROM price_alerts x WHERE x.user_id = p.id AND x.active)        AS active_alerts,
  EXISTS (SELECT 1 FROM push_subscriptions x WHERE x.user_id = p.id)               AS push_enabled
FROM profiles p;

-- Module 13, Lab 2: the smallest possible admin function.
CREATE OR REPLACE FUNCTION admin_get_user_count()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT role FROM profiles WHERE id = auth.uid()) IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;
  RETURN (SELECT COUNT(*) FROM profiles);
END;
$$;

-- Module 13: what an admin console may show per user. Note what's missing on purpose:
-- no holdings, no dollar amounts, no plan details. Counts only.
CREATE OR REPLACE FUNCTION admin_get_users()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT role FROM profiles WHERE id = auth.uid()) IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;
  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'email', email, 'role', role, 'joined', created_at, 'last_sign_in', last_sign_in,
      'positions', open_positions, 'plans', plans_count, 'alerts', active_alerts, 'push', push_enabled
    ) ORDER BY created_at DESC)
    FROM admin_user_summary
  ), '[]'::jsonb);
END;
$$;

-- Module 14: everything the dashboard needs in one call.
CREATE OR REPLACE FUNCTION admin_get_analytics()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT role FROM profiles WHERE id = auth.uid()) IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;
  RETURN jsonb_build_object(
    'total_users', (SELECT COUNT(*) FROM profiles),
    'signups_7d',  (SELECT COUNT(*) FROM profiles WHERE created_at > now() - interval '7 days'),
    'active_7d',   (SELECT COUNT(*) FROM profiles WHERE last_sign_in > now() - interval '7 days'),
    'dormant',     (SELECT COUNT(*) FROM profiles WHERE last_sign_in < now() - interval '90 days'),
    'ghosts',      (SELECT COUNT(*) FROM admin_user_summary WHERE open_positions = 0 AND plans_count = 0),
    'feature_adoption', (
      SELECT jsonb_build_object(
        'positions', COUNT(*) FILTER (WHERE open_positions > 0),
        'plans',     COUNT(*) FILTER (WHERE plans_count > 0),
        'alerts',    COUNT(*) FILTER (WHERE active_alerts > 0),
        'push',      COUNT(*) FILTER (WHERE push_enabled))
      FROM admin_user_summary),
    'top_tickers', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('ticker', ticker, 'holders', holders) ORDER BY holders DESC, ticker)
      FROM (SELECT ticker, COUNT(DISTINCT user_id) AS holders FROM positions WHERE shares > 0
            GROUP BY ticker ORDER BY holders DESC, ticker LIMIT 5) t
    ), '[]'::jsonb)
  );
END;
$$;

-- Only signed-in users may even call these (and only admins get past the first lines).
-- New functions can be run by everyone (PUBLIC) by default, so take that away first.
REVOKE EXECUTE ON FUNCTION admin_get_user_count(), admin_get_users(), admin_get_analytics() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION admin_get_user_count(), admin_get_users(), admin_get_analytics() TO authenticated;

-- Try it in the SQL Editor. It fails there too, because the editor isn't signed in as you:
--   SELECT admin_get_user_count();   -- ERROR: Access denied: admin role required
-- Call it from your app's admin page instead (Modules 7 and 13).
