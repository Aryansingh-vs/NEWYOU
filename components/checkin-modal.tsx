'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Asterisk,
  Check,
  CircleCheck,
  CircleDot,
  CloudRain,
  LoaderCircle,
  MessageCircle,
  X,
  type LucideIcon,
} from 'lucide-react'
import { InkButton, Modal } from '@/components/ui'
import { makeT, type TranslationKey } from '@/lib/i18n'
import type { AppState, Checkin, CheckinStatus, Diagnosis, Goal, Locale } from '@/lib/types'
import { cn } from '@/lib/utils'

type Stage = 'choose' | 'loading' | 'result' | 'applying' | 'done-adjusted' | 'done-kept'

const OPTIONS: Array<{
  value: CheckinStatus
  icon: LucideIcon
  label: TranslationKey
  hint: TranslationKey
  active: string
  tone: string
}> = [
  {
    value: 'win',
    icon: CircleCheck,
    label: 'status.win',
    hint: 'ci.winHint',
    active: 'border-foreground bg-lime text-lime-foreground shadow-[3px_3px_0_0_var(--foreground)] -translate-y-0.5',
    tone: 'bg-lime',
  },
  {
    value: 'partial',
    icon: CircleDot,
    label: 'status.partial',
    hint: 'ci.partialHint',
    active: 'border-foreground bg-secondary text-secondary-foreground shadow-[3px_3px_0_0_var(--foreground)] -translate-y-0.5',
    tone: 'bg-secondary',
  },
  {
    value: 'miss',
    icon: CloudRain,
    label: 'status.miss',
    hint: 'ci.missHint',
    active: 'border-foreground bg-accent text-accent-foreground shadow-[3px_3px_0_0_var(--foreground)] -translate-y-0.5',
    tone: 'bg-accent',
  },
]

export function CheckinModal({
  open,
  goal,
  locale,
  onClose,
  onResolved,
}: {
  open: boolean
  goal: Goal | null
  locale: Locale
  onClose: () => void
  onResolved: (state: AppState) => void | Promise<void>
}) {
  const [locked, setLocked] = useState(false)

  return (
    <Modal
      open={open && Boolean(goal)}
      onClose={() => {
        if (!locked) onClose()
      }}
      labelledBy="checkin-title"
      className="max-w-2xl"
    >
      {open && goal ? (
        <CheckinFlow
          key={goal.id}
          goal={goal}
          locale={locale}
          onClose={onClose}
          onResolved={onResolved}
          onLockChange={setLocked}
        />
      ) : null}
    </Modal>
  )
}

function CheckinFlow({
  goal,
  locale,
  onClose,
  onResolved,
  onLockChange,
}: {
  goal: Goal
  locale: Locale
  onClose: () => void
  onResolved: (state: AppState) => void | Promise<void>
  onLockChange: (locked: boolean) => void
}) {
  const t = makeT(locale)
  const [stage, setStage] = useState<Stage>('choose')
  const [status, setStatus] = useState<CheckinStatus | null>(null)
  const [note, setNote] = useState('')
  const [checkin, setCheckin] = useState<Checkin | null>(null)
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null)
  const [appliedAttempt, setAppliedAttempt] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const locked = stage === 'loading' || stage === 'applying'

  useEffect(() => {
    onLockChange(locked)
    return () => onLockChange(false)
  }, [locked, onLockChange])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [stage])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!status || stage !== 'choose') return
    setError(null)
    setStage('loading')
    try {
      const response = await fetch(`/api/goals/${goal.id}/checkins`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, note: note.trim() }),
      })
      if (!response.ok) throw new Error('check-in failed')
      const data = (await response.json()) as { checkin: Checkin; diagnosis: Diagnosis }
      setCheckin(data.checkin)
      setDiagnosis(data.diagnosis)
      setStage('result')
    } catch {
      setStage('choose')
      setError(t('ci.error'))
    }
  }

  async function resolve(action: 'adjusted' | 'kept') {
    if (!checkin) return
    setError(null)
    setStage('applying')
    try {
      const response = await fetch(`/api/checkins/${checkin.id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      if (!response.ok) throw new Error('resolve failed')
      const data = (await response.json()) as { state: AppState }
      if (action === 'adjusted') setAppliedAttempt(goal.attempt + 1)
      await onResolved(data.state)
      setStage(action === 'adjusted' ? 'done-adjusted' : 'done-kept')
    } catch {
      setStage('result')
      setError(t('ci.error'))
    }
  }

  const canAdjust = Boolean(diagnosis && diagnosis.suggestedAction === 'adjust')

  const headerEyebrow = stage === 'result' ? t('ci.resultEyebrow') : t('ci.eyebrow')
  const headerTitle =
    stage === 'choose'
      ? t('ci.title', { goal: goal.title })
      : stage === 'loading'
        ? t('ci.thinking')
        : stage === 'result' && diagnosis
          ? diagnosis.headline
          : stage === 'applying'
            ? t('ci.applying')
            : null
  const headerSub = stage === 'choose' ? t('ci.sub') : stage === 'loading' ? t('ci.thinkingSub') : null
  const srTitle =
    stage === 'done-adjusted'
      ? t('ci.done.title')
      : stage === 'done-kept'
        ? t('ci.doneKept.title')
        : t('ci.eyebrow')
  const done = stage === 'done-adjusted' || stage === 'done-kept'

  return (
    <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
      <header
        className={cn(
          'relative flex items-start justify-between gap-4 border-b-2 border-foreground px-5 py-4 sm:px-7 sm:py-5',
          done ? 'bg-lime text-lime-foreground' : 'bg-secondary text-secondary-foreground',
        )}
      >
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase leading-none tracking-[0.18em] opacity-70">
            {headerEyebrow}
          </p>
          {headerTitle ? (
            <h2
              id="checkin-title"
              className="mt-2 text-balance font-display text-[1.55rem] font-extrabold leading-[1.04] tracking-[-0.04em] sm:text-[1.9rem]"
            >
              {headerTitle}
            </h2>
          ) : (
            <h2 id="checkin-title" className="sr-only">
              {srTitle}
            </h2>
          )}
          {headerSub ? (
            <p className="mt-1.5 text-[13px] leading-snug opacity-75">{headerSub}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={locked}
          aria-label={t('ci.closeAria')}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-card text-foreground transition-colors hover:bg-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-secondary disabled:opacity-50"
        >
          <X className="size-4" strokeWidth={2.6} aria-hidden="true" />
        </button>
      </header>

      {stage === 'choose' ? (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
          <div
            ref={scrollRef}
            className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"
          >
            <fieldset>
              <legend className="sr-only">{t('ci.eyebrow')}</legend>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {OPTIONS.map((option) => {
                  const active = status === option.value
                  const Icon = option.icon
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setStatus(option.value)
                        if (error) setError(null)
                      }}
                      className={cn(
                        'flex flex-col items-start gap-2 rounded-2xl border-2 p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                        active
                          ? option.active
                          : 'border-foreground/25 bg-background text-foreground hover:border-foreground/70 hover:bg-card',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'inline-flex size-10 items-center justify-center rounded-xl border-2 border-foreground text-foreground',
                          active ? 'bg-card' : option.tone,
                        )}
                      >
                        <Icon className="size-5" strokeWidth={2.3} />
                      </span>
                      <span className="font-display text-[1.15rem] font-bold leading-tight tracking-[-0.02em]">
                        {t(option.label)}
                      </span>
                      <span className="text-[12px] leading-snug opacity-70">{t(option.hint)}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="checkin-note" className="mb-1.5 block text-[13px] font-bold text-foreground">
                {t('ci.noteLabel')}{' '}
                <span className="font-medium text-muted-foreground">({t('ci.optional')})</span>
              </label>
              <textarea
                id="checkin-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={t('ci.notePlaceholder')}
                maxLength={600}
                rows={3}
                className="min-h-[96px] w-full resize-none rounded-xl border-2 border-foreground bg-background px-3.5 py-3 text-[15px] font-medium leading-relaxed text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              />
            </div>

            {error ? (
              <p
                role="alert"
                className="rounded-xl border-2 border-foreground bg-accent px-3 py-2 text-[13px] font-semibold text-accent-foreground"
              >
                {error}
              </p>
            ) : null}
          </div>

          <footer className="border-t-2 border-foreground bg-card px-5 py-4 sm:px-7">
            <InkButton type="submit" disabled={!status} className="w-full">
              <MessageCircle className="size-4" aria-hidden="true" />
              {t('ci.submit')}
            </InkButton>
          </footer>
        </form>
      ) : null}

      {stage === 'loading' ? (
        <div
          ref={scrollRef}
          role="status"
          aria-live="polite"
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-6 sm:px-7"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl border-2 border-foreground bg-lime text-lime-foreground">
              <Asterisk className="size-6 again-spin" strokeWidth={3} aria-hidden="true" />
            </span>
            <span className="text-[14px] font-semibold text-muted-foreground">{t('ci.thinking')}</span>
          </div>
          <div className="flex animate-pulse flex-col gap-3" aria-hidden="true">
            {[0, 1, 2].map((row) => (
              <div key={row} className="rounded-2xl border-2 border-foreground/15 bg-background p-4">
                <div className="h-3 w-24 rounded-full bg-foreground/10" />
                <div className="mt-3 h-4 w-11/12 rounded-full bg-foreground/10" />
                <div className="mt-2 h-4 w-2/3 rounded-full bg-foreground/10" />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {stage === 'result' && diagnosis ? (
        <>
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
            <div className="flex flex-col gap-4">
              <p className="text-pretty text-[15px] leading-relaxed text-foreground">{diagnosis.insight}</p>

              <div className="rounded-2xl border-2 border-foreground bg-secondary p-4">
                <p className="text-[10px] font-bold uppercase leading-none tracking-[0.16em] text-foreground/65">
                  {t('ci.reasonLabel')}
                </p>
                <div className="mt-2.5">
                  <span className="inline-block -rotate-1 rounded-xl border-2 border-foreground bg-accent px-3 py-1.5 font-display text-[1.25rem] font-extrabold leading-none tracking-[-0.02em] text-accent-foreground shadow-[2px_2px_0_0_var(--foreground)]">
                    {diagnosis.rootCause}
                  </span>
                </div>
              </div>

              <p className="text-pretty font-display text-[1.2rem] font-medium leading-[1.28] tracking-[-0.02em] text-foreground">
                {diagnosis.reframe}
              </p>

              {canAdjust ? (
                <section
                  aria-labelledby="checkin-tweak"
                  className="rounded-2xl border-2 border-foreground bg-background p-3.5 sm:p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3
                      id="checkin-tweak"
                      className="font-display text-[1.2rem] font-bold leading-none tracking-[-0.02em] text-foreground"
                    >
                      {t('ci.tweakLabel')}
                    </h3>
                    <span className="inline-flex items-center rounded-full border-2 border-foreground bg-lime px-2.5 py-1 text-[10px] font-extrabold uppercase leading-none tracking-[0.07em] text-lime-foreground">
                      {diagnosis.changeNote}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border-2 border-dashed border-foreground/40 p-3">
                      <p className="text-[10px] font-bold uppercase leading-none tracking-[0.14em] text-muted-foreground">
                        {t('ci.before')}
                      </p>
                      <p className="mt-1.5 text-pretty font-display text-[1.05rem] font-bold leading-tight tracking-[-0.02em] text-foreground">
                        {goal.title}
                      </p>
                      <p className="mt-1 text-[13px] font-bold text-muted-foreground">
                        {t('goal.perWeek', { n: goal.targetPerWeek })}
                      </p>
                      <p className="mt-2 text-[13px] leading-snug text-muted-foreground">
                        {goal.tinyVersion}
                      </p>
                    </div>

                    <div className="rounded-xl border-2 border-foreground bg-lime p-3 text-lime-foreground shadow-[2px_2px_0_0_var(--foreground)]">
                      <p className="text-[10px] font-bold uppercase leading-none tracking-[0.14em] text-lime-foreground/70">
                        {t('ci.after')}
                      </p>
                      <p className="mt-1.5 text-pretty font-display text-[1.05rem] font-bold leading-tight tracking-[-0.02em]">
                        {diagnosis.newTitle}
                      </p>
                      <p className="mt-1 text-[13px] font-bold">
                        {t('goal.perWeek', { n: diagnosis.newTargetPerWeek })}
                      </p>
                      <p className="mt-2 text-[13px] leading-snug">{diagnosis.newTinyVersion}</p>
                      <div className="mt-2.5 border-t-2 border-dashed border-foreground/25 pt-2">
                        <p className="text-[10px] font-bold uppercase leading-none tracking-[0.12em] text-foreground/60">
                          {t('goal.planLabel')}
                        </p>
                        <p className="mt-1 text-[13px] leading-snug">{diagnosis.newIfThen}</p>
                      </div>
                    </div>
                  </div>
                </section>
              ) : null}

              <div className="flex items-start gap-3 rounded-2xl border-2 border-foreground bg-card p-3.5 shadow-[2px_2px_0_0_var(--foreground)]">
                <span
                  aria-hidden="true"
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-foreground bg-primary text-primary-foreground"
                >
                  <ArrowRight className="size-4" strokeWidth={2.6} />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase leading-none tracking-[0.14em] text-muted-foreground">
                    {t('ci.firstStep')}
                  </p>
                  <p className="mt-1.5 text-pretty text-[14.5px] font-semibold leading-snug text-foreground">
                    {diagnosis.firstStep}
                  </p>
                </div>
              </div>

              <p className="text-pretty text-right text-[14px] leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">{diagnosis.closingLine}</span>{' '}
                <span className="whitespace-nowrap">— {t('chat.name')}</span>
              </p>

              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border-2 border-foreground bg-accent px-3 py-2 text-[13px] font-semibold text-accent-foreground"
                >
                  {error}
                </p>
              ) : null}
            </div>
          </div>

          <footer className="flex flex-col-reverse gap-2 border-t-2 border-foreground bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            {canAdjust ? (
              <>
                <InkButton variant="card" onClick={() => resolve('kept')}>
                  {t('ci.keep')}
                </InkButton>
                <InkButton onClick={() => resolve('adjusted')}>
                  {status === 'win'
                    ? t('ci.acceptStretch')
                    : t('ci.accept', { n: goal.attempt + 1 })}
                </InkButton>
              </>
            ) : (
              <InkButton className="w-full" onClick={() => resolve('kept')}>
                {t('ci.keep')}
              </InkButton>
            )}
          </footer>
        </>
      ) : null}

      {stage === 'applying' ? (
        <div
          ref={scrollRef}
          role="status"
          aria-live="polite"
          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-6 py-14 text-center"
        >
          <LoaderCircle className="size-8 animate-spin text-primary" aria-hidden="true" />
          <p className="font-display text-[1.5rem] font-extrabold tracking-[-0.03em] text-foreground">
            {t('ci.applying')}
          </p>
        </div>
      ) : null}

      {stage === 'done-adjusted' ? (
        <>
          <div
            ref={scrollRef}
            className="flex min-h-0 flex-1 flex-col items-center gap-4 overflow-y-auto px-5 py-7 text-center sm:px-7"
          >
            <div
              aria-hidden="true"
              className="inline-flex size-24 -rotate-3 items-center justify-center rounded-full border-2 border-foreground bg-lime text-lime-foreground shadow-[4px_4px_0_0_var(--foreground)]"
            >
              <span className="font-display text-[2.4rem] font-extrabold leading-none tracking-[-0.05em]">
                {appliedAttempt}
              </span>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase leading-none tracking-[0.18em] text-muted-foreground">
                {t('ci.done.attempt', { n: appliedAttempt ?? goal.attempt + 1 })}
              </p>
              <h3 className="mt-2.5 font-display text-[2.4rem] font-extrabold leading-[0.95] tracking-[-0.05em] text-foreground">
                {t('ci.done.title')}
              </h3>
              <p className="mx-auto mt-2.5 max-w-sm text-pretty text-[14.5px] leading-relaxed text-muted-foreground">
                {t('ci.done.body')}
              </p>
            </div>
            {diagnosis ? (
              <div className="w-full max-w-sm rounded-2xl border-2 border-foreground bg-card p-3.5 text-left shadow-[3px_3px_0_0_var(--foreground)]">
                <p className="text-pretty font-display text-[1.1rem] font-bold leading-tight tracking-[-0.02em] text-foreground">
                  {diagnosis.newTitle}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full border-2 border-foreground bg-lime px-2.5 py-1 text-[10.5px] font-extrabold uppercase leading-none tracking-[0.07em] text-lime-foreground">
                    {t('goal.perWeek', { n: diagnosis.newTargetPerWeek })}
                  </span>
                  <span className="text-[12px] font-semibold text-muted-foreground">
                    {t('goal.attempt', { n: appliedAttempt ?? goal.attempt + 1 })}
                  </span>
                </div>
                <p className="mt-2.5 text-[13.5px] leading-snug text-foreground">
                  {diagnosis.newTinyVersion}
                </p>
              </div>
            ) : null}
          </div>
          <footer className="border-t-2 border-foreground bg-card px-5 py-4 sm:px-7">
            <InkButton onClick={onClose} className="w-full">
              {t('ci.back')}
              <ArrowRight className="size-4" aria-hidden="true" />
            </InkButton>
          </footer>
        </>
      ) : null}

      {stage === 'done-kept' ? (
        <>
          <div
            ref={scrollRef}
            className="flex min-h-0 flex-1 flex-col items-center gap-4 overflow-y-auto px-5 py-10 text-center sm:px-7"
          >
            <span
              aria-hidden="true"
              className="inline-flex size-16 items-center justify-center rounded-2xl border-2 border-foreground bg-lime text-lime-foreground shadow-[3px_3px_0_0_var(--foreground)]"
            >
              <Check className="size-8" strokeWidth={3} />
            </span>
            <h3 className="text-balance font-display text-[2.1rem] font-extrabold leading-[0.98] tracking-[-0.045em] text-foreground">
              {t('ci.doneKept.title')}
            </h3>
            <p className="max-w-sm text-pretty text-[14.5px] leading-relaxed text-muted-foreground">
              {t('ci.doneKept.body')}
            </p>
          </div>
          <footer className="border-t-2 border-foreground bg-card px-5 py-4 sm:px-7">
            <InkButton onClick={onClose} className="w-full">
              {t('ci.back')}
              <ArrowRight className="size-4" aria-hidden="true" />
            </InkButton>
          </footer>
        </>
      ) : null}
    </div>
  )
}
