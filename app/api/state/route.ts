import { NextResponse } from 'next/server'
import { currentProfile } from '@/lib/api-helpers'
import { getState } from '@/lib/data'

export const dynamic = 'force-dynamic'

export async function GET() {
  const profile = await currentProfile()
  if (!profile) return NextResponse.json({ state: null })
  const state = await getState(profile.id)
  return NextResponse.json({ state: state ?? null })
}
