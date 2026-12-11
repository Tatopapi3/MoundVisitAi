import { createClient } from '@/lib/supabase/server'
import { Trophy } from 'lucide-react'
import Link from 'next/link'
import LeaderboardTable, { Entry } from '@/components/LeaderboardTable'

export default async function LeaderboardPage() {
  let entries: Entry[] = []
  let unavailable = false

  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('leaderboard')
      .select('id, display_name, score, position, created_at')
      .order('score', { ascending: false })
      .limit(50)
      .abortSignal(AbortSignal.timeout(3000))
    if (error) unavailable = true
    entries = data || []
  } catch {
    unavailable = true
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Trophy className="w-6 h-6 text-yellow-400" />
            <h1 className="text-2xl font-bold text-white">Leaderboard</h1>
          </div>
          <p className="text-gray-400 text-sm">Top mechanics scores across all positions</p>
        </div>
        <Link
          href="/analyze"
          className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg font-medium text-sm transition-colors"
        >
          Submit Your Score
        </Link>
      </div>

      {unavailable ? (
        <div className="text-center px-5 py-20 bg-white/5 border border-white/10 rounded-2xl">
          <Trophy className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <h3 className="text-white font-semibold text-lg mb-2">Leaderboard is unavailable right now</h3>
          <p className="text-gray-400 text-sm mb-6">We couldn&apos;t reach the score database. Your analyses still work.</p>
          <a
            href="/leaderboard"
            className="inline-flex bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-medium text-sm transition-colors"
          >
            Try Again
          </a>
        </div>
      ) : entries.length === 0 ? (
        <div className="text-center px-5 py-20 bg-white/5 border border-white/10 rounded-2xl">
          <Trophy className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <h3 className="text-white font-semibold text-lg mb-2">No scores yet</h3>
          <p className="text-gray-400 text-sm mb-6">Be the first to submit your mechanics score.</p>
          <Link
            href="/analyze"
            className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-medium text-sm transition-colors"
          >
            Analyze Your Mechanics
          </Link>
        </div>
      ) : (
        <LeaderboardTable entries={entries} />
      )}
    </div>
  )
}
