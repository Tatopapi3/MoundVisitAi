import { Position, Handedness } from '@/types'
import { cn } from '@/lib/utils'
import { REFERENCE_PLAYERS, handednessQuestion } from '@/lib/players'

interface Props {
  position: Position
  selected: Handedness | null
  onSelect: (h: Handedness) => void
}

/** Right or left, shown for hitting and pitching. Each side is compared with its own benchmark player. */
export default function HandednessSelector({ position, selected, onSelect }: Props) {
  const players = REFERENCE_PLAYERS[position]
  if (!players) return null

  const options: { value: Handedness; label: string }[] = [
    { value: 'right', label: position === 'hitting' ? 'Right-handed hitter' : 'Right-handed pitcher' },
    { value: 'left', label: position === 'hitting' ? 'Left-handed hitter' : 'Left-handed pitcher' },
  ]

  return (
    <div className="mt-5">
      <p className="text-sm font-medium text-white mb-3">{handednessQuestion(position)}</p>
      <div className="grid grid-cols-2 gap-3">
        {options.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => onSelect(value)}
            aria-pressed={selected === value}
            className={cn(
              'text-left p-4 rounded-xl border transition-all',
              selected === value
                ? 'bg-red-600/20 border-red-500/50 text-white'
                : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/8 hover:text-white'
            )}
          >
            <div className="font-semibold text-sm">{label}</div>
            <div className="text-xs mt-0.5 opacity-70">Compared with {players[value].name}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
