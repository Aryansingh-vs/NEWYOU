'use client'

import { MessageCircle } from 'lucide-react'
import { Brand } from '@/components/brand'
import { LanguageSelect } from '@/components/language-select'
import { makeT } from '@/lib/i18n'
import type { Locale } from '@/lib/types'

export function TopBar({
  locale,
  localeSaving,
  onLocaleChange,
  onOpenChat,
}: {
  locale: Locale
  localeSaving: boolean
  onLocaleChange: (locale: Locale) => void
  onOpenChat: () => void
}) {
  const t = makeT(locale)

  return (
    <header className="sticky top-0 z-30 border-b-2 border-foreground bg-background/95 backdrop-blur-sm">
      <div className="relative mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Brand tag={t('brand.tag')} />

        <div className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 items-center gap-2 lg:flex">
          <span className="size-1.5 bg-accent ring-1 ring-foreground" aria-hidden="true" />
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            {t('nav.board')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <LanguageSelect
            locale={locale}
            onChange={onLocaleChange}
            label={t('nav.language')}
            disabled={localeSaving}
          />
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-foreground bg-primary px-3 text-[13px] font-bold text-primary-foreground shadow-[2px_2px_0_0_var(--foreground)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-0 md:hidden"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('chat.open')}</span>
            <span className="sr-only sm:hidden">{t('chat.open')}</span>
          </button>
        </div>
      </div>
    </header>
  )
}
