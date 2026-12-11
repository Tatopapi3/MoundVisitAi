'use client'

import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Plus, BookOpen, Trophy, Loader2, LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import AuthButton from './AuthButton'

const links = [
  { href: '/dashboard', label: 'Dashboard', short: 'Dashboard', icon: LayoutDashboard },
  { href: '/analyze', label: 'New Analysis', short: 'Analyze', icon: Plus },
  { href: '/drills', label: 'Drills', short: 'Drills', icon: BookOpen },
  { href: '/leaderboard', label: 'Leaderboard', short: 'Leaders', icon: Trophy },
]

// Swaps the icon for a spinner while this link's page is still on the way.
function LinkIcon({ icon: Icon }: { icon: LucideIcon }) {
  const { pending } = useLinkStatus()
  return pending
    ? <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin text-red-400" />
    : <Icon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
}

export default function Navbar() {
  const pathname = usePathname()

  return (
    <nav className="border-b border-white/10 bg-black/60 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center gap-x-6 sm:h-14">
        <Link href="/" className="flex items-center gap-2 h-12 sm:h-14">
          <img src="/logo.png" alt="" className="h-8 w-8" />
          <span className="font-bold text-sm text-white" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>MoundVisit AI</span>
        </Link>

        <div className="order-last sm:order-none grid grid-cols-4 gap-1 w-full pb-2 sm:flex sm:w-auto sm:pb-0">
          {links.map(({ href, label, short, icon }) => {
            const active = pathname === href || pathname.startsWith(href + '/')
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 px-1 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm whitespace-nowrap transition-colors active:bg-white/20',
                  active ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'
                )}
              >
                <LinkIcon icon={icon} />
                <span className="sm:hidden">{short}</span>
                <span className="hidden sm:inline">{label}</span>
              </Link>
            )
          })}
        </div>

        <div className="ml-auto">
          <AuthButton />
        </div>
      </div>
    </nav>
  )
}
