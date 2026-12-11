'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Plus, Trash2 } from 'lucide-react'
import DeleteSessionButton from '@/components/DeleteSessionButton'
import { useHistory, deleteAnalysis } from '@/lib/history'
import { positionBadge, scoreBar, scoreText } from '@/lib/positions'
import type { SavedSession } from '@/lib/sessions'
import { Position } from '@/types'

interface Row {
  id: string
  position: Position
  score: number
  summary: string
  createdAt: string
  href: string
  source: 'account' | 'browser'
  accountId?: string
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-4">
      <p className="text-gray-500 text-xs mb-1">{label}</p>
      <p className={`text-2xl font-bold ${tone ?? 'text-white'}`}>{value}</p>
    </div>
  )
}

function DeleteLocalButton({ id, accountId }: { id: string; accountId?: string }) {
  const [confirming, setConfirming] = useState(false)
  const router = useRouter()

  async function remove() {
    if (accountId) {
      const res = await fetch(`/api/sessions/${accountId}`, { method: 'DELETE' }).catch(() => null)
      // Keep the entry if the account copy could not be removed, so it does not reappear.
      if (!res?.ok && res?.status !== 401) return setConfirming(false)
    }
    deleteAnalysis(id)
    router.refresh()
  }

  if (confirming) {
    return (
      <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2">
        <button onClick={remove} className="text-xs bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-md font-medium">
          Delete
        </button>
        <button onClick={() => setConfirming(false)} className="text-xs text-gray-400 hover:text-white px-2 py-1">
          Cancel
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      aria-label="Delete analysis"
      title="Delete"
      className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  )
}

export default function DashboardHistory({ accountSessions }: { accountSessions: SavedSession[] }) {
  const history = useHistory()

  if (history === null) return <div className="h-40 rounded-2xl bg-white/5 animate-pulse" />

  const rows: Row[] = [
    ...history.map((a) => ({
      id: a.id,
      position: a.position,
      score: a.overallScore,
      summary: a.summary,
      createdAt: a.createdAt,
      href: `/analyze/demo?id=${a.id}`,
      source: 'browser' as const,
      accountId: a.accountId,
    })),
    // Results saved in both places are listed once, from the browser copy.
    ...accountSessions.filter((s) => !history.some((a) => a.accountId === s.id)).map((s) => ({
      id: s.id,
      position: s.position,
      score: s.overall_score,
      summary: s.summary,
      createdAt: s.created_at,
      href: `/analyze/${s.id}`,
      source: 'account' as const,
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  if (rows.length === 0) {
    return (
      <div className="text-center px-5 py-20 bg-white/5 border border-white/10 rounded-2xl">
        <div className="w-16 h-16 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Plus className="w-8 h-8 text-red-400" />
        </div>
        <h3 className="text-white font-semibold text-lg mb-2">No analyses yet</h3>
        <p className="text-gray-400 text-sm mb-6 max-w-sm mx-auto">Upload your first video to get AI-powered mechanics feedback</p>
        <Link
          href="/analyze"
          className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-medium text-sm transition-colors"
        >
          Analyze Your Mechanics <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    )
  }

  const latest = rows[0]
  // Compare like with like: the latest score against the one before it at the same position.
  const previous = rows.slice(1).find((r) => r.position === latest.position)
  const change = previous ? latest.score - previous.score : null
  const trend = rows.slice(0, 12).reverse()

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Analyses" value={String(rows.length)} />
        <Stat label="Best score" value={String(Math.max(...rows.map((r) => r.score)))} />
        <Stat label="Latest score" value={String(latest.score)} tone={scoreText(latest.score)} />
        <Stat
          label={`Change in ${latest.position}`}
          value={change === null ? '—' : change > 0 ? `+${change}` : String(change)}
          tone={change === null || change === 0 ? undefined : change > 0 ? 'text-green-400' : 'text-red-400'}
        />
      </div>

      {trend.length > 1 && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Score over time</h2>
          <div className="flex items-end gap-2 h-36">
            {trend.map((r) => (
              <Link
                key={r.id}
                href={r.href}
                title={`${r.position} ${r.score}/100, ${shortDate(r.createdAt)}`}
                className="flex-1 min-w-0 max-w-16 h-full flex flex-col justify-end items-center gap-1 group"
              >
                <span className="text-xs text-gray-400">{r.score}</span>
                <span className={`w-full rounded-t-md group-hover:brightness-125 ${scoreBar(r.score)}`} style={{ height: `${Math.max(3, r.score * 0.65)}%` }} />
                <span className="text-[10px] text-gray-500 truncate w-full text-center">{shortDate(r.createdAt)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {rows.map((r) => (
          <div key={`${r.source}-${r.id}`} className="flex items-center gap-2">
            <Link
              href={r.href}
              className="flex-1 min-w-0 flex items-center justify-between gap-3 bg-white/5 border border-white/10 rounded-xl p-4 sm:p-5 hover:!border-red-500/40 transition-colors group"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full border capitalize ${positionBadge(r.position)}`}>
                    {r.position}
                  </span>
                  <span className={`font-semibold ${scoreText(r.score)}`}>{r.score}/100</span>
                  <span className="text-gray-500 text-xs">{shortDate(r.createdAt)}</span>
                </div>
                <p className="text-gray-400 text-sm line-clamp-2 sm:line-clamp-1">{r.summary}</p>
              </div>
              <ArrowRight className="w-4 h-4 flex-shrink-0 text-gray-600 group-hover:text-red-400 transition-colors" />
            </Link>
            {r.source === 'browser' ? <DeleteLocalButton id={r.id} accountId={r.accountId} /> : <DeleteSessionButton sessionId={r.id} />}
          </div>
        ))}
      </div>

      {history.length > 0 && accountSessions.length === 0 && <p className="text-gray-500 text-xs text-center">Your history is saved in this browser.</p>}
    </div>
  )
}
