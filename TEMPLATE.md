# Module Template (TLC blueprint)

Copy everything below the line into `modules/NN-short-topic.md` and fill it in. Keep the
section order — it's the shape every TLC module shares, and learners come to rely on it.

Guiding principles:
- **Source it from something real.** Every module names the live session / project it came
  from (see the last section). If you can't name a real moment it teaches, it isn't a TLC module yet.
- **Objectives are verbs.** "Explain…", "Identify…", "Configure…", "Diagnose…" — things a
  learner can *do*, not topics they've "covered."
- **Labs over lectures.** The Core Concepts exist to make the Labs doable. The Labs are the module.
- **Teach the gotcha.** The most valuable paragraph in each module is usually the one about the
  thing that *didn't* just work — the wildcard record, the frozen function, the stale cache.

---

# Technology Literacy Curriculum (TLC)

## Module N: <Title> — <One-line framing of the practical skill>

**Status:** Draft v1 — built from a live hands-on session, <month year>
**Track:** <1 — Foundations: How the Web Works | 2 — Backend & Databases | 3 — Modern Web App Features | 4 — Building Real Products | 5 — Architecture, Security & Shipping>
**Format:** <Guided lab | Self-paced lab with real artifacts | Reading + exercise>
**Prerequisite:** <Module(s), or "None">
**Leads into:** <the next module(s) this unlocks>

**Sequencing note:** <1–3 sentences: why this module sits where it does in the order, and what
earlier concept it builds directly on.>

## Why This Module Exists

<2–4 short paragraphs. Start from the real problem/experience, not the abstract definition.
Name the actual project/session it came from. Say what misconception this module corrects.>

## Learning Objectives

By the end of this module, a learner should be able to:

1. <verb …>
2. <verb …>
3. <…>

## Core Concepts

### <Concept 1 — short, concrete heading>

<Explain plainly. Use the real example. Include the "key insight for learners" callouts where
a subtlety trips people up.>

### <Concept 2>

<…>

## Lab(s)

### Lab 1: <name>

**Goal:** <one sentence>

**Prerequisites:** <what the learner needs in hand>

**Steps:**

1. <concrete, do-able step>
2. <…>

**Discussion prompts:**

- <a question that forces reasoning, not recall>
- <…>

<Repeat Lab 2, Lab 3… as needed. End a module with a capstone lab run against the learner's
own project where possible.>

## Assessment / Checklist (Learner Self-Check)

- I can <objective 1, restated as a self-check>
- I can <…>

## Notes for Curriculum Build-Out (Next Steps)

- <ideas for extending this module later>
- Source session used for this draft: <the real project(s) / moment(s) this was written from>

---

### Adding interactive practice checks (site only)

Each module can have clickable checks that tell the learner right or wrong on the spot. They live
outside the Markdown, in `_data/practice/<module-file-name>.yml` (for example
`_data/practice/05-databases-sql-fundamentals.yml`), so the module still reads cleanly on GitHub.
Each check appears at the end of the section named in `after:`.

| `type` | What the learner does | Key fields |
|---|---|---|
| `choice` | Picks one answer | `options`, `answer` (0-based index) |
| `multi` | Selects all that apply | `options`, `answer` (list of indexes) |
| `text` | Types an answer (a command, a value) | `accept` (regexes), `answer`, `near` (hints for common mistakes) |
| `order` | Puts steps in order | `steps` (written in the correct order; the site shuffles them) |
| `sort` | Puts each item in a group | `buckets`, `items` (`t` text, `b` bucket index) |
| `find` | Goes and finds a real value in DevTools, GitHub, or a live site | `steps`, `link`, `accept`, `answer`, `how` |

An option can be `{ t: "text", why: "shown when someone picks it" }`, so wrong answers teach.
Every check can have `hint` and `explain`. Only use `find` with values that never change: values
planted on the [DevTools practice range](labs/devtools.html) (`labs/devtools.html`,
`assets/js/range.js`, `assets/labs/`), or stable public facts.
