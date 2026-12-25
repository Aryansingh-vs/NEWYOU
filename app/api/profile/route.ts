import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { generateGoalDraft } from '@/lib/ai'
import { apiError, currentProfile, readJson, unauthorized } from '@/lib/api-helpers'
import { getState } from '@/lib/data'
import { db } from '@/lib/db'
import { goals, profiles } from '@/lib/db/schema'
import { setProfileCookie } from '@/lib/session'
import { GOAL_ICONS, LOCALES } from '@/lib/types'

const starterSchema = z.object({
  title: z.string().trim().min(2).max(80),
  why: z.string().trim().max(240).default(''),
  icon: z.enum(GOAL_ICONS),
})

const createSchema = z.object({
  name: z.string().trim().min(1).max(40),
  locale: z.enum(LOCALES),
  starter: starterSchema.nullable().optional(),
})

const patchSchema = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  locale: z.enum(LOCALES).optional(),
})

export async function POST(request: Request) {
  const parsed = createSchema.safeParse(await readJson(request))
  if (!parsed.success) return apiError('Please check the form and try again')

  const { name, locale, starter } = parsed.data
  const profileId = crypto.randomUUID()
  const now = new Date()

  await db.insert(profiles).values({ id: profileId, name, locale, createdAt: now, updatedAt: now })

  if (starter) {
    const draft = await generateGoalDraft({
      locale,
      title: starter.title,
      why: starter.why,
      targetPerWeek: 3,
      icon: starter.icon,
    })
    await db.insert(goals).values({
      id: crypto.randomUUID(),
      profileId,
      title: draft.title,
      why: starter.why || 'Because it matters to me.',
      icon: starter.icon,
      targetPerWeek: draft.targetPerWeek,
      tinyVersion: draft.tinyVersion,
      ifThen: draft.ifThen,
      attempt: 1,
      status: 'active',
      revisions: [],
      createdAt: now,
      updatedAt: now,
    })
  }

  await setProfileCookie(profileId)
  const state = await getState(profileId)
  if (!state) return apiError('Could not set up your board', 500)
  return NextResponse.json({ state, draft: null })
}

export async function PATCH(request: Request) {
  const profile = await currentProfile()
  if (!profile) return unauthorized()
  const parsed = patchSchema.safeParse(await readJson(request))
  if (!parsed.success || (!parsed.data.name && !parsed.data.locale)) {
    return apiError('Nothing to update')
  }

  await db
    .update(profiles)
    .set({
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.locale ? { locale: parsed.data.locale } : {}),
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, profile.id))

  const state = await getState(profile.id)
  return NextResponse.json({ state })
}
