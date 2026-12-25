import { NextResponse } from 'next/server'
import { and, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'
import { apiError, currentProfile, readJson, unauthorized } from '@/lib/api-helpers'
import { getCheckin, getGoal, getState } from '@/lib/data'
import { db } from '@/lib/db'
import { checkins, goals } from '@/lib/db/schema'
import { isUuid } from '@/lib/session'

const bodySchema = z.object({
  action: z.enum(['adjusted', 'kept']),
})

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const profile = await currentProfile()
  if (!profile) return unauthorized()
  const { id } = await params
  if (!isUuid(id)) return apiError('Unknown check-in', 404)

  const checkin = await getCheckin(profile.id, id)
  if (!checkin || !checkin.diagnosis) return apiError('Unknown check-in', 404)
  const parsed = bodySchema.safeParse(await readJson(request))
  if (!parsed.success) return apiError('Choose whether to keep or adjust the plan')

  if (checkin.resolvedAction) {
    const state = await getState(profile.id)
    return NextResponse.json({ state, alreadyResolved: true })
  }

  const action = parsed.data.action
  const now = new Date()

  await db.transaction(async (tx) => {
    const claimed = await tx
      .update(checkins)
      .set({ resolvedAction: action })
      .where(and(eq(checkins.id, checkin.id), isNull(checkins.resolvedAction)))
      .returning({ id: checkins.id })
    if (claimed.length === 0) return

    if (action === 'adjusted') {
      const goal = await getGoal(profile.id, checkin.goalId)
      if (!goal) return
      const d = checkin.diagnosis!
      const revisions = [
        ...goal.revisions,
        {
          title: goal.title,
          targetPerWeek: goal.targetPerWeek,
          tinyVersion: goal.tinyVersion,
          ifThen: goal.ifThen,
          replacedAt: now.toISOString(),
          reason: d.changeNote,
        },
      ]
      await tx
        .update(goals)
        .set({
          title: d.newTitle,
          targetPerWeek: d.newTargetPerWeek,
          tinyVersion: d.newTinyVersion,
          ifThen: d.newIfThen,
          attempt: goal.attempt + 1,
          revisions,
          updatedAt: now,
        })
        .where(and(eq(goals.id, goal.id), eq(goals.profileId, profile.id)))
    }
  })

  const state = await getState(profile.id)
  return NextResponse.json({ state })
}
