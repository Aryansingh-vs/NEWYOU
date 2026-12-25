import type { Checkin, CheckinStatus, Goal } from '@/lib/types'

export const DAY_MS = 24 * 60 * 60 * 1000

export function dayKeyFromIso(iso: string) {
  return iso.slice(0, 10)
}

export function startOfWeekKey(nowIso: string) {
  const d = new Date(nowIso)
  const weekday = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - weekday)
  return d.toISOString().slice(0, 10)
}

export function addDaysToKey(key: string, days: number) {
  const d = new Date(`${key}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function weekKeysFor(nowIso: string) {
  const start = startOfWeekKey(nowIso)
  return Array.from({ length: 7 }, (_, i) => addDaysToKey(start, i))
}

export type DayCell = {
  key: string
  statuses: CheckinStatus[]
  dominant: CheckinStatus | 'none'
  isToday: boolean
  isFuture: boolean
}

export type GoalWeekStats = {
  days: DayCell[]
  wins: number
  fullWins: number
  partials: number
  misses: number
  progress: number
  target: number
  onTrack: boolean
  remaining: number
  weekCheckins: number
}

const RANK: Record<CheckinStatus, number> = { win: 3, partial: 2, miss: 1 }

export function dominantStatus(statuses: CheckinStatus[]): CheckinStatus | 'none' {
  if (statuses.length === 0) return 'none'
  return [...statuses].sort((a, b) => RANK[b] - RANK[a])[0]
}

export function goalWeekStats(goal: Goal, checkins: Checkin[], nowIso: string): GoalWeekStats {
  const weekKeys = weekKeysFor(nowIso)
  const todayKey = dayKeyFromIso(nowIso)
  const byDay = new Map<string, CheckinStatus[]>()

  for (const c of checkins) {
    if (c.goalId !== goal.id) continue
    const key = dayKeyFromIso(c.createdAt)
    const list = byDay.get(key) ?? []
    list.push(c.status)
    byDay.set(key, list)
  }

  const days: DayCell[] = weekKeys.map((key) => {
    const statuses = byDay.get(key) ?? []
    return {
      key,
      statuses,
      dominant: dominantStatus(statuses),
      isToday: key === todayKey,
      isFuture: key > todayKey,
    }
  })

  const weekCheckins = checkins.filter(
    (c) => c.goalId === goal.id && weekKeys.includes(dayKeyFromIso(c.createdAt)),
  )
  const fullWins = weekCheckins.filter((c) => c.status === 'win').length
  const partials = weekCheckins.filter((c) => c.status === 'partial').length
  const misses = weekCheckins.filter((c) => c.status === 'miss').length
  const wins = fullWins + partials
  const target = Math.max(1, goal.targetPerWeek)
  const progress = Math.min(wins, target)

  return {
    days,
    wins,
    fullWins,
    partials,
    misses,
    progress,
    target,
    onTrack: wins >= target,
    remaining: Math.max(0, target - wins),
    weekCheckins: weekCheckins.length,
  }
}

export function totalRestarts(goals: Goal[]) {
  return goals.reduce((sum, goal) => sum + Math.max(0, goal.attempt - 1), 0)
}

export function totalWinsThisWeek(goals: Goal[], checkins: Checkin[], nowIso: string) {
  return goals.reduce((sum, goal) => sum + goalWeekStats(goal, checkins, nowIso).wins, 0)
}

export function sortedCheckinsForGoal(checkins: Checkin[], goalId: string) {
  return checkins
    .filter((c) => c.goalId === goalId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}
