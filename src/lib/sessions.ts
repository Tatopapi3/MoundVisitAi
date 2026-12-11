import { createClient } from '@/lib/supabase/server'
import { DrillPrescription, Position } from '@/types'

export interface SavedSession {
  id: string
  position: Position
  overall_score: number
  summary: string
  drills: DrillPrescription[] | null
  created_at: string
}

// Account sessions for a signed-in user. A slow or paused database must not hold
// the page back, so give up after a few seconds and show what the browser has.
export async function getAccountSessions(): Promise<SavedSession[]> {
  const load = async () => {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    if (!data.user) return []
    const result = await supabase
      .from('analysis_sessions')
      .select('id, position, overall_score, summary, drills, created_at')
      .eq('user_id', data.user.id)
      .order('created_at', { ascending: false })
      .limit(30)
    return (result.data ?? []) as SavedSession[]
  }

  const timeout = new Promise<SavedSession[]>((resolve) => setTimeout(() => resolve([]), 3000))
  return Promise.race([load().catch(() => []), timeout])
}
