'use client'

import { useState } from 'react'
import FilterTabs, { Filter } from './FilterTabs'
import { positionBadge, scoreText } from '@/lib/positions'
import { cn } from '@/lib/utils'

export interface Entry {
  id: string
  display_name: string
  score: number
  position: string
  created_at: string
}

const medals = ['🥇', '🥈', '🥉']
const rowTints = ['!bg-yellow-500/10 !border-yellow-500/30', '!bg-gray-400/10 !border-gray-400/25', '!bg-orange-600/10 !border-orange-600/30']

export default function LeaderboardTable({ entries }: { entries: Entry[] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const shown = entries.filter((e) => filter === 'all' || e.position === filter)

  return (
    <div>
      <FilterTabs value={filter} onChange={setFilter} />

      {shown.length === 0 ? (
        <p className="text-gray-400 text-sm bg-white/5 border border-white/10 rounded-2xl text-center py-16 px-5">
          No {filter} scores yet.
        </p>
      ) : (
        <ol className="space-y-2">
          {shown.map((entry, i) => (
            <li
              key={entry.id}
              className={cn('flex items-center gap-3 sm:gap-4 border rounded-xl px-4 sm:px-5 py-4 bg-white/5 border-white/10', rowTints[i])}
            >
              <div className="w-8 text-center flex-shrink-0">
                {medals[i]
                  ? <span className="text-lg" aria-label={`Rank ${i + 1}`}>{medals[i]}</span>
                  : <span className="text-gray-500 text-sm font-mono">#{i + 1}</span>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-semibold text-sm truncate">{entry.display_name}</p>
                <p className="text-gray-500 text-xs">{new Date(entry.created_at).toLocaleDateString('en-US')}</p>
              </div>
              <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full border capitalize flex-shrink-0 ${positionBadge(entry.position)}`}>
                {entry.position}
              </span>
              <span className={`text-xl font-bold w-10 sm:w-14 text-right flex-shrink-0 ${scoreText(entry.score)}`}>{entry.score}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
