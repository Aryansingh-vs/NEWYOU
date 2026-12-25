import { headers } from 'next/headers'
import { TrackerApp } from '@/components/tracker-app'
import { getMessages, getState } from '@/lib/data'
import { clearProfileCookie, getProfileId } from '@/lib/session'
import { LOCALES, type Locale } from '@/lib/types'

export const dynamic = 'force-dynamic'

function guessLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return 'en'
  for (const chunk of acceptLanguage.split(',')) {
    const tag = chunk.split(';')[0]?.trim().toLowerCase()
    if (!tag) continue
    const base = tag.split('-')[0]
    const match = LOCALES.find((locale) => locale === base || tag.startsWith(`${locale}-`))
    if (match) return match
  }
  return 'en'
}

export default async function Page() {
  const [profileId, headerStore] = await Promise.all([getProfileId(), headers()])
  const state = profileId ? await getState(profileId) : null
  if (profileId && !state) await clearProfileCookie()

  const messages = state ? await getMessages(state.profile.id) : []
  const nowIso = new Date().toISOString()
  const initialLocale = state?.profile.locale ?? guessLocale(headerStore.get('accept-language'))

  return (
    <TrackerApp
      initialState={state}
      initialMessages={messages}
      initialLocale={initialLocale}
      nowIso={nowIso}
    />
  )
}
