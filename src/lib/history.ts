'use client'

// Analyses are kept in this browser so Dashboard and Drills work without an account.
// Video frames are left out: they are large and would fill localStorage quickly.
import { useSyncExternalStore } from 'react'
import { MechanicalCheckpoint, DrillPrescription, HofComparison, Position } from '@/types'

export interface SavedAnalysis {
  id: string
  createdAt: string
  position: Position
  overallScore: number
  summary: string
  checkpoints: MechanicalCheckpoint[]
  drills: DrillPrescription[]
  comparison: HofComparison[]
  /** Set when the same result is also stored with a signed-in account. */
  accountId?: string
}

const HISTORY_KEY = 'mv-history'
const DONE_KEY = 'mv-drills-done'
const MAX_ENTRIES = 30
const CHANGE_EVENT = 'mv-storage'

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

// useSyncExternalStore needs the same object back until the stored text changes.
function createStore<T>(key: string) {
  let lastRaw: string | null | undefined
  let lastValue: T[] = []
  const read = (): T[] => {
    let raw: string | null = null
    try { raw = localStorage.getItem(key) } catch {}
    if (raw !== lastRaw) {
      lastRaw = raw
      try {
        const parsed = raw ? JSON.parse(raw) : []
        lastValue = Array.isArray(parsed) ? parsed : []
      } catch {
        lastValue = []
      }
    }
    return lastValue
  }
  const write = (value: T[]) => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
      window.dispatchEvent(new Event(CHANGE_EVENT))
    } catch {
      // Storage full or blocked: the current result still shows, it just is not remembered.
    }
  }
  return { read, write }
}

const history = createStore<SavedAnalysis>(HISTORY_KEY)
const done = createStore<string>(DONE_KEY)
const serverSnapshot = () => null

/** Saved analyses, newest first. `null` until the browser has loaded them. */
export function useHistory(): SavedAnalysis[] | null {
  return useSyncExternalStore(subscribe, history.read, serverSnapshot)
}

export function saveAnalysis(entry: Omit<SavedAnalysis, 'id' | 'createdAt'>): string {
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  const saved: SavedAnalysis = {
    id,
    createdAt: new Date().toISOString(),
    position: entry.position,
    overallScore: entry.overallScore,
    summary: entry.summary,
    checkpoints: entry.checkpoints ?? [],
    drills: entry.drills ?? [],
    comparison: entry.comparison ?? [],
    accountId: entry.accountId,
  }
  history.write([saved, ...history.read()].slice(0, MAX_ENTRIES))
  return id
}

export function findAnalysis(id: string): SavedAnalysis | undefined {
  return history.read().find((a) => a.id === id)
}

export function deleteAnalysis(id: string) {
  history.write(history.read().filter((a) => a.id !== id))
  try {
    const current = sessionStorage.getItem('demo-analysis')
    if (current && JSON.parse(current).id === id) sessionStorage.removeItem('demo-analysis')
  } catch {}
}

export function useDoneDrills(): string[] | null {
  return useSyncExternalStore(subscribe, done.read, serverSnapshot)
}

export function toggleDrillDone(key: string) {
  const current = done.read()
  done.write(current.includes(key) ? current.filter((k) => k !== key) : [...current, key])
}
