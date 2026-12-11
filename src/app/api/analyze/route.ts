import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { anthropic, buildAnalysisPrompt } from '@/lib/anthropic'
import { createClient } from '@/lib/supabase/server'
import { Position, Handedness } from '@/types'
import { usesHandedness } from '@/lib/players'

export const maxDuration = 60

// Signed-in users also get the result stored with their account. The video never leaves
// the device. A database problem must not lose the analysis, so failures return null.
async function saveToAccount(position: Position, analysis: Record<string, unknown>): Promise<string | null> {
  const save = async () => {
    const supabase = await createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user || auth.user.is_anonymous) return null
    const { data } = await supabase
      .from('analysis_sessions')
      .insert({
        user_id: auth.user.id,
        position,
        overall_score: analysis.overallScore,
        summary: analysis.summary,
        checkpoints: analysis.checkpoints,
        drills: analysis.drills,
        comparison: analysis.comparison ?? [],
      })
      .select('id')
      .single()
    return (data?.id as string) ?? null
  }

  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000))
  return Promise.race([save().catch(() => null), timeout])
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const position = formData.get('position') as Position

    if (!position) {
      return NextResponse.json({ error: 'Missing position' }, { status: 400 })
    }

    // Hitting and pitching are compared with a benchmark player on the athlete's own side.
    const rawHand = formData.get('handedness')
    const handedness: Handedness | null = rawHand === 'right' || rawHand === 'left' ? rawHand : null
    if (usesHandedness(position) && !handedness) {
      return NextResponse.json(
        { error: position === 'hitting' ? 'Choose which side you bat from' : 'Choose which arm you throw with' },
        { status: 400 },
      )
    }

    // Collect extracted frames sent from client
    const frameCount = parseInt(formData.get('frameCount') as string || '0', 10)
    const frameBlocks = Array.from({ length: frameCount }, (_, i) => {
      const data = formData.get(`frame_${i}`) as string | null
      if (!data) return null
      return {
        type: 'image' as const,
        source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data },
      }
    }).filter(Boolean) as Anthropic.ImageBlockParam[]

    // No frames means nothing for the model to look at; it would invent feedback.
    if (frameBlocks.length === 0) {
      return NextResponse.json({ error: 'No video frames received' }, { status: 400 })
    }

    const prompt = buildAnalysisPrompt(position, handedness)

    const response = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 800,
      messages: [
        {
          role: 'user',
          content: [
            ...frameBlocks,
            { type: 'text', text: prompt },
          ],
        },
      ],
    })

    const analysisText = response.content[0].type === 'text' ? response.content[0].text : ''

    let analysisData
    try {
      // Strip markdown fences then find the outermost JSON object via brace counting
      const stripped = analysisText.replace(/```(?:json)?\s*/gi, '').replace(/```/g, '')
      const start = stripped.indexOf('{')
      let extracted: string | null = null
      if (start !== -1) {
        let depth = 0
        for (let i = start; i < stripped.length; i++) {
          if (stripped[i] === '{') depth++
          else if (stripped[i] === '}') { depth--; if (depth === 0) { extracted = stripped.slice(start, i + 1); break } }
        }
      }
      analysisData = extracted ? JSON.parse(extracted) : null
    } catch {
      return NextResponse.json({ error: 'Failed to parse analysis' }, { status: 500 })
    }

    if (!analysisData) {
      return NextResponse.json({ error: 'Invalid analysis response' }, { status: 500 })
    }

    const accountId = await saveToAccount(position, analysisData)
    return NextResponse.json({ demo: true, position, analysis: analysisData, accountId })
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error('Analysis error:', msg)
    return NextResponse.json({ error: msg || 'Analysis failed' }, { status: 500 })
  }
}
