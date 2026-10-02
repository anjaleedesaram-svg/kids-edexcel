# Piano Practice

A kid-friendly piano practice app. A child picks a lesson, plays it on a real piano or keyboard,
and the app listens through the microphone, detects the notes, and gives encouraging feedback.
Progress, streaks and badges are tracked, and there is a more detailed Parent View.

Everything runs in the browser: audio is analysed live and never recorded or uploaded, and
progress is saved in the browser's localStorage. No server or account is needed.

## Run it

Requires Node.js 20+.

```bash
npx pnpm install
npx pnpm dev
```

Open http://localhost:3000. The microphone works on `localhost` and on `https://` pages only.
To try it on a phone on the same Wi‑Fi you need https (e.g. `npx pnpm dev --experimental-https`).

Production build: `npx pnpm build && npx pnpm start`.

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
| `/` | Lessons |
| `/lesson/[id]` | Practice (countdown → live feedback → results) |
| `/journey` | My Piano Journey (progress, streak, badges) |
| `/parent` | Parent View (detailed scores, trend chart, recent sessions) |

## Project structure

- `lib/piano/lessons.ts` — lesson catalogue. **Add a lesson by adding an entry here.**
- `lib/piano/pitch-detector.ts` — Web Audio microphone input, YIN pitch detection, note onset tracking
- `lib/piano/practice-engine.ts` — pure scoring logic (note accuracy, rhythm, missed notes)
- `lib/piano/progress.ts` — lesson completion and badges
- `lib/progress/` — skill-agnostic progress store (could be reused for reading, singing…)
- `components/piano/` — UI

## What it measures (and doesn't)

It detects one note at a time and its approximate timing: which note was played, whether it
matches the lesson, the sequence, and basic rhythm. It does not judge dynamics, fingering, hand
position or musical expression.
