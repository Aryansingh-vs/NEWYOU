'use client'

import { ChevronDown, Globe } from 'lucide-react'
import { LOCALE_OPTIONS } from '@/lib/i18n'
import type { Locale } from '@/lib/types'

export function LanguageSelect({
  locale,
  onChange,
  label,
  disabled,
}: {
  locale: Locale
  onChange: (locale: Locale) => void
  label: string
  disabled?: boolean
}) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{label}</span>
      <Globe
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground"
      />
      <select
        value={locale}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as Locale)}
        className="h-10 cursor-pointer appearance-none rounded-full border-2 border-foreground bg-card pl-9 pr-8 text-[13px] font-bold text-foreground shadow-[2px_2px_0_0_var(--foreground)] outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-wait disabled:opacity-60"
      >
        {LOCALE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value} lang={option.value}>
            {option.native}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-foreground"
      />
    </label>
  )
}
