'use client'

import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, CircleSlash2, LoaderCircle, RefreshCcw, SlidersHorizontal } from 'lucide-react'
import { Brand } from '@/components/brand'
import { GoalIconTile } from '@/components/goal-icon'
import { Eyebrow } from '@/components/ui'
import { LOCALE_OPTIONS, makeT } from '@/lib/i18n'
import type { AppState, GoalIcon, Locale, StarterKey } from '@/lib/types'
import { cn } from '@/lib/utils'

const STARTERS: Array<{ key: StarterKey; icon: GoalIcon }> = [
  { key: 'move', icon: 'move' },
  { key: 'read', icon: 'book' },
  { key: 'sleep', icon: 'sleep' },
  { key: 'save', icon: 'money' },
  { key: 'learn', icon: 'mind' },
  { key: 'phone', icon: 'connect' },
]

const POINTS = [
  { icon: CircleSlash2, title: 'ob.point1', sub: 'ob.point1sub', tone: 'bg-lime' },
  { icon: SlidersHorizontal, title: 'ob.point2', sub: 'ob.point2sub', tone: 'bg-secondary' },
  { icon: RefreshCcw, title: 'ob.point3', sub: 'ob.point3sub', tone: 'bg-accent' },
] as const

export function Onboarding({
  initialLocale,
  onReady,
}: {
  initialLocale: Locale
  onReady: (state: AppState) => void
}) {
  const [locale, setLocale] = useState<Locale>(initialLocale)
  const [name, setName] = useState('')
  const [starter, setStarter] = useState<StarterKey | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const t = makeT(locale)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const cleanName = name.trim()
    if (!cleanName) {
      setError(t('ob.nameError'))
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const starterMeta = STARTERS.find((item) => item.key === starter)
      const response = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          locale,
          starter: starterMeta
            ? {
                title: t(`ob.starters.${starterMeta.key}`),
                why: t(`ob.whys.${starterMeta.key}`),
                icon: starterMeta.icon,
              }
            : null,
        }),
      })
      if (!response.ok) throw new Error('request failed')
      const data = (await response.json()) as { state: AppState }
      onReady(data.state)
    } catch {
      setError(t('ob.error'))
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-[1280px] items-center justify-between px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <Brand tag={t('brand.tag')} />
        <span className="hidden items-center gap-2 rounded-full border-2 border-foreground bg-card px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-foreground sm:inline-flex">
          <span className="size-2 rounded-full bg-lime ring-1 ring-foreground" aria-hidden="true" />
          {t('ob.ticketStamp')}
        </span>
      </header>

      <main className="mx-auto grid max-w-[1280px] gap-9 px-4 pb-16 pt-2 sm:px-6 md:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] md:gap-8 lg:gap-14 lg:px-8 lg:pt-6">
        <section className="min-w-0">
          <div className="again-reveal">
            <Eyebrow className="flex items-center gap-2">
              <span className="inline-block size-2 bg-accent ring-1 ring-foreground" aria-hidden="true" />
              {t('ob.eyebrow')}
            </Eyebrow>
            <h1 className="mt-5 font-display text-[2.9rem] font-extrabold leading-[0.92] tracking-[-0.055em] text-foreground sm:text-[3.7rem] md:text-[3.1rem] lg:text-[4.5rem] xl:text-[5.1rem]">
              <span className="block text-balance">{t('ob.h1a')}</span>
              <span className="mt-1 block text-balance">
                <span className="again-underline">{t('ob.h1b')}</span>
              </span>
            </h1>
          </div>

          <p
            className="again-reveal mt-5 max-w-[34rem] text-pretty text-[16px] leading-relaxed text-muted-foreground sm:text-[17px]"
            style={{ animationDelay: '90ms' }}
          >
            {t('ob.sub')}
          </p>

          <ul className="again-reveal mt-7 grid gap-3" style={{ animationDelay: '180ms' }}>
            {POINTS.map(({ icon: Icon, title, sub, tone }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-foreground text-foreground',
                    tone,
                  )}
                >
                  <Icon className="size-5" strokeWidth={2.3} />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-[19px] font-bold leading-tight tracking-[-0.02em] text-foreground">
                    {t(title)}
                  </span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">
                    {t(sub)}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <div
            aria-hidden="true"
            className="again-reveal relative mx-auto mt-9 w-full max-w-[360px] md:mx-0 lg:mt-10"
            style={{ animationDelay: '260ms' }}
          >
            <div className="relative -rotate-[2.2deg] rounded-2xl border-2 border-foreground bg-secondary p-4 shadow-[6px_6px_0_0_var(--foreground)] sm:p-5">
              <div className="flex items-center justify-between border-b-2 border-dashed border-foreground/60 pb-3">
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-foreground">
                  {t('ob.ticketLabel')}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  NEWYOU
                </span>
              </div>
              <div className="flex items-end justify-between gap-3 py-4">
                <div>
                  <p className="font-display text-[2.25rem] font-extrabold leading-none tracking-[-0.045em] text-foreground">
                    {t('ob.ticketMain')}
                  </p>
                  <p className="mt-2 text-[13px] font-medium text-foreground/80">{t('ob.ticketSub')}</p>
                </div>
                <span className="mb-1 inline-flex -rotate-[7deg] items-center justify-center rounded-full border-2 border-foreground bg-accent px-3 py-2 text-center text-[10px] font-extrabold uppercase leading-tight tracking-[0.08em] text-accent-foreground">
                  {t('ob.ticketStamp')}
                </span>
              </div>
              <div className="flex items-end gap-[3px] border-t-2 border-dashed border-foreground/60 pt-3">
                {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2, 4, 1, 2, 3, 1, 2, 4].map((width, index) => (
                  <span
                    key={index}
                    className="block h-7 bg-foreground"
                    style={{ width: `${width * 2}px` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="relative min-w-0 lg:pl-2">
          <div
            className="again-reveal sticky top-6 rounded-[28px] border-2 border-foreground bg-card p-5 shadow-[6px_6px_0_0_var(--foreground)] sm:p-7"
            style={{ animationDelay: '140ms' }}
          >
            <h2 className="mb-6 text-balance font-display text-[2rem] font-extrabold leading-[0.95] tracking-[-0.04em] text-foreground">
              {t('ob.formEyebrow')}
            </h2>

            <form onSubmit={handleSubmit} className="mt-6 grid gap-5" noValidate>
              <fieldset>
                <legend className="mb-2 text-[13px] font-bold text-foreground">
                  {t('ob.langLabel')}
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {LOCALE_OPTIONS.map((option) => (
                    <label key={option.value} className="cursor-pointer">
                      <input
                        type="radio"
                        name="locale"
                        value={option.value}
                        checked={locale === option.value}
                        onChange={() => setLocale(option.value)}
                        className="peer sr-only"
                      />
                      <span className="flex h-10 items-center justify-center rounded-xl border-2 border-foreground/25 bg-background px-2 text-[13px] font-semibold text-foreground transition-colors hover:border-foreground peer-checked:border-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-card">
                        {option.native}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="onboarding-name"
                  className="mb-2 block text-[13px] font-bold text-foreground"
                >
                  {t('ob.nameLabel')}
                </label>
                <input
                  id="onboarding-name"
                  name="name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (error) setError(null)
                  }}
                  placeholder={t('ob.namePlaceholder')}
                  autoComplete="given-name"
                  maxLength={40}
                  required
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'onboarding-error' : undefined}
                  className="h-12 w-full rounded-xl border-2 border-foreground bg-background px-4 text-[15px] font-medium text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                />
              </div>

              <fieldset>
                <legend className="mb-1 text-[13px] font-bold text-foreground">
                  {t('ob.starterLabel')}
                </legend>
                <p className="mb-2.5 text-[12px] text-muted-foreground">{t('ob.starterHint')}</p>
                <div className="grid grid-cols-2 gap-2">
                  {STARTERS.map((item) => {
                    const active = starter === item.key
                    return (
                      <label key={item.key} className="cursor-pointer">
                        <input
                          type="checkbox"
                          name="starter"
                          value={item.key}
                          checked={active}
                          onChange={() => setStarter(active ? null : item.key)}
                          className="peer sr-only"
                        />
                        <span
                          className={cn(
                            'flex h-full min-h-[58px] items-center gap-2.5 rounded-2xl border-2 px-2.5 py-2 text-left text-[13px] font-semibold leading-tight transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-card',
                            active
                              ? 'border-foreground bg-lime text-lime-foreground shadow-[2px_2px_0_0_var(--foreground)]'
                              : 'border-foreground/20 bg-background text-foreground hover:border-foreground/60',
                          )}
                        >
                          <GoalIconTile icon={item.icon} size="sm" className="border-[1.5px]" />
                          <span className="min-w-0 flex-1">{t(`ob.starters.${item.key}`)}</span>
                          {active ? <Check className="size-4 shrink-0" strokeWidth={3} aria-hidden="true" /> : null}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              {error ? (
                <p
                  id="onboarding-error"
                  role="alert"
                  className="rounded-xl border-2 border-foreground bg-accent px-3 py-2 text-[13px] font-semibold text-accent-foreground"
                >
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="group inline-flex h-13 min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-foreground bg-primary px-5 text-[15px] font-bold text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_0_var(--foreground)] disabled:cursor-wait disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                    {t('ob.ctaLoading')}
                  </>
                ) : (
                  <>
                    {t('ob.cta')}
                    <ArrowRight
                      className="size-5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>

              <p className="text-center text-[12px] leading-snug text-muted-foreground">
                {t('ob.note')}
              </p>
            </form>
          </div>
        </section>
      </main>
    </div>
  )
}
