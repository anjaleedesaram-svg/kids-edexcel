# SkillSteps

A student learning and progress platform. Students pick a subject, work through lessons and
practice, and see their progress grow; parents get a more detailed view.

**Piano** is the first subject: a child plays a lesson on a real piano or keyboard, the app
listens through the microphone, detects the notes and gives encouraging feedback. Mathematics,
Science and ICT are listed as "coming soon".

Everything currently runs in the browser: audio is analysed live and never recorded or uploaded,
and progress is saved in the browser's localStorage. There is no server, database or login yet.

## Run it

Requires Node.js 20+.

```bash
npx pnpm install
npx pnpm dev
```

Open http://localhost:3000. The microphone works on `localhost` and on `https://` pages only.
To try it on a phone on the same Wi‑Fi you need https (e.g. `npx pnpm dev --experimental-https`).

| Script | What it does |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm lint` | ESLint (Next.js + TypeScript rules) |
| `pnpm typecheck` | TypeScript, no emit |
| `pnpm test` | Vitest unit tests (`pnpm test:watch` to watch) |
| `pnpm build` | Production build — fails on type errors |
| `pnpm check` | All of the above, as CI runs it |

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests and build on every push to `main` and
on pull requests.

## Deploy to Vercel

No extra configuration is needed — Vercel detects Next.js and pnpm automatically.

1. Push this folder to its own GitHub repository.
2. In Vercel: **Add New → Project**, import the repository, keep the defaults, click **Deploy**.

Or from this folder: `npx vercel` (preview) / `npx vercel --prod`.

Vercel serves the site over https, which the microphone requires. Page-view analytics
(`@vercel/analytics`) start once you enable **Analytics** for the project in the Vercel dashboard;
no audio or practice data is ever sent.

## Pages

| Route | Screen |
| --- | --- |
| `/` | Home — all subjects with progress |
| `/parent` | Parent View — overview across subjects |
| `/piano` | Piano lessons |
| `/piano/lesson/[id]` | Piano practice (countdown → live feedback → results) |
| `/piano/journey` | My Piano Journey (progress, streak, badges) |
| `/piano/parent` | Piano detail for parents (scores, trend chart, recent sessions) |

Old URLs redirect: `/lesson/:id` → `/piano/lesson/:id` (permanent), `/journey` → `/piano/journey`
(temporary, as `/journey` may become a platform-wide page).

## Project structure

```
lib/
  domain/       generic model shared by every subject
    types.ts      Subject, Course, Topic, Activity, Assessment, Attempt, AttemptItem, Progress…
    progress.ts   activity/topic/subject progress, streaks, weak topics
  catalog/      subjects and courses (assembled from typed files; a database later)
  progress/     local store of attempts + badges (localStorage, with v1 → v2 migration)
  piano/        piano subject: lessons, course mapping, pitch detection, practice engine,
                attempt builder, badges, routes
  students.ts   the local student profile (until accounts exist)
  site.ts       app name and tagline
components/
  common/       app shell, header, kid-friendly UI pieces (rings, stars, cards…)
  learning/     platform home and parent hub
  piano/        piano UI
tests/          Vitest tests (domain, store, piano engine, pitch detection, redirects)
```

**Add a piano lesson:** add an entry to `PIANO_LESSONS` in `lib/piano/lessons.ts` (and a topic to
`PIANO_TOPICS` if needed).

**Add a subject:** add it to `lib/catalog/subjects.ts`, add its course(s) to `COURSES` in
`lib/catalog/index.ts`, give it a route in `lib/catalog/routes.ts`, and set its status to
`'available'`. Its attempts use the same `Attempt` model, so home, parent view and progress work
automatically.

## What piano measures (and doesn't)

It detects one note at a time and its approximate timing: which note was played, whether it
matches the lesson, the sequence, and basic rhythm. It does not judge dynamics, fingering, hand
position or musical expression.
