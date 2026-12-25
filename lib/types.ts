export const LOCALES = ['en', 'es', 'hi', 'fr', 'pt', 'de'] as const
export type Locale = (typeof LOCALES)[number]

export const GOAL_ICONS = [
  'move',
  'book',
  'mind',
  'sleep',
  'money',
  'create',
  'food',
  'connect',
] as const
export type GoalIcon = (typeof GOAL_ICONS)[number]

export const CHECKIN_STATUSES = ['win', 'partial', 'miss'] as const
export type CheckinStatus = (typeof CHECKIN_STATUSES)[number]

export type Profile = {
  id: string
  name: string
  locale: Locale
  createdAt: string
}

export type Revision = {
  title: string
  targetPerWeek: number
  tinyVersion: string
  ifThen: string
  replacedAt: string
  reason: string
}

export type Goal = {
  id: string
  title: string
  why: string
  icon: GoalIcon
  targetPerWeek: number
  tinyVersion: string
  ifThen: string
  attempt: number
  status: string
  revisions: Revision[]
  createdAt: string
  updatedAt: string
}

export type Diagnosis = {
  rootCause: string
  headline: string
  insight: string
  reframe: string
  newTitle: string
  newTargetPerWeek: number
  newTinyVersion: string
  newIfThen: string
  firstStep: string
  closingLine: string
  suggestedAction: 'adjust' | 'keep'
  changeNote: string
}

export type Checkin = {
  id: string
  goalId: string
  status: CheckinStatus
  note: string
  diagnosis: Diagnosis | null
  resolvedAction: 'adjusted' | 'kept' | null
  createdAt: string
}

export type AppState = {
  profile: Profile
  goals: Goal[]
  checkins: Checkin[]
}

export type GoalDraft = {
  title: string
  targetPerWeek: number
  tinyVersion: string
  ifThen: string
  coachNote: string
}

export type StarterKey = 'move' | 'read' | 'sleep' | 'save' | 'learn' | 'phone'
