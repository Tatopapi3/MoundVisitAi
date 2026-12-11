import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'

// Keeps a signed-in visitor's session fresh. Server pages cannot write cookies themselves.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  // Guests have nothing to refresh, so they never wait on the database.
  if (!request.cookies.getAll().some((c) => c.name.startsWith('sb-'))) return response

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    }
  )

  await Promise.race([
    supabase.auth.getUser().catch(() => null),
    new Promise((resolve) => setTimeout(resolve, 2000)),
  ])

  return response
}

export const config = {
  matcher: ['/dashboard', '/drills', '/analyze/:path*', '/leaderboard', '/api/analyze', '/api/sessions/:path*'],
}
