import { Position, Handedness } from '@/types'

export interface ReferencePlayer {
  name: string
  /** Short description of what this player is known for; given to the model as the benchmark. */
  profile: string
}

/**
 * Hitting and pitching are compared against one benchmark player on the athlete's own
 * side: a right-handed hitter is compared with Aaron Judge, a left-handed hitter with
 * Barry Bonds, a right-handed pitcher with Jacob deGrom and a left-handed pitcher with
 * Randy Johnson. Comparing a lefty with a righty would mean mentally mirroring the video.
 */
export const REFERENCE_PLAYERS: Partial<Record<Position, Record<Handedness, ReferencePlayer>>> = {
  hitting: {
    right: {
      name: 'Aaron Judge',
      profile:
        'a very tall right-handed hitter with a balanced, upright setup, quiet hands, and a powerful rotational swing that uses long levers and full extension through contact',
    },
    left: {
      name: 'Barry Bonds',
      profile:
        'a left-handed hitter known for a compact, quick swing, a quiet lower half, elite hip-to-hands sequencing and bat speed, and staying back on the ball to drive it with a level bat path',
    },
  },
  pitching: {
    right: {
      name: 'Jacob deGrom',
      profile:
        'a right-handed pitcher known for an athletic, repeatable delivery with strong momentum down the mound, a fast and loose arm, clean hip-to-shoulder separation, and long extension at release',
    },
    left: {
      name: 'Randy Johnson',
      profile:
        'a very tall left-handed pitcher with a lower three-quarter arm slot, a long stride, and an aggressive cross-body finish that made his release point hard to pick up',
    },
  },
}

/** True when the position is compared by handedness (hitting and pitching). */
export function usesHandedness(position: Position | null | undefined): boolean {
  return !!position && !!REFERENCE_PLAYERS[position]
}

export function getReferencePlayer(position: Position, handedness: Handedness | null | undefined): ReferencePlayer | null {
  if (!handedness) return null
  return REFERENCE_PLAYERS[position]?.[handedness] ?? null
}

export function handednessQuestion(position: Position): string {
  return position === 'hitting' ? 'Which side do you bat from?' : 'Which arm do you throw with?'
}
