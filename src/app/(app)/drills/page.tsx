import DrillLibrary from '@/components/DrillLibrary'
import { getAccountSessions } from '@/lib/sessions'

export default async function DrillsPage() {
  const accountSessions = await getAccountSessions()
  const accountDrills = accountSessions.flatMap((s) =>
    (s.drills ?? []).map((d) => ({ ...d, position: s.position }))
  )

  return (
    <div className="page-bg-bat">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Drill Library</h1>
        <p className="text-gray-400 text-sm mt-1">Drills prescribed from your analyses</p>
      </div>

      <DrillLibrary accountDrills={accountDrills} />
    </div>
  )
}
