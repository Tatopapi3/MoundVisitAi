/* Plain-language explanation of what happens between "Analyze" and the report.
   Kept in sync with src/app/(app)/analyze/page.tsx (frame sampling) and
   src/app/api/analyze/route.ts + src/lib/anthropic.ts (model call and prompt). */

const STEPS = [
  {
    title: 'Your browser samples key frames',
    body: 'From your clip it grabs 4 still frames, at roughly 8%, 20%, 78% and 92% of the way through, and shrinks them to 640px. The video file itself is not uploaded.',
  },
  {
    title: 'A position-specific prompt is added',
    body: 'Each position has its own checkpoint list (for example leg lift, arm path and release point for pitching) and a short list of elite players to compare against.',
  },
  {
    title: 'Claude looks at the frames',
    body: "The frames and prompt go to Anthropic's Claude vision model (Haiku 4.5). It scores the mechanics, flags the 2 biggest issues with a fix for each, rates similarity to the comparison players, and suggests 2 drills.",
  },
  {
    title: 'You get a structured report',
    body: 'The model answers in a fixed JSON format, which the app turns into the score, findings, comparisons and drill cards you see.',
  },
] as const

export default function HowItWorks() {
  return (
    <details className="bg-white/5 border border-white/10 rounded-2xl p-6 group">
      <summary className="cursor-pointer list-none font-semibold text-white flex items-center justify-between">
        How does this work?
        <span className="text-gray-500 text-sm font-normal group-open:hidden">Show</span>
        <span className="text-gray-500 text-sm font-normal hidden group-open:inline">Hide</span>
      </summary>

      <ol className="mt-4 space-y-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-600/20 border border-red-600/30 text-red-400 text-xs font-semibold">
              {i + 1}
            </span>
            <div>
              <p className="text-white text-sm font-medium">{s.title}</p>
              <p className="text-gray-400 text-sm mt-0.5 leading-relaxed">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-5 text-xs text-gray-500 leading-relaxed">
        This is an AI estimate from a handful of still frames. It is a useful second opinion, not a
        biomechanics measurement and not a replacement for an in-person coach.
      </p>
    </details>
  )
}
