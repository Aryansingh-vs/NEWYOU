'use client'

import { Check, ClipboardCheck, CornerDownRight, MessageCircle, Minus, Sparkles, X } from 'lucide-react'
import { GoalIconTile } from '@/components/goal-icon'
import { InkButton } from '@/components/ui'
import { localeTag, makeT } from '@/lib/i18n'
import type { GoalWeekStats } from '@/lib/progress'
import type { CheckinStatus, Goal, Locale } from '@/lib/types'
import { cn } from '@/lib/utils'

const STATUS_STYLES: Record<CheckinStatus, string> = {
  win: 'border-foreground bg-lime text-lime-foreground',
  partial: 'border-foreground bg-secondary text-secondary-foreground',
  miss: 'border-foreground bg-accent text-accent-foreground',
}

function StatusGlyph({ status }: { status: CheckinStatus | 'none' }) {
  if (status === 'win') return <Check className="size-4" strokeWidth={3} aria-hidden="true" />
  if (status === 'partial') return <Minus className="size-4" strokeWidth={3} aria-hidden="true" />
  if (status === 'miss') return <X className="size-4" strokeWidth={3} aria-hidden="true" />
  return null
}

export function GoalCard({
  goal,
  stats,
  locale,
  index,
  onCheckin,
  onStuck,
}: {
  goal: Goal
  stats: GoalWeekStats
  locale: Locale
  index: number
  onCheckin: () => void
  onStuck: () => void
}) {
  const t = makeT(locale)
  const weekdayFmt = new Intl.DateTimeFormat(localeTag(locale), {
    weekday: 'short',
    timeZone: 'UTC',
  })
  const version = goal.revisions.length + 1

  return (
    <article
      className="again-reveal rounded-[26px] border-2 border-foreground bg-card p-4 text-card-foreground shadow-[5px_5px_0_0_var(--foreground)] sm:p-5"
      style={{ animationDelay: `${Math.min(index, 4) * 70}ms` }}
    >
      <div className="flex items-start gap-3">
        <GoalIconTile icon={goal.icon} size="md" className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center rounded-full border-2 border-foreground bg-lime px-2.5 py-1 text-[10px] font-extrabold uppercase leading-none tracking-[0.1em] text-lime-foreground">
              {t('goal.attempt', { n: goal.attempt })}
            </span>
            {version > 1 ? (
              <span className="text-[10px] font-bold uppercase leading-none tracking-[0.14em] text-muted-foreground">
                {t('goal.version', { n: version })}
              </span>
            ) : null}
          </div>
          <h3 className="mt-2 text-balance font-display text-[1.6rem] font-bold leading-[1.02] tracking-[-0.035em] text-foreground sm:text-[1.7rem]">
            {goal.title}
          </h3>
        </div>
      </div>

      <p className="mt-2.5 text-pretty text-[14px] leading-snug text-muted-foreground">
        {goal.why}
      </p>

      <div className="mt-4 rounded-2xl border-2 border-foreground/15 bg-background/65 p-3 sm:p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase leading-none tracking-[0.16em] text-muted-foreground">
            {t('goal.thisWeek')}
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full border-2 border-foreground px-2 py-0.5 text-[10px] font-extrabold uppercase leading-none tracking-[0.08em]',
              stats.onTrack ? 'bg-lime text-lime-foreground' : 'bg-card text-foreground',
            )}
          >
            {stats.onTrack ? <Check className="size-3" strokeWidth={3} aria-hidden="true" /> : null}
            {t(stats.onTrack ? 'goal.onTrack' : 'goal.roomToMove')}
          </span>
        </div>

        <div className="mt-2.5 flex items-baseline gap-1.5">
          <span
            aria-hidden="true"
            className="font-display text-[2.1rem] font-extrabold leading-none tracking-[-0.05em] text-foreground"
          >
            {stats.progress}
          </span>
          <span
            aria-hidden="true"
            className="font-display text-[1.05rem] font-bold leading-none text-muted-foreground"
          >
            / {stats.target}
          </span>
          <span className="ml-auto text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
            {t('goal.perWeek', { n: stats.target })}
          </span>
          <span className="sr-only">
            {t('goal.progressOf', { done: stats.progress, target: stats.target })}
          </span>
        </div>

        <div
          role="group"
          aria-label={t('goal.daysLabel')}
          className="mt-3 grid grid-cols-7 gap-1.5"
        >
          {stats.days.map((day) => {
            const weekday = weekdayFmt.format(new Date(`${day.key}T00:00:00.000Z`))
            const statusLabel = t(`status.${day.dominant}`)
            const ariaLabel = `${weekday}: ${statusLabel}${day.isToday ? ` (${t('status.today')})` : ''}`
            return (
              <div key={day.key} className="flex min-w-0 flex-col items-center gap-1">
                <span
                  className={cn(
                    'text-[9.5px] font-bold uppercase leading-none tracking-[0.06em]',
                    day.isToday ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {weekday}
                </span>
                <span
                  role="img"
                  aria-label={ariaLabel}
                  className={cn(
                    'flex h-8 w-full items-center justify-center rounded-[9px] border-2',
                    day.dominant === 'none'
                      ? day.isFuture
                        ? 'border-dashed border-foreground/20 bg-background/40'
                        : 'border-foreground/25 bg-background/70'
                      : STATUS_STYLES[day.dominant],
                    day.isToday && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
                  )}
                >
                  <StatusGlyph status={day.dominant} />
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-2xl border-2 border-foreground bg-secondary p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase leading-none tracking-[0.14em] text-foreground">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t('goal.tinyLabel')}
          </p>
          <p className="mt-1.5 text-pretty text-[14px] font-medium leading-snug text-foreground">
            {goal.tinyVersion}
          </p>
        </div>
        <div className="rounded-2xl border-2 border-dashed border-foreground/45 bg-background/70 p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase leading-none tracking-[0.14em] text-muted-foreground">
            <CornerDownRight className="size-3.5" aria-hidden="true" />
            {t('goal.planLabel')}
          </p>
          <p className="mt-1.5 text-pretty text-[14px] leading-snug text-foreground">
            {goal.ifThen}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <InkButton onClick={onCheckin}>
          <ClipboardCheck className="size-4" aria-hidden="true" />
          {t('goal.checkin')}
        </InkButton>
        <InkButton
          variant="ghost"
          onClick={onStuck}
          className="text-[13px] underline decoration-accent decoration-2 underline-offset-4 hover:border-transparent hover:no-underline"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          {t('goal.stuck')}
        </InkButton>
      </div>
    </article>
  )
}
