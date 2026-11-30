---
name: digital-health-metrics-skill
description: Answer questions about digital health metrics (patient portal adoption, telehealth visit rate, appointment no-show rate, engagement, clinical outcomes, equity, infrastructure, financial value, evaluation frameworks) and build metric definitions or business cases using this repo's 31 topics as the grounded source of definitions, formulas, worked examples, data caveats, and pitfalls. Use when a user asks to explain or compute a digital health metric, choose between metrics, or justify a digital health product. Not for editing the repo, see digital-health-metrics-maintainer-skill.
---

# digital-health-metrics-skill - using the Digital Health Metrics book

A reference book in Markdown, not software: nothing to install. One topic per
metric or concept for teams building, evaluating, and commissioning digital
health products (centre of gravity: patient-facing apps and portals, telehealth,
decision support, referral and scheduling; UK NHS and US examples). It exists
because inconsistently defined metrics wreck business cases and dashboards.
The published site is https://digital-health-metrics.github.io/.

## Where things are

| Path | What it holds |
|---|---|
| `README.md` | Categorized index of all 31 topics with one-line hooks, in eight categories (patient engagement and access; care operations and safety; clinical outcomes and quality; marketing and growth economics; equity; technical infrastructure; financial value; evaluation frameworks). |
| `locales/en-gb-oxendict/topics/<slug>/index.md` | One topic, canonical English. Same shape every time: intro, Why it matters, How it is calculated, Worked example, Data sources and caveats, Pitfalls, Sources. |
| `locales/<locale>/<topics-dir>/<translated-slug>/` | The same topics in 132 locale directories; non-English locales translate directory and slug, so match topics by the identical `.locale-peer-id`. |
| `spec/frameworks-for-measuring-success.md` | Evaluation frameworks overview (WHO Digital Health Assessment Framework, RE-AIM, ISO/TS 82304-2). |

## Workflow

1. **Classify the ask:** explain, compute from the user's numbers, choose a metric, or assemble a case.
2. **Find topics** in `README.md` (start with patient portal adoption rate and appointment no-show rate); read the whole file, not the hook.
3. **Follow cross-links** (`../<slug>/`); a real question usually spans two to four topics.
4. **Compute with the user's numbers.** Use the topic's formula verbatim. If an input is missing, use the topic's stated default and say so.
5. **Surface pitfalls** from the topic unprompted (for example conflating registration, activation, and active use of a portal; reporting video and telephone as one number).
6. **Cite the file** you used, e.g. `locales/en-gb-oxendict/topics/appointment-no-show-rate/index.md`.

## Cautions

- Benchmarks are dated in-line; if a number central to a decision is more than a year old, say so and suggest re-verifying (README "Benchmark freshness").
- The book is UK/US-flavoured; flag jurisdiction-specific thresholds when advising elsewhere.
- Translations are AI-assisted and pending native review; for precision, check the English canonical text.
- Do not present general knowledge as the book's position where no topic exists; say so.

## Troubleshooting

- Slug not found: copy it from `README.md`, not from memory.
- Other-language topic not found: use its translated directory name, or search for the `.locale-peer-id` value.
