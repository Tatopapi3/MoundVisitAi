'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LogIn, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const style = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap'

export default function AuthButton() {
  const [email, setEmail] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    // Anonymous leaderboard sessions have no email, so they still count as signed out.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setEmail(session?.user.email || null))
    return () => data.subscription.unsubscribe()
  }, [])

  async function signOut() {
    await createClient().auth.signOut({ scope: 'local' })
    setEmail(null)
    router.refresh()
  }

  if (!email) {
    return (
      <Link href="/login" className={style}>
        <LogIn className="w-3.5 h-3.5" /> Sign in
      </Link>
    )
  }

  return (
    <button onClick={signOut} title={`Signed in as ${email}`} className={style}>
      <LogOut className="w-3.5 h-3.5" /> Sign out
    </button>
  )
}
