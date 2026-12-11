import Link from 'next/link'
import { Plus } from 'lucide-react'
import DashboardHistory from '@/components/DashboardHistory'
import { getAccountSessions } from '@/lib/sessions'

export default async function DashboardPage() {
  const accountSessions = await getAccountSessions()

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">Your mechanics analysis history</p>
        </div>
        <Link
          href="/analyze"
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg font-medium text-sm whitespace-nowrap transition-colors"
        >
          <Plus className="w-4 h-4" /> New Analysis
        </Link>
      </div>

      <DashboardHistory accountSessions={accountSessions} />
    </div>
  )
}
