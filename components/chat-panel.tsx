'use client'

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai'
import { ArrowUp, RotateCcw, Square, X } from 'lucide-react'
import { TypingDots } from '@/components/ui'
import { makeT } from '@/lib/i18n'
import { goalWeekStats } from '@/lib/progress'
import type { Checkin, Goal, Locale, Profile } from '@/lib/types'

function messageText(message: UIMessage) {
  return message.parts
    .map((part) => (part.type === 'text' ? part.text : ''))
    .filter(Boolean)
    .join('\n')
}

function JoBubble({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <span
        aria-hidden="true"
        className="mt-0.5 inline-flex size-7 shrink-0 -rotate-2 items-center justify-center rounded-[10px] border-2 border-foreground bg-primary font-display text-[12px] font-extrabold text-primary-foreground"
      >
        J
      </span>
      <div className="min-w-0 max-w-[86%] rounded-[18px] rounded-tl-md border-2 border-foreground/15 bg-background px-3.5 py-2.5 text-[14px] leading-relaxed text-foreground">
        {children}
      </div>
    </div>
  )
}

export function ChatPanel({
  profile,
  goals,
  checkins,
  locale,
  nowIso,
  initialMessages,
  seed,
  onSeedConsumed,
  onClose,
}: {
  profile: Profile
  goals: Goal[]
  checkins: Checkin[]
  locale: Locale
  nowIso: string
  initialMessages: UIMessage[]
  seed: { text: string; id: number } | null
  onSeedConsumed: () => void
  onClose: () => void
}) {
  const t = makeT(locale)
  const transport = useMemo(() => new DefaultChatTransport({ api: '/api/chat' }), [])
  const { messages, sendMessage, status, stop, error, regenerate } = useChat({
    messages: initialMessages,
    transport,
  })

  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const consumedRef = useRef(onSeedConsumed)
  consumedRef.current = onSeedConsumed

  const busy = status === 'submitted' || status === 'streaming'

  const summaryParts = goals.map((goal) => {
    const stats = goalWeekStats(goal, checkins, nowIso)
    return t('chat.summaryGoal', {
      goal: goal.title,
      done: stats.progress,
      target: stats.target,
    })
  })
  let summary = t('chat.summaryNone')
  if (summaryParts.length === 1) {
    summary = summaryParts[0]
  } else if (summaryParts.length > 1) {
    summary =
      summaryParts.slice(0, -1).join(t('chat.summaryJoin')) +
      t('chat.summaryAnd') +
      summaryParts[summaryParts.length - 1]
  }
  const welcome =
    goals.length > 0
      ? t('chat.welcomeWithGoals', { name: profile.name, summary })
      : t('chat.welcomeNoGoals', { name: profile.name })

  const quickPrompts = [t('chat.quick1'), t('chat.quick2'), t('chat.quick3'), t('chat.quick4')]

  const visibleMessages = messages
    .map((message) => ({ id: message.id, role: message.role, text: messageText(message) }))
    .filter((message) => message.text.length > 0)
  const lastVisible = visibleMessages[visibleMessages.length - 1]
  const lastTextLength = lastVisible?.text.length ?? 0
  const showTyping = busy && lastVisible?.role !== 'assistant'

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [visibleMessages.length, lastTextLength, showTyping, error])

  useEffect(() => {
    if (!seed) return
    setInput(seed.text)
    consumedRef.current()
    requestAnimationFrame(() => {
      const textarea = textareaRef.current
      if (!textarea) return
      adjustHeight(textarea)
      textarea.focus()
    })
  }, [seed])

  function adjustHeight(textarea: HTMLTextAreaElement) {
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 140)}px`
  }

  function submitText(raw: string) {
    const text = raw.trim()
    if (!text || busy) return
    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    void sendMessage({ text })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submitText(input)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey) return
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
    event.preventDefault()
    submitText(input)
  }

  return (
    <section
      aria-labelledby="jo-chat-title"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[26px] border-2 border-foreground bg-card text-card-foreground shadow-[6px_6px_0_0_var(--foreground)]"
    >
      <header className="flex shrink-0 items-center gap-3 border-b-2 border-foreground bg-secondary px-4 py-3.5">
        <span
          aria-hidden="true"
          className="relative inline-flex size-10 shrink-0 -rotate-2 items-center justify-center rounded-xl border-2 border-foreground bg-primary font-display text-[1.25rem] font-extrabold text-primary-foreground"
        >
          J
          <span className="absolute -bottom-1 -right-1 size-3 rounded-full border-2 border-foreground bg-lime" />
        </span>
        <div className="min-w-0 flex-1">
          <h2
            id="jo-chat-title"
            className="font-display text-[1.35rem] font-extrabold leading-none tracking-[-0.03em] text-secondary-foreground"
          >
            {t('chat.name')}
          </h2>
          <p className="mt-1 truncate text-[11px] font-semibold text-secondary-foreground/70">
            {t('chat.role')}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('chat.close')}
          className="inline-flex size-9 items-center justify-center rounded-full border-2 border-foreground bg-card text-foreground transition-colors hover:bg-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-secondary md:hidden"
        >
          <X className="size-4" strokeWidth={2.6} aria-hidden="true" />
        </button>
      </header>

      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label={t('chat.aria')}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3.5 py-4 sm:px-4"
      >
        {visibleMessages.length === 0 ? (
          <div className="flex flex-col gap-2.5">
            <JoBubble>
              <p className="text-pretty whitespace-pre-wrap">{welcome}</p>
            </JoBubble>
            <div className="flex flex-wrap gap-1.5 pl-9">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={busy}
                  onClick={() => submitText(prompt)}
                  className="inline-flex min-h-8 items-center rounded-full border-2 border-foreground/60 bg-card px-3 py-1.5 text-left text-[12px] font-semibold leading-tight text-foreground transition-colors hover:border-foreground hover:bg-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {visibleMessages.map((message) =>
          message.role === 'user' ? (
            <div key={message.id} className="flex justify-end">
              <div className="max-w-[88%] whitespace-pre-wrap break-words rounded-[18px] rounded-br-md border-2 border-foreground bg-foreground px-3.5 py-2.5 text-[14px] leading-relaxed text-background">
                {message.text}
              </div>
            </div>
          ) : (
            <JoBubble key={message.id}>
              <p className="text-pretty whitespace-pre-wrap">{message.text}</p>
            </JoBubble>
          ),
        )}

        {showTyping ? (
          <JoBubble>
            <span className="inline-flex items-center gap-2 py-0.5">
              <TypingDots />
              <span className="sr-only">{t('chat.typing')}</span>
            </span>
          </JoBubble>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="ml-9 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border-2 border-foreground bg-accent px-3 py-2 text-[12.5px] font-semibold text-accent-foreground"
          >
            <span>{t('chat.error')}</span>
            <button
              type="button"
              onClick={() => regenerate()}
              className="inline-flex items-center gap-1 underline decoration-2 underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-accent"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              {t('chat.retry')}
            </button>
          </div>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 border-t-2 border-foreground bg-card p-3">
        <div className="relative">
          <label htmlFor="jo-chat-input" className="sr-only">
            {t('chat.placeholder')}
          </label>
          <textarea
            id="jo-chat-input"
            ref={textareaRef}
            value={input}
            onChange={(event) => {
              setInput(event.target.value)
              adjustHeight(event.target)
            }}
            onKeyDown={handleKeyDown}
            placeholder={t('chat.placeholder')}
            rows={1}
            maxLength={2000}
            className="block min-h-[48px] max-h-[140px] w-full resize-none rounded-2xl border-2 border-foreground bg-background py-3 pl-3.5 pr-14 text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          />
          <button
            type={busy ? 'button' : 'submit'}
            onClick={busy ? stop : undefined}
            disabled={!busy && !input.trim()}
            aria-label={busy ? t('chat.stop') : t('chat.send')}
            className="absolute bottom-1.5 right-1.5 inline-flex size-9 items-center justify-center rounded-xl border-2 border-foreground bg-primary text-primary-foreground shadow-[2px_2px_0_0_var(--foreground)] transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40"
          >
            {busy ? (
              <Square className="size-3.5 fill-current" aria-hidden="true" />
            ) : (
              <ArrowUp className="size-4" strokeWidth={2.8} aria-hidden="true" />
            )}
          </button>
        </div>
      </form>
    </section>
  )
}
