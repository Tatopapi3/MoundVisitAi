import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'
  // Only redirect inside this site.
  const path = next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard'

  if (code) {
    try {
      const supabase = await createClient()
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (!error) return NextResponse.redirect(new URL(path, origin))
    } catch {
      // fall through to the error message
    }
  }

  return NextResponse.redirect(new URL('/login?error=auth_failed', origin))
}
