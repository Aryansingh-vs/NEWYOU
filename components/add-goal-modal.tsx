'use client'

import { useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Asterisk, LoaderCircle, Sparkles, X } from 'lucide-react'
import { GOAL_ICON_MAP, GoalIconTile } from '@/components/goal-icon'
import { InkButton, Modal } from '@/components/ui'
import { makeT } from '@/lib/i18n'
import { GOAL_ICONS, type AppState, type GoalDraft, type GoalIcon, type Locale } from '@/lib/types'
import { cn } from '@/lib/utils'

type Stage = 'compose' | 'drafting' | 'draft'

export function AddGoalModal({
  open,
  onClose,
  locale,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  locale: Locale
  onCreated: (state: AppState) => void | Promise<void>
}) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="add-goal-title" className="max-w-2xl">
      {open ? <AddGoalFlow locale={locale} onClose={onClose} onCreated={onCreated} /> : null}
    </Modal>
  )
}

function AddGoalFlow({
  locale,
  onClose,
  onCreated,
}: {
  locale: Locale
  onClose: () => void
  onCreated: (state: AppState) => void | Promise<void>
}) {
  const t = makeT(locale)
  const [stage, setStage] = useState<Stage>('compose')
  const [title, setTitle] = useState('')
  const [why, setWhy] = useState('')
  const [target, setTarget] = useState(3)
  const [icon, setIcon] = useState<GoalIcon>('move')
  const [draft, setDraft] = useState<GoalDraft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const busy = stage === 'drafting' || saving

  const eyebrow =
    stage === 'draft' ? t('add.draftEyebrow') : stage === 'drafting' ? t('add.eyebrow') : t('add.eyebrow')
  const heading =
    stage === 'draft'
      ? t('add.draftTitle')
      : stage === 'drafting'
        ? t('add.drafting')
        : t('add.title')
  const subheading =
    stage === 'draft' ? null : stage === 'drafting' ? t('add.draftingSub') : t('add.sub')

  function goBack() {
    if (busy) return
    setError(null)
    setStage('compose')
    requestAnimationFrame(() => {
      if (scrollRef.current) scrollRef.current.scrollTop = 0
    })
  }

  async function handleDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (stage !== 'compose') return
    const cleanTitle = title.trim()
    const cleanWhy = why.trim()
    if (cleanTitle.length < 2 || cleanWhy.length < 2) {
      setError(t('add.validation'))
      return
    }
    setError(null)
    setStage('drafting')
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    try {
      const response = await fetch('/api/goals/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: cleanTitle, why: cleanWhy, targetPerWeek: target, icon }),
      })
      if (!response.ok) throw new Error('draft failed')
      const data = (await response.json()) as { draft: GoalDraft }
      setDraft(data.draft)
      setStage('draft')
    } catch {
      setStage('compose')
      setError(t('add.error'))
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (stage !== 'draft' || !draft || saving) return
    const cleanDraft = {
      ...draft,
      title: draft.title.trim(),
      tinyVersion: draft.tinyVersion.trim(),
      ifThen: draft.ifThen.trim(),
    }
    if (cleanDraft.title.length < 2 || cleanDraft.tinyVersion.length < 2 || cleanDraft.ifThen.length < 2) {
      setError(t('add.validation'))
      return
    }
    setError(null)
    setSaving(true)
    try {
      const response = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: cleanDraft.title,
          why: why.trim(),
          icon,
          targetPerWeek: cleanDraft.targetPerWeek,
          tinyVersion: cleanDraft.tinyVersion,
          ifThen: cleanDraft.ifThen,
        }),
      })
      if (!response.ok) throw new Error('save failed')
      const data = (await response.json()) as { state: AppState }
      await onCreated(data.state)
    } catch {
      setSaving(false)
      setError(t('ob.error'))
    }
  }

  return (
    <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
      <header className="relative flex items-start justify-between gap-4 border-b-2 border-foreground bg-secondary px-5 py-4 sm:px-7 sm:py-5">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase leading-none tracking-[0.18em] text-secondary-foreground/75">
            {eyebrow}
          </p>
          <h2
            id="add-goal-title"
            className="mt-2 text-balance font-display text-[1.65rem] font-extrabold leading-[1.02] tracking-[-0.04em] text-secondary-foreground sm:text-[2rem]"
          >
            {heading}
          </h2>
          {subheading ? (
            <p className="mt-1.5 max-w-[30rem] text-pretty text-[13.5px] leading-snug text-secondary-foreground/75">
              {subheading}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label={t('add.closeAria')}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-card text-foreground transition-colors hover:bg-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-secondary disabled:opacity-50"
        >
          <X className="size-4" strokeWidth={2.6} aria-hidden="true" />
        </button>
      </header>

      {stage === 'drafting' ? (
        <div
          ref={scrollRef}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-6 sm:px-7"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl border-2 border-foreground bg-lime text-lime-foreground">
              <Asterisk className="size-6 again-spin" strokeWidth={3} aria-hidden="true" />
            </span>
            <span className="text-[14px] font-semibold text-muted-foreground">
              {t('add.drafting')}
            </span>
          </div>
          <div className="flex animate-pulse flex-col gap-3" aria-hidden="true">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="rounded-2xl border-2 border-foreground/15 bg-background p-4"
              >
                <div className="h-3 w-24 rounded-full bg-foreground/10" />
                <div className="mt-3 h-4 w-11/12 rounded-full bg-foreground/10" />
                <div className="mt-2 h-4 w-2/3 rounded-full bg-foreground/10" />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {stage === 'compose' ? (
        <form onSubmit={handleDraft} className="flex min-h-0 flex-1 flex-col" noValidate>
          <div
            ref={scrollRef}
            className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"
          >
            <div>
              <label htmlFor="goal-title" className="mb-1.5 block text-[13px] font-bold text-foreground">
                {t('add.goalLabel')}
              </label>
              <input
                id="goal-title"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value)
                  if (error) setError(null)
                }}
                placeholder={t('add.goalPlaceholder')}
                maxLength={80}
                autoFocus
                className="h-12 w-full rounded-xl border-2 border-foreground bg-background px-3.5 text-[15px] font-medium text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              />
            </div>

            <div>
              <label htmlFor="goal-why" className="mb-1.5 block text-[13px] font-bold text-foreground">
                {t('add.whyLabel')}
              </label>
              <textarea
                id="goal-why"
                value={why}
                onChange={(event) => {
                  setWhy(event.target.value)
                  if (error) setError(null)
                }}
                placeholder={t('add.whyPlaceholder')}
                maxLength={240}
                rows={2}
                className="min-h-[88px] w-full resize-none rounded-xl border-2 border-foreground bg-background px-3.5 py-3 text-[15px] font-medium leading-relaxed text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              />
            </div>

            <fieldset>
              <div className="mb-2 flex items-center justify-between gap-2">
                <legend className="text-[13px] font-bold text-foreground">{t('add.freqLabel')}</legend>
                <span className="font-display text-[15px] font-bold text-primary">
                  {t('goal.perWeek', { n: target })}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((value) => {
                  const active = target === value
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      aria-label={t('goal.perWeek', { n: value })}
                      onClick={() => setTarget(value)}
                      className={cn(
                        'h-11 rounded-xl border-2 border-foreground font-display text-[1.05rem] font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                        active
                          ? '-translate-y-0.5 bg-primary text-primary-foreground shadow-[2px_2px_0_0_var(--foreground)]'
                          : 'bg-background text-foreground hover:bg-secondary',
                      )}
                    >
                      {value}
                    </button>
                  )
                })}
              </div>
              <p className="mt-2 text-[12px] leading-snug text-muted-foreground">{t('add.freqHint')}</p>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-[13px] font-bold text-foreground">{t('add.iconLabel')}</legend>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                {GOAL_ICONS.map((option) => {
                  const active = icon === option
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setIcon(option)}
                      className={cn(
                        'flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border-2 px-1 pb-2 pt-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                        active
                          ? '-translate-y-0.5 border-foreground bg-lime shadow-[2px_2px_0_0_var(--foreground)]'
                          : 'border-transparent hover:border-foreground/25 hover:bg-background',
                      )}
                    >
                      <GoalIconTile icon={option} size="sm" />
                      <span className="max-w-full break-words text-center text-[10px] font-bold leading-tight text-foreground">
                        {t(GOAL_ICON_MAP[option].key)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            {error ? (
              <p
                role="alert"
                className="rounded-xl border-2 border-foreground bg-accent px-3 py-2 text-[13px] font-semibold text-accent-foreground"
              >
                {error}
              </p>
            ) : null}
          </div>

          <footer className="flex justify-end border-t-2 border-foreground bg-card px-5 py-4 sm:px-7">
            <InkButton type="submit" className="w-full sm:w-auto">
              <Sparkles className="size-4" aria-hidden="true" />
              {t('add.draftCta')}
            </InkButton>
          </footer>
        </form>
      ) : null}

      {stage === 'draft' && draft ? (
        <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col" noValidate>
          <div
            ref={scrollRef}
            className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"
          >
            <div className="flex items-start gap-3 rounded-2xl border-2 border-foreground bg-secondary p-3.5">
              <span
                aria-hidden="true"
                className="inline-flex size-9 shrink-0 -rotate-2 items-center justify-center rounded-xl border-2 border-foreground bg-primary font-display text-[1.1rem] font-extrabold text-primary-foreground"
              >
                J
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase leading-none tracking-[0.16em] text-foreground/65">
                  {t('chat.name')}
                </p>
                <p className="mt-1.5 text-pretty text-[14px] leading-relaxed text-foreground">
                  {draft.coachNote}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="draft-title" className="mb-1.5 block text-[13px] font-bold text-foreground">
                {t('add.goalLabel')}
              </label>
              <input
                id="draft-title"
                value={draft.title}
                onChange={(event) => {
                  setDraft({ ...draft, title: event.target.value })
                  if (error) setError(null)
                }}
                maxLength={80}
                className="h-12 w-full rounded-xl border-2 border-foreground bg-background px-3.5 text-[15px] font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              />
            </div>

            <fieldset>
              <div className="mb-2 flex items-center justify-between gap-2">
                <legend className="text-[13px] font-bold text-foreground">{t('add.freqLabel')}</legend>
                <span className="font-display text-[15px] font-bold text-primary">
                  {t('goal.perWeek', { n: draft.targetPerWeek })}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((value) => {
                  const active = draft.targetPerWeek === value
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      aria-label={t('goal.perWeek', { n: value })}
                      onClick={() => setDraft({ ...draft, targetPerWeek: value })}
                      className={cn(
                        'h-11 rounded-xl border-2 border-foreground font-display text-[1.05rem] font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                        active
                          ? '-translate-y-0.5 bg-primary text-primary-foreground shadow-[2px_2px_0_0_var(--foreground)]'
                          : 'bg-background text-foreground hover:bg-secondary',
                      )}
                    >
                      {value}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="draft-tiny" className="mb-1.5 block text-[13px] font-bold text-foreground">
                {t('goal.tinyLabel')}
              </label>
              <textarea
                id="draft-tiny"
                value={draft.tinyVersion}
                onChange={(event) => setDraft({ ...draft, tinyVersion: event.target.value })}
                maxLength={200}
                rows={2}
                className="min-h-[80px] w-full resize-none rounded-xl border-2 border-foreground bg-background px-3.5 py-3 text-[15px] font-medium leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              />
            </div>

            <div>
              <label htmlFor="draft-if" className="mb-1.5 block text-[13px] font-bold text-foreground">
                {t('goal.planLabel')}
              </label>
              <textarea
                id="draft-if"
                value={draft.ifThen}
                onChange={(event) => setDraft({ ...draft, ifThen: event.target.value })}
                maxLength={240}
                rows={2}
                className="min-h-[80px] w-full resize-none rounded-xl border-2 border-foreground bg-background px-3.5 py-3 text-[15px] font-medium leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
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

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-foreground bg-card px-5 py-4 sm:px-7">
            <InkButton variant="ghost" onClick={goBack} disabled={saving}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t('add.back')}
            </InkButton>
            <InkButton type="submit" disabled={saving}>
              {saving ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="size-4" aria-hidden="true" />
              )}
              {saving ? t('add.saving') : t('add.save')}
            </InkButton>
          </footer>
        </form>
      ) : null}
    </div>
  )
}
