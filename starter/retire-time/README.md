---
title: Retire Time starter kit
description: Everything you need to build your own copy of the retire-time app for Modules 3–15, with made-up data and no real users.
permalink: /starter/retire-time/
---

# Retire Time starter kit

Modules 4–15 are built from **retire-time**, a real retirement-planning app. That app and its
code are private, and its users are real people, so you won't work on it directly. Instead, this
kit gives you **your own copy** of the same database and a small version of the app, with made-up
users and no real data. You run it in your own free Supabase project and your own GitHub Pages site
from Module 0, so every lab has something real to work on.

**[Download the whole kit (.zip)](retire-time-starter.zip)**, or open the files one at a time below.

## What's inside

| File | What it is | Used in |
|---|---|---|
| [`sql/01-schema.sql`](sql/01-schema.sql) | The tables, Row Level Security, and sign-up triggers | Modules 5, 6 |
| [`sql/02-seed.sql`](sql/02-seed.sql) | Six made-up users with positions, plans and alerts | Modules 5, 14 |
| [`sql/03-allow-admin-role.sql`](sql/03-allow-admin-role.sql) | A real migration: adding the admin role | Modules 6, 13 |
| [`sql/04-admin-functions.sql`](sql/04-admin-functions.sql) | Admin-only functions and the analytics summary | Modules 7, 13, 14 |
| [`sql/05-schedule-price-checks.sql`](sql/05-schedule-price-checks.sql) | The pg_cron job for market hours | Module 11 |
| [`app/`](app/index.html) | The web app: `index.html`, `admin.html`, `shared.css`, `app.js`, `config.js`, `sw.js`, two manifests, icons | Modules 4, 7, 9, 10, 13, 14 |
| [`supabase/functions/hello/`](supabase/functions/hello/index.ts) | The smallest useful Edge Function | Module 8 |
| [`supabase/functions/price-alerts/`](supabase/functions/price-alerts/index.ts) | The price-alerts function: two kinds of callers, push, simulated prices | Modules 8, 10, 11 |
| [`supabase/config.toml`](supabase/config.toml) | Settings for deploying those functions | Module 8 |

## Set it up, one module at a time

You don't have to do it all at once. Each step says which module needs it.

### Step 1 · A database with data (Module 5 or 6)

1. Create a free project at [supabase.com](https://supabase.com). Any name and region is fine. Save the database password somewhere safe.
2. Open **SQL Editor**, paste in all of `sql/01-schema.sql`, and click **Run**.
3. Do the same with `sql/02-seed.sql`.
4. Try it: `SELECT * FROM positions ORDER BY ticker;` You should see 9 rows.

### Step 2 · The app, signed in as you (Modules 4, 6 and 7)

1. Copy the `app/` folder into the repository of your Module 0 site (for example, as a folder named `retire-time`). Commit and push.
2. In `config.js`, fill in your project URL and anon key from **Project Settings → API**. These are public on purpose; Module 6 explains why that's safe.
3. In Supabase, open **Authentication → URL Configuration**. Set **Site URL** to your app's address (like `https://yourname.github.io/my-first-site/retire-time/`), and add the same address under **Redirect URLs**.
4. Open your app, enter your email, and click the link you're sent. You're signed in, and step 1's trigger has given you a profile.
5. Add a position. Then look in the SQL Editor: your row is there, next to the made-up users' rows. In the app you only see your own. That's Row Level Security.

*Optional for Module 7, Lab 1:* turn on **Google** under **Authentication → Providers** to use "Sign in with Google". It needs a free Google Cloud project; Supabase's guide walks you through it.

### Step 3 · Make yourself the admin (Module 13)

1. In the SQL Editor, try `UPDATE profiles SET role = 'admin' WHERE email = 'you@example.com';` with your own email. It fails. Read the error.
2. Run `sql/03-allow-admin-role.sql` (the migration), then the same `UPDATE` again. Now it works.
3. Run `sql/04-admin-functions.sql`.
4. Open `admin.html` in your app. Then sign in as a different, non-admin email and see what happens. Try `sb.rpc('admin_get_users')` in the DevTools Console both ways (Module 7, Lab 2).

### Step 4 · Edge Functions (Module 8)

1. Install the [Supabase CLI](https://supabase.com/docs/guides/cli), run `supabase login`, then `supabase link --project-ref YOUR-PROJECT-REF` in the folder that holds `supabase/`.
2. Deploy: `supabase functions deploy hello --no-verify-jwt`, then `supabase functions deploy price-alerts --no-verify-jwt`.
3. Call it: `curl https://YOUR-PROJECT-REF.supabase.co/functions/v1/hello`.

`--no-verify-jwt` lets these functions accept calls from people who aren't signed in, and from the scheduler. They check callers in their own code instead (Module 8 explains why). You can also paste a function into the dashboard (**Edge Functions → Deploy a new function**) and turn off **Enforce JWT verification**.

### Step 5 · Push notifications (Module 10)

1. Make a VAPID key pair: `npx web-push generate-vapid-keys`.
2. Under **Edge Functions → Secrets**, add `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` (`mailto:` plus your email).
3. Put the **public** key in `config.js`. Never the private one.
4. In the app, click **Turn on notifications on this device**, then add a price alert.

### Step 6 · The scheduler (Module 11)

1. Add a `CRON_SECRET` under **Edge Functions → Secrets** (any long random string).
2. Edit `sql/05-schedule-price-checks.sql`: put in your project ref and the same secret, then run it.
3. Watch it work with the queries at the bottom of that file.

## Good to know

- **The made-up users can't sign in.** They have no Supabase account; they exist so queries and the admin dashboard have data. Re-running `02-seed.sql` resets them.
- **Prices are simulated.** The price-alerts function makes up prices that drift through the day, so it works without a market-data account. The comments in it show where to plug in a real one.
- **It's free.** Supabase's free plan covers all of this. Free projects pause after a week of no use; click **Restore** in the dashboard to wake one up.
- **Start over any time:** in Supabase, **Project Settings → General → Delete project**, then make a new one.

<p class="muted">For maintainers: after changing any file in the kit, rebuild the download with <code>python3 starter/retire-time/build-zip.py</code>.</p>
