import { Position } from '@/types'

export const POSITIONS: Position[] = ['pitching', 'hitting', 'fielding', 'catching']

export const positionColors: Record<string, string> = {
  pitching: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  hitting: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  fielding: 'bg-green-500/20 text-green-400 border-green-500/30',
  catching: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
}

export const positionBadge = (position: string) =>
  positionColors[position] || 'bg-gray-500/20 text-gray-400 border-gray-500/30'

export const scoreText = (score: number) =>
  score >= 80 ? 'text-green-400' : score >= 60 ? 'text-yellow-400' : 'text-red-400'

export const scoreBar = (score: number) =>
  score >= 80 ? 'bg-green-500' : score >= 60 ? 'bg-yellow-500' : 'bg-red-500'
