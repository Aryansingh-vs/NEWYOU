import { NextResponse } from 'next/server'
import { getProfile } from '@/lib/data'
import { clearProfileCookie, getProfileId } from '@/lib/session'
import type { Profile } from '@/lib/types'

export async function currentProfile(): Promise<Profile | null> {
  const id = await getProfileId()
  if (!id) return null
  const profile = await getProfile(id)
  if (!profile) {
    await clearProfileCookie()
    return null
  }
  return profile
}

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

export function unauthorized() {
  return apiError('Not signed in to this board', 401)
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    return null
  }
}
