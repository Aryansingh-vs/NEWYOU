import { cookies } from 'next/headers'

export const PROFILE_COOKIE = 'again_profile'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

export async function getProfileId(): Promise<string | null> {
  const store = await cookies()
  const value = store.get(PROFILE_COOKIE)?.value
  return isUuid(value) ? value : null
}

export async function setProfileCookie(profileId: string) {
  const store = await cookies()
  store.set(PROFILE_COOKIE, profileId, {
    httpOnly: true,
    sameSite: 'none',
    secure: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  })
}

export async function clearProfileCookie() {
  const store = await cookies()
  store.delete(PROFILE_COOKIE)
}
