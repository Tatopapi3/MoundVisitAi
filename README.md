# MoundVisit AI

**Live: [mound-visit-ai.vercel.app](https://mound-visit-ai.vercel.app)** (try it at [/analyze](https://mound-visit-ai.vercel.app/analyze), no account needed)

AI baseball mechanics coaching. Upload a short clip of a pitch, swing, fielding play or
catch, and get a scored breakdown of your mechanics, the biggest fixes, a comparison to
elite players, and drills to work on. Private coaching can cost $150 an hour, and this
gives any player a first read in under a minute.

---

## Features

- **Video upload or live recording** — Add a clip from your device, or record with your camera in the browser
- **All 4 positions** — Pitching, hitting, fielding and catching each have their own checkpoint list
- **Mechanics score** — A 0 to 100 rating of your form
- **Frame-referenced findings** — Each finding points to one of the sampled frames and says why it matters and how to fix it
- **Elite player comparison** — How similar your mechanics look to a few elite MLB players, with strengths and gaps
- **Drill prescriptions** — Specific drills with duration and reps for the issues found
- **Guest mode** — Works without an account; results are kept for the browser session

---

## How it works

1. **Frame sampling (in your browser).** The app does not upload your video. It takes 4
   still frames at roughly 8%, 20%, 78% and 92% of the clip, shrinks them to 640px and
   encodes them as JPEG (`extractFrames` in `src/app/(app)/analyze/page.tsx`).
2. **Prompt building.** `buildAnalysisPrompt` in `src/lib/anthropic.ts` adds the checkpoint
   list for the chosen position and picks two comparison players at random from that
   position's roster.
3. **Vision model call.** The frames and prompt go to `POST /api/analyze`, which calls
   Anthropic's Claude vision model (Haiku 4.5, `max_tokens: 800`) so the response fits
   inside Vercel's function time limit.
4. **Structured output.** The model is told to return one JSON object (overall score,
   summary, comparisons, 2 checkpoints, 2 drills). The route strips any code fences,
   parses it, and returns it to the page, which renders the report.
5. **No frames, no analysis.** If frames cannot be read from the video, the page shows an
   error and the API returns a 400 instead of asking the model to describe footage it never saw.

Because the model sees four stills rather than continuous video, treat the output as a
quick AI second opinion, not a biomechanics measurement or a replacement for a coach.

---

## Position checkpoints

Defined in `src/lib/anthropic.ts` (`POSITION_CHECKPOINTS`) and used in the prompt.

| Position | Checkpoints evaluated |
|---|---|
| Pitching | Leg lift, stride, hip-to-shoulder separation, arm path, shoulder rotation, release point, follow-through |
| Hitting | Stance and load, stride, hip rotation, swing path, contact point, hand path, follow-through |
| Fielding | Ready position, first step, approach angle, fielding position, transfer, throwing mechanics |
| Catching | Stance, receiving, framing, blocking, pop-time footwork, throwing mechanics |

The comparison rosters are elite MLB players, both retired and active (for example Nolan
Ryan and Randy Johnson alongside Shohei Ohtani and Paul Skenes for pitching).

---

## Current status and known limitations

- **Results are session-only.** The client sends frames, not the video file, so the server
  always takes its "demo" path and does not save to Supabase. Sign-up and sign-in pages
  exist, but saved sessions and progress-over-time are not wired up yet. The dashboard shows
  your current guest session.
- **Four frames per clip.** Fast motion between sampled frames can be missed.
- **Short, fixed-size reports.** To fit Vercel's 10 second function limit (see the
  "Switch to Haiku + 2 frames + 800 tokens" commit), the model call is small, so every
  report has exactly 2 findings, 2 drills and 2 comparison players.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| AI | Anthropic Claude |
| Database & Auth | Supabase |
| Icons | Lucide React |
| Deployment | Vercel |

---

## Getting Started

```bash
git clone https://github.com/Tatopapi3/moundvisitai.git
cd moundvisitai
npm install
```

Create a `.env.local` file:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
ANTHROPIC_API_KEY=your_anthropic_key
```

Run the database schema:

```bash
# Apply supabase-schema.sql to your Supabase project
```

Start the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```
src/
  app/
    (app)/          # Authenticated app routes (dashboard, analysis)
    (auth)/         # Login & signup pages
    api/            # API routes (video analysis, session management)
    page.tsx        # Landing page
    layout.tsx      # Root layout
  components/
    AnalysisReport.tsx     # Full breakdown display
    VideoUploader.tsx      # Video upload UI
    MechanicsScore.tsx     # Score visualization
    DrillCard.tsx          # Drill prescription cards
    PositionSelector.tsx   # Position picker
    Navbar.tsx             # Navigation
  lib/              # Supabase client, utilities
  types/            # TypeScript types
supabase-schema.sql # Database schema
```

---

## Deploying

```bash
vercel --prod
```

Set the environment variables in your Vercel dashboard under Project → Settings → Environment Variables.

---

Built by [Juan Fernandez](https://github.com/Tatopapi3)
