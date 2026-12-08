# Technology Literacy Curriculum (TLC) — Master Syllabus

**Audience:** Capable adults with little or no software background — including transitioning
veterans moving toward technology roles — who learn best by doing real work on real systems.

**Method:** Every module is sourced from a *live hands-on session* on a *real, deployed
project*, not a toy example. A learner reads what a system actually did, audits a real app,
breaks and fixes a real thing, and ships a real change. The lessons that stick are the ones
that came from a genuine "wait, why didn't that just work?" moment — so those moments are the
curriculum.

**Format:** Self-paced Markdown modules. No special tooling required — a browser, a free
GitHub account, and (for later modules) a free Firebase project are enough. Each module is
self-contained but sequenced; later modules assume the vocabulary of earlier ones.

---

## How the curriculum is organized

The modules are grouped into five **tracks**, meant to be taken in **numeric order** the first
time through — each track builds on the vocabulary of the one before it.

| Track | What it builds |
|---|---|
| **1 — Foundations: How the Web Works** | How a request finds a server, how a domain resolves, reading browser traffic, version control, and how pages are built |
| **2 — Backend & Databases** | Where data lives, how to query it, how sign-in works, and running code without managing servers |
| **3 — Modern Web App Features** | Installable apps, push notifications, scheduled automation, and handling sensitive data |
| **4 — Building Real Products** | Admin vs. user access, analytics that answer real questions, and turning domain rules into code |
| **5 — Architecture, Security & Shipping** | How the pieces fit, real vulnerabilities, data migration, email deliverability, and shipping with an AI agent |

---

## The modules

Status key: ✅ published · ✍️ drafted · 🔜 planned

| # | Module | Track | Status | What you'll learn |
|---|---|---|---|---|
| 00 | [Before You Start — Set Up GitHub & Ship Your First Change](modules/00-before-you-start-github.md) | Start here | ✍️ | Create a GitHub account, make a change on a branch, open a pull request, and see it go live |
| 01 | [DNS & Domain Configuration](modules/01-dns-domain-configuration.md) | 1 | ✅ | How a domain name finds a server, DNS records, and pointing a domain at a website |
| 02 | [Network & Application Security Literacy](modules/02-network-appsec-literacy.md) | 1 | ✅ | Reading what a website sends and receives in your browser's DevTools, and spotting security red flags |
| 03 | [Git & GitHub — Version Control](modules/03-git-github-version-control.md) | 1 | ✍️ | Branches, commits, pull requests, and how a merge can publish a website automatically |
| 04 | [Frontend Fundamentals — HTML, CSS & JavaScript](modules/04-frontend-fundamentals.md) | 1 | ✍️ | How browsers turn HTML, CSS, and JavaScript into a page: structure, styling, dark mode, and layouts that fit any screen |
| 05 | [Databases 101 — From Spreadsheets to SQL](modules/05-databases-sql-fundamentals.md) | 2 | ✍️ | Why databases exist, how tables relate to each other, and how to ask questions in SQL |
| 06 | [Supabase Deep Dive](modules/06-supabase-deep-dive.md) | 2 | ✍️ | A hosted database with built-in sign-in: tables, Row Level Security, and migrations |
| 07 | [Authentication — How Sign-In Actually Works](modules/07-authentication-how-signin-works.md) | 2 | ✍️ | What really happens when you sign in: OAuth, tokens (JWTs), sessions, and what the browser should never be trusted with |
| 08 | [Serverless Edge Functions — Code Without Servers](modules/08-serverless-edge-functions.md) | 2 | ✍️ | When an app needs code on a server, how to keep secrets out of the browser, and CORS |
| 09 | [Progressive Web Apps — Websites as Apps](modules/09-progressive-web-apps.md) | 3 | ✍️ | Making a website installable like an app: manifests, service workers, and iPhone vs. Android differences |
| 10 | [Push Notifications — Reaching Users Off-Site](modules/10-push-notifications.md) | 3 | ✍️ | How apps send alerts to your phone or computer when the site isn't open |
| 11 | [Scheduled Jobs — Automation Inside the Database](modules/11-scheduled-jobs-automation.md) | 3 | ✍️ | Running tasks on a schedule, like checking prices every 15 minutes during market hours |
| 12 | [Data Privacy — What Never Leaves the Server](modules/12-data-privacy-sensitive-data.md) | 3 | ✍️ | Handling sensitive data like Social Security numbers: collect less, store less, and never send it to the browser |
| 13 | [Role-Based Access Control — Admin vs. User](modules/13-role-based-access-control.md) | 4 | ✍️ | Admin vs. regular-user access, and why hiding a button is not the same as securing it |
| 14 | [Analytics & Dashboards — Understanding Your Users](modules/14-analytics-understanding-your-users.md) | 4 | ✍️ | Measuring whether people actually use an app: sign-ups, return visits, feature use, and the SQL behind them |
| 15 | [Financial App Domain Concepts](modules/15-financial-app-domain-concepts.md) | 4 | ✍️ | Turning real-world finance rules into code: capital gains, the wash-sale rule, and disclaimers |
| 16 | [Backend Architecture & the Deploy Model](modules/16-backend-architecture-and-deploy-model.md) | 5 | ✍️ | How the parts of a web app fit together, the two ways data flows, and what gets deployed where |
| 17 | [Web Application Vulnerabilities: XSS & Input Validation](modules/17-web-vulnerabilities-xss.md) | 5 | ✍️ | How a real cross-site scripting (XSS) bug works, how to test for it safely, and how to fix it |
| 18 | [Data Pipelines & Migration](modules/18-data-pipelines-migration.md) | 5 | ✍️ | Moving data from one system to another without losing or duplicating records |
| 19 | [Email & Notification Deliverability](modules/19-email-notification-deliverability.md) | 5 | ✍️ | Getting email delivered: transactional vs. marketing mail, unsubscribe rules, and sender authentication |
| 20 | [Capstone — Shipping Software with an AI Agent](modules/20-capstone-shipping-with-ai.md) | 5 | ✍️ | Planning, reviewing, and shipping real software with an AI coding assistant |

> A standalone [Firestore vs. Supabase comparison](modules/firestore-vs-supabase-comparison.md) accompanies Track 2.

---

## How to use a module

1. Read **Why This Module Exists** and the **Learning Objectives** first — know what you're aiming at.
2. Work the **Core Concepts**, then *do the Labs*. The labs are the point; reading alone won't transfer the skill.
3. Use the **Discussion Prompts** to check understanding — out loud, with a study partner, or in writing.
4. Finish with the **Self-Check** — if you can't honestly tick a box, go back to that concept.

You don't need an app of your own. The **[Maple Hollow practice app](labs/commons.html)** is a
made-up neighborhood site with sign-ups, a marketplace, an admin page, a neighbor map built from
county parcel records, email, and a deliberately breakable security bug. The labs in Modules 2 and
16–19 use it, and everything you do there stays in your browser. Add the
[DevTools practice range](labs/devtools.html), the SQL playground in Modules 5 and 14, and each
module's practice checks, and every lab has something real to work on. For Modules 5–14, which
need a real database, the **[Retire Time starter kit](starter/retire-time/)** sets up your own free
Supabase project with the same tables, made-up users, sign-in pages and functions the modules describe. The real apps the modules
describe are private, so you'll never need access to them. If you do have a project of your own,
most labs work on it too.

---

## For curriculum builders

- The module blueprint every file follows is in **[TEMPLATE.md](TEMPLATE.md)** — copy it to start a new module so the format stays consistent.
- The mapping from each module to the exact real-world artifact and the learner question that
  anchors it is in **[sources/windsor-swan.md](sources/windsor-swan.md)**. Keeping that map current is
  what makes the curriculum honest: every lesson should trace back to a real moment.
- Modules are numbered for learning sequence, not authoring order. When inserting a module,
  update this table and the source map together.
