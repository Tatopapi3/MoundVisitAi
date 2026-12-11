'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Loader2, MailCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

function friendlyError(message: string) {
  if (/fetch|network/i.test(message)) return 'Sign-in is unavailable right now. You can still analyze videos without an account.'
  if (/not authorized/i.test(message)) return "We can't send email to that address yet. You can still analyze videos without an account."
  if (/rate limit|security purposes|too many/i.test(message)) return 'Too many requests. Please wait a minute and try again.'
  return message
}

function MagicLinkForm() {
  const linkFailed = useSearchParams().get('error') === 'auth_failed'
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  async function sendLink(e: React.FormEvent) {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/api/auth/callback` },
      })
      if (error) throw error
      setStatus('sent')
    } catch (err) {
      setError(friendlyError(err instanceof Error ? err.message : 'Something went wrong'))
      setStatus('idle')
    }
  }

  if (status === 'sent') {
    return (
      <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center" role="status">
        <MailCheck className="w-12 h-12 text-green-400 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-white mb-2">Check your email</h2>
        <p className="text-gray-400 text-sm">
          We sent a sign-in link to <strong className="text-white break-all">{email}</strong>. Open it in this same browser.
        </p>
        <button onClick={() => setStatus('idle')} className="mt-5 text-sm text-red-400 hover:text-red-300">
          Use a different email or send it again
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={sendLink} className="bg-white/5 border border-white/10 rounded-2xl p-8 space-y-4">
      {(error || linkFailed) && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-red-400 text-sm" role="alert">
          {error || 'That link did not work. It may have expired or been opened in another browser. Send a new one.'}
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1.5">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-red-500 transition-colors text-sm"
          placeholder="you@example.com"
        />
      </div>

      <button
        type="submit"
        disabled={status === 'sending'}
        className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white py-3 rounded-lg font-semibold transition-colors text-sm"
      >
        {status === 'sending' ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</> : 'Email me a sign-in link'}
      </button>

      <p className="text-center text-gray-500 text-xs">No password needed. New here? The same link creates your account.</p>
    </form>
  )
}

export default function LoginPage() {
  return (
    <div className="page-bg-stadium min-h-screen flex items-center justify-center px-4 relative">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <img src="/logo.png" alt="" className="h-9 w-9" />
            <span className="font-bold text-lg text-white">MoundVisit AI</span>
          </Link>
          <h1 className="text-2xl font-bold text-white">Sign in</h1>
          <p className="text-gray-400 mt-1 text-sm">Keep your analyses across devices</p>
        </div>

        <Suspense>
          <MagicLinkForm />
        </Suspense>

        <p className="text-center mt-6">
          <Link href="/analyze" className="text-sm text-gray-400 hover:text-white">Continue without an account</Link>
        </p>
      </div>
    </div>
  )
}
