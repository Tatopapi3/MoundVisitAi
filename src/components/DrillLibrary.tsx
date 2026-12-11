'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import DrillCard from './DrillCard'
import FilterTabs, { Filter } from './FilterTabs'
import { useHistory, useDoneDrills, toggleDrillDone } from '@/lib/history'
import { POSITIONS } from '@/lib/positions'
import { cn } from '@/lib/utils'
import { DrillPrescription, Position } from '@/types'

type Drill = DrillPrescription & { position: Position }

const drillKey = (d: Drill) => `${d.position}:${d.name.trim().toLowerCase()}`

export default function DrillLibrary({ accountDrills }: { accountDrills: Drill[] }) {
  const history = useHistory()
  const done = useDoneDrills()
  const [filter, setFilter] = useState<Filter>('all')

  if (history === null || done === null) return <div className="h-40 rounded-2xl bg-white/5 animate-pulse" />

  // Newest first, one card per drill even if several analyses prescribed it.
  const unique = new Map<string, Drill>()
  for (const d of [...history.flatMap((a) => a.drills.map((x) => ({ ...x, position: a.position }))), ...accountDrills]) {
    if (d.name && !unique.has(drillKey(d))) unique.set(drillKey(d), d)
  }
  const drills = [...unique.values()]

  if (drills.length === 0) {
    return (
      <div className="text-center px-5 py-20 bg-white/5 border border-white/10 rounded-2xl">
        <p className="text-gray-400 mb-6">Complete an analysis to get drill prescriptions</p>
        <Link
          href="/analyze"
          className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-medium text-sm transition-colors"
        >
          Analyze Your Mechanics <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    )
  }

  const shown = drills.filter((d) => filter === 'all' || d.position === filter)
  const completed = shown.filter((d) => done.includes(drillKey(d))).length

  return (
    <div>
      <FilterTabs value={filter} onChange={setFilter} />

      {shown.length === 0 ? (
        <p className="text-gray-400 text-sm bg-white/5 border border-white/10 rounded-2xl text-center py-16 px-5">
          No {filter} drills yet. Run a {filter} analysis to get some.
        </p>
      ) : (
        <>
          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div className="h-1.5 bg-green-500 transition-all" style={{ width: `${(completed / shown.length) * 100}%` }} />
            </div>
            <span className="text-gray-400 text-xs whitespace-nowrap">{completed} of {shown.length} done</span>
          </div>

          <div className="space-y-10">
            {POSITIONS.map((pos) => {
              const group = shown.filter((d) => d.position === pos)
              if (group.length === 0) return null
              return (
                <section key={pos}>
                  <h2 className="text-lg font-semibold text-white capitalize mb-4">{pos}</h2>
                  <div className="grid md:grid-cols-2 gap-4">
                    {group.map((drill) => {
                      const key = drillKey(drill)
                      const isDone = done.includes(key)
                      return (
                        <div key={key} className="flex flex-col gap-2 min-w-0">
                          <div className={cn('flex-1 [&>div]:h-full transition-opacity', isDone && 'opacity-50')}>
                            <DrillCard drill={drill} />
                          </div>
                          <button
                            onClick={() => toggleDrillDone(key)}
                            aria-pressed={isDone}
                            className={cn(
                              'flex items-center justify-center gap-2 rounded-lg border py-2 text-sm font-medium transition-colors',
                              isDone
                                ? 'bg-green-500/15 border-green-500/30 text-green-400'
                                : 'bg-black/40 border-white/10 text-gray-400 hover:text-white hover:border-white/25'
                            )}
                          >
                            <Check className="w-4 h-4" /> {isDone ? 'Done' : 'Mark as done'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
