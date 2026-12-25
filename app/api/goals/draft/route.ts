import { NextResponse } from 'next/server'
import { z } from 'zod'
import { generateGoalDraft } from '@/lib/ai'
import { apiError, currentProfile, readJson, unauthorized } from '@/lib/api-helpers'
import { GOAL_ICONS } from '@/lib/types'

const draftSchema = z.object({
  title: z.string().trim().min(2).max(80),
  why: z.string().trim().min(2).max(240),
  targetPerWeek: z.number().int().min(1).max(7),
  icon: z.enum(GOAL_ICONS).optional(),
})

export async function POST(request: Request) {
  const profile = await currentProfile()
  if (!profile) return unauthorized()
  const parsed = draftSchema.safeParse(await readJson(request))
  if (!parsed.success) return apiError('Tell Jo what you want to change and why')

  try {
    const draft = await generateGoalDraft({
      profile,
      locale: profile.locale,
      title: parsed.data.title,
      why: parsed.data.why,
      targetPerWeek: parsed.data.targetPerWeek,
      icon: parsed.data.icon,
    })
    return NextResponse.json({ draft })
  } catch (error) {
    console.error('[v0] Draft endpoint failed:', error)
    return apiError('Jo could not draft that right now', 502)
  }
}
