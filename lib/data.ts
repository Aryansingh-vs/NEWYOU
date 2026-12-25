import { asc, desc, eq } from 'drizzle-orm'
import type { UIMessage } from 'ai'
import { db } from '@/lib/db'
import { checkins, goals, messages, profiles } from '@/lib/db/schema'
import {
  GOAL_ICONS,
  LOCALES,
  type AppState,
  type Checkin,
  type CheckinStatus,
  type Goal,
  type GoalIcon,
  type Locale,
  type Profile,
} from '@/lib/types'

export function normalizeLocale(value: unknown): Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
    ? (value as Locale)
    : 'en'
}

export function normalizeIcon(value: unknown): GoalIcon {
  return typeof value === 'string' && (GOAL_ICONS as readonly string[]).includes(value)
    ? (value as GoalIcon)
    : 'mind'
}

function mapProfile(row: typeof profiles.$inferSelect): Profile {
  return {
    id: row.id,
    name: row.name,
    locale: normalizeLocale(row.locale),
    createdAt: row.createdAt.toISOString(),
  }
}

function mapGoal(row: typeof goals.$inferSelect): Goal {
  return {
    id: row.id,
    title: row.title,
    why: row.why,
    icon: normalizeIcon(row.icon),
    targetPerWeek: row.targetPerWeek,
    tinyVersion: row.tinyVersion,
    ifThen: row.ifThen,
    attempt: row.attempt,
    status: row.status,
    revisions: row.revisions ?? [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function mapCheckin(row: typeof checkins.$inferSelect): Checkin {
  return {
    id: row.id,
    goalId: row.goalId,
    status: row.status as CheckinStatus,
    note: row.note,
    diagnosis: row.diagnosis ?? null,
    resolvedAction: (row.resolvedAction as Checkin['resolvedAction']) ?? null,
    createdAt: row.createdAt.toISOString(),
  }
}

export async function getProfile(profileId: string): Promise<Profile | null> {
  const [row] = await db.select().from(profiles).where(eq(profiles.id, profileId)).limit(1)
  return row ? mapProfile(row) : null
}

export async function getGoals(profileId: string): Promise<Goal[]> {
  const rows = await db
    .select()
    .from(goals)
    .where(eq(goals.profileId, profileId))
    .orderBy(asc(goals.createdAt))
  return rows.map(mapGoal)
}

export async function getCheckins(profileId: string): Promise<Checkin[]> {
  const rows = await db
    .select()
    .from(checkins)
    .where(eq(checkins.profileId, profileId))
    .orderBy(desc(checkins.createdAt))
    .limit(300)
  return rows.map(mapCheckin).reverse()
}

export async function getState(profileId: string): Promise<AppState | null> {
  const profile = await getProfile(profileId)
  if (!profile) return null
  const [allGoals, allCheckins] = await Promise.all([getGoals(profileId), getCheckins(profileId)])
  return { profile, goals: allGoals, checkins: allCheckins }
}

export async function getGoal(profileId: string, goalId: string): Promise<Goal | null> {
  const [row] = await db
    .select()
    .from(goals)
    .where(eq(goals.id, goalId))
    .limit(1)
  if (!row || row.profileId !== profileId) return null
  return mapGoal(row)
}

export async function getCheckin(profileId: string, checkinId: string): Promise<Checkin | null> {
  const [row] = await db.select().from(checkins).where(eq(checkins.id, checkinId)).limit(1)
  if (!row || row.profileId !== profileId) return null
  return mapCheckin(row)
}

export async function getMessages(profileId: string): Promise<UIMessage[]> {
  const rows = await db
    .select()
    .from(messages)
    .where(eq(messages.profileId, profileId))
    .orderBy(desc(messages.createdAt))
    .limit(60)
  return rows.reverse().map((row) => ({
    id: row.id,
    role: row.role === 'assistant' ? 'assistant' : 'user',
    parts: row.parts as UIMessage['parts'],
  }))
}
