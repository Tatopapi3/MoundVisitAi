// Shown the moment a menu item is clicked, while the server prepares the page.
export default function Loading() {
  return (
    <div className="animate-pulse" role="status" aria-label="Loading">
      <div className="h-7 w-44 rounded-lg bg-white/10 mb-3" />
      <div className="h-4 w-64 rounded bg-white/10 mb-8" />
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 rounded-xl bg-white/5 border border-white/10" />
        ))}
      </div>
    </div>
  )
}
