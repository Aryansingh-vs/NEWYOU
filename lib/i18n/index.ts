import type { Locale } from '@/lib/types'
import de from './de'
import en, { type Dictionary } from './en'
import es from './es'
import fr from './fr'
import hi from './hi'
import pt from './pt'

const DICTIONARIES: Record<Locale, Dictionary> = { en, es, hi, fr, pt, de }

export const LOCALE_OPTIONS: Array<{
  value: Locale
  native: string
  tag: string
  language: string
}> = [
  { value: 'en', native: 'English', tag: 'en-US', language: 'English' },
  { value: 'es', native: 'Español', tag: 'es-ES', language: 'Spanish' },
  { value: 'hi', native: 'हिन्दी', tag: 'hi-IN', language: 'Hindi' },
  { value: 'fr', native: 'Français', tag: 'fr-FR', language: 'French' },
  { value: 'pt', native: 'Português', tag: 'pt-BR', language: 'Portuguese' },
  { value: 'de', native: 'Deutsch', tag: 'de-DE', language: 'German' },
]

export type TranslationKey = keyof Dictionary

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? en
}

export function interpolate(template: string, vars: Record<string, string | number> = {}) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  )
}

export function makeT(locale: Locale) {
  const dict = getDictionary(locale)
  return (key: TranslationKey, vars?: Record<string, string | number>) =>
    interpolate(dict[key], vars)
}

export function localeTag(locale: Locale) {
  return LOCALE_OPTIONS.find((option) => option.value === locale)?.tag ?? 'en-US'
}

export type { Dictionary }
