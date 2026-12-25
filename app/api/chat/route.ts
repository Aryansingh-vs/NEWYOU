import { NextResponse } from 'next/server'
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  gateway,
  streamText,
  type UIMessage,
} from 'ai'
import { z } from 'zod'
import { buildBuddySystemPrompt } from '@/lib/ai'
import { apiError, currentProfile, readJson, unauthorized } from '@/lib/api-helpers'
import { getCheckins, getGoals } from '@/lib/data'
import { db } from '@/lib/db'
import { messages as messagesTable } from '@/lib/db/schema'
import { buildChatReply, isGatewayAvailable } from '@/lib/jo-engine'

const MODEL_ID = 'anthropic/claude-haiku-5.5'

const partSchema = z
  .object({
    type: z.string(),
    text: z.string().max(4000).optional(),
  })
  .passthrough()

const uiMessageSchema = z.object({
  id: z.string().min(1).max(120),
  role: z.enum(['user', 'assistant']),
  parts: z.array(partSchema).max(20),
})

const bodySchema = z.object({
  messages: z.array(uiMessageSchema).min(1).max(60),
})

function textOf(message: z.infer<typeof uiMessageSchema>) {
  return message.parts
    .filter((part) => part.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('\n')
    .trim()
}

export async function POST(request: Request) {
  const profile = await currentProfile()
  if (!profile) return unauthorized()

  const parsed = bodySchema.safeParse(await readJson(request))
  if (!parsed.success) return apiError('Message could not be read')

  const incoming = parsed.data.messages
  const last = incoming[incoming.length - 1]
  if (!last || last.role !== 'user') return apiError('Nothing to send')
  const lastText = textOf(last)
  if (!lastText) return apiError('Message is empty')
  if (lastText.length > 2000) return apiError('Message is too long')

  const nowIso = new Date().toISOString()
  const [goals, checkins] = await Promise.all([getGoals(profile.id), getCheckins(profile.id)])

  // Persist only the new user turn; the request carries the full transcript each time.
  await db
    .insert(messagesTable)
    .values({
      id: last.id,
      profileId: profile.id,
      role: 'user',
      parts: [{ type: 'text', text: lastText }],
      createdAt: new Date(nowIso),
    })
    .onConflictDoNothing()

  if (!(await isGatewayAvailable())) {
    const reply = buildChatReply({ profile, goals, checkins, userText: lastText })
    const assistantId = crypto.randomUUID()
    await db
      .insert(messagesTable)
      .values({
        id: assistantId,
        profileId: profile.id,
        role: 'assistant',
        parts: [{ type: 'text', text: reply }],
        createdAt: new Date(),
      })
      .onConflictDoNothing()

    const chunks = reply.match(/\S+\s*/g) ?? [reply]
    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        const textId = 'text-0'
        writer.write({ type: 'start', messageId: assistantId })
        writer.write({ type: 'text-start', id: textId })
        for (let index = 0; index < chunks.length; index += 3) {
          writer.write({
            type: 'text-delta',
            id: textId,
            delta: chunks.slice(index, index + 3).join(''),
          })
          await new Promise((resolve) => setTimeout(resolve, 16))
        }
        writer.write({ type: 'text-end', id: textId })
        writer.write({ type: 'finish' })
      },
    })
    return createUIMessageStreamResponse({ stream })
  }

  const uiMessages = incoming.map((message) => ({
    id: message.id,
    role: message.role,
    parts: message.parts.filter((part) => part.type === 'text'),
  })) as unknown as UIMessage[]

  const result = streamText({
    model: gateway(MODEL_ID),
    system: buildBuddySystemPrompt({ profile, goals, checkins, nowIso }),
    messages: await convertToModelMessages(uiMessages),
    onFinish: async ({ text }) => {
      if (!text.trim()) return
      try {
        await db.insert(messagesTable).values({
          id: crypto.randomUUID(),
          profileId: profile.id,
          role: 'assistant',
          parts: [{ type: 'text', text }],
          createdAt: new Date(),
        })
      } catch (error) {
        console.error('[v0] Failed to store Jo reply:', error)
      }
    },
  })

  return createUIMessageStreamResponse({
    stream: result.toUIMessageStream({
      onError: (error) => {
        console.error('[v0] Chat stream error:', error)
        return 'Jo lost the thread for a second. Try sending that again.'
      },
    }),
  })
}

export async function GET() {
  return NextResponse.json({ ok: true })
}
