import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { generateDiagnosis } from '@/lib/ai'
import { apiError, currentProfile, readJson, unauthorized } from '@/lib/api-helpers'
import { getCheckins, getGoal } from '@/lib/data'
import { db } from '@/lib/db'
import { checkins } from '@/lib/db/schema'
import { isUuid } from '@/lib/session'
import { CHECKIN_STATUSES, type Checkin } from '@/lib/types'

const bodySchema = z.object({
  status: z.enum(CHECKIN_STATUSES),
  note: z.string().trim().max(600).default(''),
})

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const profile = await currentProfile()
  if (!profile) return unauthorized()
  const { id } = await params
  if (!isUuid(id)) return apiError('Unknown resolution', 404)

  const goal = await getGoal(profile.id, id)
  if (!goal) return apiError('Unknown resolution', 404)

  const parsed = bodySchema.safeParse(await readJson(request))
  if (!parsed.success) return apiError('Please choose how the week went')

  const nowIso = new Date().toISOString()
  const checkinId = crypto.randomUUID()
  await db.insert(checkins).values({
    id: checkinId,
    goalId: goal.id,
    profileId: profile.id,
    status: parsed.data.status,
    note: parsed.data.note,
    diagnosis: null,
    resolvedAction: null,
    createdAt: new Date(nowIso),
  })

  const history = await getCheckins(profile.id)
  const diagnosis = await generateDiagnosis({
    profile,
    goal,
    checkins: history,
    status: parsed.data.status,
    note: parsed.data.note,
    nowIso,
  })

  await db
    .update(checkins)
    .set({ diagnosis })
    .where(eq(checkins.id, checkinId))

  const checkin: Checkin = {
    id: checkinId,
    goalId: goal.id,
    status: parsed.data.status,
    note: parsed.data.note,
    diagnosis,
    resolvedAction: null,
    createdAt: nowIso,
  }

  return NextResponse.json({ checkin, diagnosis })
}
