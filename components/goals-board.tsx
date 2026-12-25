'use client'

import { Asterisk, Plus } from 'lucide-react'
import { GoalCard } from '@/components/goal-card'
import { InkButton } from '@/components/ui'
import { makeT } from '@/lib/i18n'
import { goalWeekStats } from '@/lib/progress'
import type { Checkin, Goal, Locale } from '@/lib/types'

export function GoalsBoard({
  goals,
  checkins,
  nowIso,
  locale,
  onAdd,
  onCheckin,
  onStuck,
}: {
  goals: Goal[]
  checkins: Checkin[]
  nowIso: string
  locale: Locale
  onAdd: () => void
  onCheckin: (goal: Goal) => void
  onStuck: (goal: Goal) => void
}) {
  const t = makeT(locale)

  return (
    <section className="mt-9 sm:mt-11" aria-labelledby="goals-heading">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2
            id="goals-heading"
            className="font-display text-[1.9rem] font-extrabold leading-none tracking-[-0.045em] text-foreground sm:text-[2.2rem]"
          >
            {t('goals.title')}
          </h2>
          {goals.length > 0 ? (
            <span
              aria-hidden="true"
              className="inline-flex size-7 -rotate-3 items-center justify-center rounded-full border-2 border-foreground bg-lime text-[13px] font-extrabold text-lime-foreground"
            >
              {goals.length}
            </span>
          ) : null}
        </div>
        <InkButton variant="card" onClick={onAdd}>
          <Plus className="size-4" strokeWidth={3} aria-hidden="true" />
          {t('goals.add')}
        </InkButton>
      </div>
      <p className="mt-2 text-pretty text-[14px] text-muted-foreground">{t('goals.sub')}</p>

      {goals.length === 0 ? (
        <div className="mt-5 rounded-[26px] border-2 border-dashed border-foreground/45 bg-card/70 px-5 py-10 text-center sm:px-8">
          <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl border-2 border-foreground bg-lime text-lime-foreground shadow-[3px_3px_0_0_var(--foreground)]">
            <Asterisk className="size-7 again-spin" strokeWidth={3} aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-[1.7rem] font-extrabold leading-none tracking-[-0.04em] text-foreground">
            {t('goals.emptyTitle')}
          </h3>
          <p className="mx-auto mt-2.5 max-w-[28rem] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">
            {t('goals.emptyBody')}
          </p>
          <InkButton className="mt-5" onClick={onAdd}>
            <Plus className="size-4" strokeWidth={3} aria-hidden="true" />
            {t('goals.emptyCta')}
          </InkButton>
        </div>
      ) : (
        <div className="mt-5 grid gap-5">
          {goals.map((goal, index) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              stats={goalWeekStats(goal, checkins, nowIso)}
              locale={locale}
              index={index}
              onCheckin={() => onCheckin(goal)}
              onStuck={() => onStuck(goal)}
            />
          ))}
        </div>
      )}
    </section>
  )
}
