import Anthropic from '@anthropic-ai/sdk'
import { Position, Handedness } from '@/types'
import { getReferencePlayer, usesHandedness } from '@/lib/players'

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

const POSITION_CHECKPOINTS: Record<Position, string[]> = {
  pitching: ['leg lift', 'stride', 'hip-to-shoulder separation', 'arm path', 'shoulder rotation', 'release point', 'follow-through'],
  hitting: ['stance and load', 'stride', 'hip rotation', 'swing path', 'contact point', 'hand path', 'follow-through'],
  fielding: ['ready position', 'first step', 'approach angle', 'fielding position', 'transfer', 'throwing mechanics'],
  catching: ['stance', 'receiving', 'framing', 'blocking', 'pop time footwork', 'throwing mechanics'],
}

// Fielding and catching still compare against a random pair from this roster to stay within
// Vercel's 10s timeout. Hitting and pitching use one fixed benchmark per side instead
// (see src/lib/players.ts).
const HOF_ROSTERS: Record<Position, string[]> = {
  pitching: ['Nolan Ryan', 'Randy Johnson', 'Shohei Ohtani', 'Jacob deGrom', 'Paul Skenes', 'Cam Schlittler'],
  hitting:  ['Albert Pujols', 'Ken Griffey Jr.', 'Aaron Judge', 'Mike Trout', 'Shohei Ohtani', 'Juan Soto'],
  fielding: ['Ken Griffey Jr.', 'Ivan Rodriguez'],
  catching: ['Ivan Rodriguez', 'Yadier Molina'],
}

function pickRandom<T>(arr: T[], n: number): T[] {
  return [...arr].sort(() => Math.random() - 0.5).slice(0, n)
}

function getHofPlayers(position: Position): string[] {
  const roster = HOF_ROSTERS[position]
  return roster.length <= 2 ? roster : pickRandom(roster, 2)
}

export function buildAnalysisPrompt(position: Position, handedness?: Handedness | null): string {
  const checkpoints = POSITION_CHECKPOINTS[position]

  // Hitting and pitching: one benchmark on the athlete's own side. Other positions: a random pair.
  const reference = usesHandedness(position) ? getReferencePlayer(position, handedness) : null
  const players = reference ? [reference.name] : getHofPlayers(position)

  const athlete = reference
    ? `a ${handedness}-handed ${position === 'hitting' ? 'hitter' : 'pitcher'}`
    : 'an athlete'
  const comparisonInstruction = reference
    ? `Also compare the athlete's mechanics to ${reference.name}, ${reference.profile}. ${reference.name} is the benchmark for ${handedness}-handed ${position === 'hitting' ? 'hitters' : 'pitchers'}, the same side as the athlete, so compare like with like. Score how similar the athlete's mechanics are (0–100) based on what you observe in the frames.`
    : `Also compare the athlete's mechanics to these elite players known for ${position} mechanics: ${players.join(', ')}. For each, score how similar the athlete's mechanics are (0–100) based on what you observe in the frames.`

  return `You are an elite baseball mechanics coach and scout specializing in ${position}. You are analyzing sequential video frames of ${athlete}'s ${position} mechanics.

Study the provided frames carefully. They were picked from the part of the clip with the most movement, so they show the main motion. Use what you actually see in the frames to make your analysis.

Evaluate these mechanical checkpoints for ${position}: ${checkpoints.join(', ')}.

${comparisonInstruction}

Return a JSON object with this exact structure:
{
  "overallScore": <number 0-100>,
  "summary": "<2-3 sentence plain English summary of overall mechanics based on the actual footage>",
  "comparison": [
    {
      "player": "<player name>",
      "similarity": <number 0-100>,
      "strengths": "<specific mechanical traits the athlete shares with this player, based on what you see>",
      "gaps": "<specific differences from this player's elite mechanics>"
    }
  ],
  "checkpoints": [
    {
      "timestamp": "<frame reference e.g. 'Frame 2'>",
      "observation": "<specific mechanical observation from the footage>",
      "whyItMatters": "<why this mechanical point affects performance or injury risk>",
      "fix": "<specific, actionable correction>",
      "severity": "<critical|moderate|minor>"
    }
  ],
  "drills": [
    {
      "name": "<drill name>",
      "description": "<how to perform the drill>",
      "duration": "<e.g. 10 minutes>",
      "reps": "<e.g. 3 sets of 10>",
      "focus": "<which mechanical checkpoint this addresses>"
    }
  ]
}

Include exactly 2 checkpoints, exactly 2 drills, and exactly ${players.length} comparison${players.length === 1 ? '' : 's'} (${players.join(', ')}). Keep every text field under 20 words. Base everything on what you observe in the frames. Return ONLY the raw JSON — no markdown, no code fences, no extra text.`
}
