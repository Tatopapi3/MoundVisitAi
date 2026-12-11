import { cn } from '@/lib/utils'
import { POSITIONS } from '@/lib/positions'

export type Filter = 'all' | (typeof POSITIONS)[number]

export default function FilterTabs({ value, onChange }: { value: Filter; onChange: (f: Filter) => void }) {
  return (
    <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filter by position">
      {(['all', ...POSITIONS] as Filter[]).map((f) => (
        <button
          key={f}
          onClick={() => onChange(f)}
          aria-pressed={value === f}
          className={cn(
            'px-3.5 py-1.5 rounded-full text-sm font-medium capitalize border transition-colors',
            value === f
              ? 'bg-red-600 border-red-600 text-white'
              : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
          )}
        >
          {f}
        </button>
      ))}
    </div>
  )
}
