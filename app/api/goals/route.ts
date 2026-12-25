import { NextResponse } from 'next/server'
import { z } from 'zod'
import { apiError, currentProfile, readJson, unauthorized } from '@/lib/api-helpers'
import { getState } from '@/lib/data'
import { db } from '@/lib/db'
import { goals } from '@/lib/db/schema'
import { GOAL_ICONS } from '@/lib/types'

const createSchema = z.object({
  title: z.string().trim().min(2).max(80),
  why: z.string().trim().min(2).max(240),
  icon: z.enum(GOAL_ICONS),
  targetPerWeek: z.number().int().min(1).max(7),
  tinyVersion: z.string().trim().min(2).max(200),
  ifThen: z.string().trim().min(2).max(240),
})

export async function POST(request: Request) {
  const profile = await currentProfile()
  if (!profile) return unauthorized()
  const parsed = createSchema.safeParse(await readJson(request))
  if (!parsed.success) return apiError('Please check the resolution and try again')

  const now = new Date()
  await db.insert(goals).values({
    id: crypto.randomUUID(),
    profileId: profile.id,
    ...parsed.data,
    attempt: 1,
    status: 'active',
    revisions: [],
    createdAt: now,
    updatedAt: now,
  })

  const state = await getState(profile.id)
  return NextResponse.json({ state })
}
