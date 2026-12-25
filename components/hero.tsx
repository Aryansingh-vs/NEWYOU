import { Eyebrow } from '@/components/ui'
import { localeTag, makeT } from '@/lib/i18n'
import type { Locale } from '@/lib/types'

export function Hero({
  name,
  locale,
  nowIso,
  goalCount,
  winsThisWeek,
  restarts,
}: {
  name: string
  locale: Locale
  nowIso: string
  goalCount: number
  winsThisWeek: number
  restarts: number
}) {
  const t = makeT(locale)
  const dateLabel = new Intl.DateTimeFormat(localeTag(locale), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(nowIso))

  const stats = [
    { label: t('stats.goals'), value: goalCount, tone: 'card' },
    { label: t('stats.wins'), value: winsThisWeek, tone: 'lime' },
    { label: t('stats.restarts'), value: restarts, tone: 'primary' },
  ] as const

  return (
    <section aria-labelledby="hero-heading">
      <div className="flex flex-wrap items-center gap-2">
        <Eyebrow>{t('hero.eyebrow')}</Eyebrow>
        <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
        <span className="text-[12px] font-semibold text-muted-foreground first-letter:uppercase">
          {dateLabel}
        </span>
      </div>

      <h1
        id="hero-heading"
        className="mt-3 break-words font-display text-[clamp(2.75rem,7vw,5.25rem)] font-extrabold leading-[0.9] tracking-[-0.055em] text-foreground"
      >
        {t('hero.greeting', { name })}
        <span className="text-accent">.</span>
      </h1>

      <p className="mt-4 max-w-[35rem] text-pretty text-[16px] leading-relaxed text-muted-foreground sm:text-[17px]">
        {t('hero.sub')}
      </p>

      <dl className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={
              stat.tone === 'primary'
                ? 'flex min-w-0 flex-col justify-between gap-2 rounded-[20px] border-2 border-foreground bg-primary p-3 text-primary-foreground shadow-[3px_3px_0_0_var(--foreground)] sm:p-4'
                : stat.tone === 'lime'
                  ? 'flex min-w-0 flex-col justify-between gap-2 rounded-[20px] border-2 border-foreground bg-lime p-3 text-lime-foreground shadow-[3px_3px_0_0_var(--foreground)] sm:p-4'
                  : 'flex min-w-0 flex-col justify-between gap-2 rounded-[20px] border-2 border-foreground bg-card p-3 text-card-foreground shadow-[3px_3px_0_0_var(--foreground)] sm:p-4'
            }
          >
            <dt
              className={
                stat.tone === 'primary'
                  ? 'min-h-[2.4em] text-[10px] font-bold uppercase leading-[1.3] tracking-[0.1em] text-primary-foreground/80'
                  : 'min-h-[2.4em] text-[10px] font-bold uppercase leading-[1.3] tracking-[0.1em] text-foreground/70'
              }
            >
              {stat.label}
            </dt>
            <dd className="font-display text-[2rem] font-extrabold leading-[0.8] tracking-[-0.05em] sm:text-[2.6rem]">
              {new Intl.NumberFormat(localeTag(locale)).format(stat.value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
