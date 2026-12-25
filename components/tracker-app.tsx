'use client'

import { useEffect, useState } from 'react'
import type { UIMessage } from 'ai'
import { AddGoalModal } from '@/components/add-goal-modal'
import { CheckinModal } from '@/components/checkin-modal'
import { ChatPanel } from '@/components/chat-panel'
import { GoalsBoard } from '@/components/goals-board'
import { Hero } from '@/components/hero'
import { Onboarding } from '@/components/onboarding'
import { TopBar } from '@/components/top-bar'
import { makeT } from '@/lib/i18n'
import { totalRestarts, totalWinsThisWeek } from '@/lib/progress'
import type { AppState, Goal, Locale } from '@/lib/types'
import { cn } from '@/lib/utils'

export function TrackerApp({
  initialState,
  initialMessages,
  initialLocale,
  nowIso,
}: {
  initialState: AppState | null
  initialMessages: UIMessage[]
  initialLocale: Locale
  nowIso: string
}) {
  const [state, setState] = useState<AppState | null>(initialState)
  const [onboardingLocale] = useState<Locale>(initialLocale)
  const [localeSaving, setLocaleSaving] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatSeed, setChatSeed] = useState<{ text: string; id: number } | null>(null)
  const [checkinGoalId, setCheckinGoalId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)

  const locale: Locale = state?.profile.locale ?? onboardingLocale

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  useEffect(() => {
    if (!chatOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setChatOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [chatOpen])

  function handleOnboardingReady(next: AppState) {
    setState(next)
  }

  async function handleLocaleChange(next: Locale) {
    if (!state || next === locale || localeSaving) return
    setLocaleSaving(true)
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: next }),
      })
      if (response.ok) {
        const payload = (await response.json()) as { state: AppState }
        setState(payload.state)
      }
    } finally {
      setLocaleSaving(false)
    }
  }

  async function refreshState() {
    try {
      const response = await fetch('/api/state', { cache: 'no-store' })
      if (!response.ok) return
      const payload = (await response.json()) as { state: AppState | null }
      setState(payload.state)
    } catch {
      // Keep the board as-is if the refresh fails; the next action will retry.
    }
  }

  if (!state) {
    return <Onboarding initialLocale={onboardingLocale} onReady={handleOnboardingReady} />
  }

  const t = makeT(locale)
  const checkinGoal: Goal | null =
    (checkinGoalId && state.goals.find((goal) => goal.id === checkinGoalId)) || null

  function handleStuck(goal: Goal) {
    setChatSeed({ text: t('chat.stuckSeed', { goal: goal.title }), id: Date.now() })
    setChatOpen(true)
  }

  const goalCount = state.goals.length
  const winsThisWeek = totalWinsThisWeek(state.goals, state.checkins, nowIso)
  const restarts = totalRestarts(state.goals)

  return (
    <div className="min-h-dvh">
      <TopBar
        locale={locale}
        localeSaving={localeSaving}
        onLocaleChange={handleLocaleChange}
        onOpenChat={() => setChatOpen(true)}
      />

      <main className="mx-auto max-w-[1360px] px-4 pb-20 pt-5 sm:px-6 md:pt-8 lg:px-8">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_300px] md:gap-5 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_370px] xl:gap-8">
          <div className="min-w-0">
            <Hero
              name={state.profile.name}
              locale={locale}
              nowIso={nowIso}
              goalCount={goalCount}
              winsThisWeek={winsThisWeek}
              restarts={restarts}
            />
            <GoalsBoard
              goals={state.goals}
              checkins={state.checkins}
              nowIso={nowIso}
              locale={locale}
              onAdd={() => setAddOpen(true)}
              onCheckin={(goal) => setCheckinGoalId(goal.id)}
              onStuck={handleStuck}
            />
          </div>

          <aside
            className={cn(
              'min-w-0',
              chatOpen
                ? 'fixed inset-0 z-50 flex flex-col bg-background p-3 backdrop-blur-sm md:sticky md:top-24 md:z-auto md:block md:h-[calc(100dvh-7rem)] md:self-start md:bg-transparent md:p-0 md:backdrop-blur-none'
                : 'hidden md:sticky md:top-24 md:block md:h-[calc(100dvh-7rem)] md:self-start',
            )}
            aria-label={t('chat.aria')}
            role={chatOpen ? 'dialog' : undefined}
            aria-modal={chatOpen ? true : undefined}
          >
            <div className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col md:max-w-none">
              <ChatPanel
                profile={state.profile}
                goals={state.goals}
                checkins={state.checkins}
                locale={locale}
                nowIso={nowIso}
                initialMessages={initialMessages}
                seed={chatSeed}
                onSeedConsumed={() => setChatSeed(null)}
                onClose={() => setChatOpen(false)}
              />
            </div>
          </aside>
        </div>
      </main>

      <CheckinModal
        open={Boolean(checkinGoal)}
        goal={checkinGoal}
        locale={locale}
        onClose={() => {
          setCheckinGoalId(null)
          void refreshState()
        }}
        onResolved={(next) => {
          setState(next)
        }}
      />

      <AddGoalModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        locale={locale}
        onCreated={(next) => {
          setAddOpen(false)
          setState(next)
        }}
      />
    </div>
  )
}
