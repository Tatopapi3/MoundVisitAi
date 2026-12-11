# MoundVisit AI

**Live: [mound-visit-ai.vercel.app](https://mound-visit-ai.vercel.app)** (try it at [/analyze](https://mound-visit-ai.vercel.app/analyze), no account needed)

AI baseball mechanics coaching. Upload a short clip of a pitch, swing, fielding play or
catch, and get a scored breakdown of your mechanics, the biggest fixes, a comparison to
elite players, and drills to work on. Private coaching can cost $150 an hour, and this
gives any player a first read in under a minute.

---

## Features

- **Video upload or live recording** — Add a clip from your device, or record with your camera in the browser
- **Motion-sensing camera** — Live recording can auto-start when you move and auto-stop when you are still, and the app picks its frames from the part of the clip with the most movement
- **All 4 positions** — Pitching, hitting, fielding and catching each have their own checkpoint list
- **Mechanics score** — A 0 to 100 rating of your form
- **Frame-referenced findings** — Each finding points to one of the sampled frames and says why it matters and how to fix it
- **Elite player comparison** — For hitting and pitching you choose right or left and are compared with a benchmark on your side: Aaron Judge (right-handed hitters), Barry Bonds (left-handed hitters), Jacob deGrom (right-handed pitchers) or Randy Johnson (left-handed pitchers), with strengths and gaps. Fielding and catching compare with two random elite players
- **Drill prescriptions** — Specific drills with duration and reps for the issues found
- **No account needed** — Dashboard and Drills keep your history in the browser
- **Magic link sign-in** — Optional; no password. Signed-in results are also saved to your account

---

## How it works

1. **Motion-based frame sampling (in your browser).** The app does not upload your video.
   It scans the clip at low resolution (about 12 looks per second), measures the share of
   pixels that changed between looks, and finds the busiest burst of movement, which is the
   swing or the pitch. It takes 4 evenly spaced frames across that burst, always including
   the busiest moment (contact or release), shrinks them to 640px and encodes them as JPEG
   (`extractFrames` in `src/app/(app)/analyze/page.tsx`, helpers in `src/lib/motion.ts`).
   If the clip has no clear movement it falls back to fixed points at 8%, 20%, 78% and 92%.
2. **Prompt building.** `buildAnalysisPrompt` in `src/lib/anthropic.ts` adds the checkpoint
   list for the chosen position. For hitting and pitching it names the one benchmark player
   for the side you picked (`src/lib/players.ts`); for fielding and catching it picks two
   comparison players at random from the roster.
3. **Vision model call.** The frames and prompt go to `POST /api/analyze`, which calls
   Anthropic's Claude vision model (Haiku 4.5, `max_tokens: 800`) so the response fits
   inside Vercel's function time limit.
4. **Structured output.** The model is told to return one JSON object (overall score,
   summary, comparisons, 2 checkpoints, 2 drills). The route strips any code fences,
   parses it, and returns it to the page, which renders the report.
5. **No frames, no analysis.** If frames cannot be read from the video, the page shows an
   error and the API returns a 400 instead of asking the model to describe footage it never saw.

### Live camera

In **Record Live** the camera asks for the back camera at 720p and up to 60 fps, and a motion
meter shows how much of the frame is moving. With **Auto-capture** on (the default), recording
starts when two readings in a row show about 1% or more of the frame moving, and stops after
2 seconds of stillness (at least 1.5 seconds recorded, 20 seconds at most). Put the phone on a
tripod or lean it on something steady: a shaking camera counts as motion. The first fraction of
a second of the movement can be missed because recording starts after the movement is detected,
so start a beat before you swing or throw. Untick Auto-capture to start and stop by hand.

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

Hitting and pitching are compared with one fixed benchmark per side (see Features). The
fielding and catching rosters are elite MLB players (for example Ken Griffey Jr. and Ivan
Rodriguez), two picked at random per analysis.

---

## Current status and known limitations

- **Videos are never uploaded.** The client sends still frames only. History lives in the browser, and signed-in users also get each result saved to Supabase.
- **Sign-in email needs setup.** Supabase's built-in email only delivers to your own Supabase team members. Connect a custom SMTP provider before inviting real users, and add `<site>/api/auth/callback` to the allowed redirect URLs.
- **Four frames per clip.** Frames are now taken from the busiest stretch of movement, which catches far more of a swing or a pitch than fixed points did, but four stills can still miss fast moments. Motion is detected from pixel change, so a person walking into frame, a shaking camera or a second person moving can pull the window away from the swing; trim the clip or hold the camera steady if the frames look wrong.
- **Short, fixed-size reports.** To fit Vercel's 10 second function limit (see the
  "Switch to Haiku + 2 frames + 800 tokens" commit), the model call is small, so every
  report has exactly 2 findings, 2 drills and one comparison (two for fielding and catching).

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
    (auth)/         # Magic link sign-in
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
