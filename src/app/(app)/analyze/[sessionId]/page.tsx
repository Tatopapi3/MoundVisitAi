import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AnalysisReport from '@/components/AnalysisReport'
import MechanicsScore from '@/components/MechanicsScore'

export default async function AnalysisResultPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  let session = null
  try {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    const user = data.user
    if (!user) return notFound()

    const result = await supabase
      .from('analysis_sessions')
      .select('*')
      .eq('id', sessionId)
      .eq('user_id', user.id)
      .single()
    session = result.data
  } catch {
    return notFound()
  }

  if (!session) notFound()

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white capitalize">{session.position} Analysis</h1>
          <p className="text-gray-400 text-sm mt-1">{new Date(session.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
        </div>
      </div>

      <MechanicsScore score={session.overall_score} summary={session.summary} comparison={session.comparison} />
      <AnalysisReport checkpoints={session.checkpoints} drills={session.drills} />
    </div>
  )
}
