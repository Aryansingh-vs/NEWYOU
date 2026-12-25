import { gateway, generateText, Output } from 'ai'
import { z } from 'zod'
import {
  isGatewayAvailable,
  LOCALIZED_PLAN_PREFIX,
  topicTiny,
} from '@/lib/jo-engine'
import { goalWeekStats } from '@/lib/progress'
import type {
  Checkin,
  CheckinStatus,
  Diagnosis,
  Goal,
  GoalDraft,
  GoalIcon,
  Locale,
  Profile,
} from '@/lib/types'

const MODEL_ID = 'anthropic/claude-haiku-5.5'

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: 'English',
  es: 'Spanish (neutral Latin American Spanish)',
  hi: 'Hindi in Devanagari script',
  fr: 'French',
  pt: 'Brazilian Portuguese',
  de: 'German',
}

export const DiagnosisSchema = z.object({
  rootCause: z
    .string()
    .describe('A 2-5 word label naming the real reason the plan is or is not working. No blame.'),
  headline: z
    .string()
    .describe('One short, warm, honest opener, like a friend texting. Max 12 words.'),
  insight: z
    .string()
    .describe(
      '2-3 sentences explaining what is really going on, using the goal, the note, and past check-ins. Specific, kind, no clichés.',
    ),
  reframe: z
    .string()
    .describe('One memorable sentence that reframes the slip without shame. Max 16 words.'),
  newTitle: z.string().describe('The same resolution, kept recognizable. Only rewrite if needed.'),
  newTargetPerWeek: z
    .number()
    .int()
    .min(1)
    .max(7)
    .describe('Adjusted weekly target. Shrink it when the user missed; keep it when things work.'),
  newTinyVersion: z
    .string()
    .describe(
      'The smallest version of the action that still counts, under 10 minutes or one tiny step. Concrete.',
    ),
  newIfThen: z
    .string()
    .describe('A concrete if-then plan tied to a real cue or obstacle from their life.'),
  firstStep: z.string().describe('One small action for the next 24 hours. Max 20 words.'),
  closingLine: z.string().describe('One short encouraging sign-off. No clichés. Max 14 words.'),
  suggestedAction: z
    .enum(['adjust', 'keep'])
    .describe('Use adjust when a changed plan is proposed; keep when the current plan is working.'),
  changeNote: z
    .string()
    .describe('Tiny summary of the change, e.g. "3× → 2× a week" or "Same plan, new tiny version".'),
})

export const GoalDraftSchema = z.object({
  title: z.string().describe('The resolution in the user’s own language, short and concrete. Max 8 words.'),
  targetPerWeek: z
    .number()
    .int()
    .min(1)
    .max(7)
    .describe('A realistic first-week target. Usually 1-3. Never inflate.'),
  tinyVersion: z
    .string()
    .describe('The smallest version that still counts. Under 10 minutes or one tiny step.'),
  ifThen: z
    .string()
    .describe('A concrete if-then plan for the user’s most likely obstacle.'),
  coachNote: z
    .string()
    .describe('One or two friendly sentences from Jo explaining why this version is startable.'),
})

const BUDDY_VOICE = `You are Jo, the resolution buddy inside an app called "NEWYOU".
Voice: warm, direct, a little funny in a dry way, like a close friend who tells the truth without judging. You text in short paragraphs. Never use corporate coaching language, never say "journey", "crush it", "you got this", "consistency is key", or similar clichés. No emojis. No markdown headings or bullet lists.
You never shame the user. You separate the person from the behavior. You are concrete and practical, and you never invent facts that are not in the data. You are not a therapist or doctor and never give medical advice.`

function languageLine(locale: Locale) {
  return `Write every output field in ${LANGUAGE_NAMES[locale]}. The wording must sound native and idiomatic in that language, not like a translation.`
}

function describeHistory(goal: Goal, checkins: Checkin[], nowIso: string) {
  const stats = goalWeekStats(goal, checkins, nowIso)
  const recent = checkins
    .filter((c) => c.goalId === goal.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 6)
    .map((c) => {
      const date = c.createdAt.slice(0, 10)
      const note = c.note ? ` Note: "${c.note}"` : ''
      return `- ${date}: ${c.status}${note}`
    })
    .join('\n')

  return `Goal: "${goal.title}"
Why it matters: "${goal.why}"
Current plan: ${goal.targetPerWeek}× per week, attempt #${goal.attempt}
Tiny version: "${goal.tinyVersion}"
If-then plan: "${goal.ifThen}"
This week so far: ${stats.wins} of ${stats.target} check-ins counted, ${stats.misses} misses.
Recent check-ins:
${recent || '- none yet'}`
}

export async function generateDiagnosis(params: {
  profile: Profile
  goal: Goal
  checkins: Checkin[]
  status: CheckinStatus
  note: string
  nowIso: string
}): Promise<Diagnosis> {
  const { profile, goal, checkins, status, note, nowIso } = params

  if (!(await isGatewayAvailable())) {
    return fallbackDiagnosis({ profile, goal, status, note })
  }

  try {
    const { output } = await generateText({
      model: gateway(MODEL_ID),
      system: `${BUDDY_VOICE}
You are looking at one weekly check-in and helping the user understand what is really going on. Be specific to the data. If they missed, look for a design flaw in the plan (too big, no cue, wrong time, all-or-nothing, life got loud) rather than a character flaw. If they showed up, acknowledge it and make the next step even easier. If they nailed it, celebrate briefly and only suggest a step-up if it is clearly earned.
The new plan must be easier to start than the old one whenever the user missed or partially showed up. Keep the same resolution; change the design.
${languageLine(profile.locale)}`,
      prompt: `User's name: ${profile.name}
Today: ${nowIso.slice(0, 10)}
This check-in: status = ${status}, note = "${note || '(no note left)'}"

${describeHistory(goal, checkins, nowIso)}

Diagnose the pattern and propose the next version of this plan.`,
      output: Output.object({ schema: DiagnosisSchema }),
    })

    if (!output) throw new Error('Empty diagnosis')
    return { ...output, newTargetPerWeek: Math.min(7, Math.max(1, Math.round(output.newTargetPerWeek))) }
  } catch (error) {
    console.error('[v0] Diagnosis generation failed, using fallback:', error)
    return fallbackDiagnosis({ profile, goal, status, note })
  }
}

export async function generateGoalDraft(params: {
  profile?: Pick<Profile, 'locale' | 'name'>
  locale: Locale
  title: string
  why: string
  targetPerWeek: number
  icon?: GoalIcon
}): Promise<GoalDraft> {
  const { locale, title, why, targetPerWeek, profile, icon = 'mind' } = params

  if (!(await isGatewayAvailable())) {
    return fallbackGoalDraft({ locale, title, targetPerWeek, icon })
  }

  try {
    const { output } = await generateText({
      model: gateway(MODEL_ID),
      system: `${BUDDY_VOICE}
You are helping someone write the FIRST version of a resolution. Right-size it so it survives a bad week. Keep the user's meaning. Most first-week targets should be 1-3 times a week, even if they suggested more. The tiny version must be almost embarrassingly easy to start. The if-then plan must name a real cue or obstacle.
${languageLine(locale)}`,
      prompt: `User: ${profile?.name ?? 'a new member'}
They want to: "${title}"
Why it matters: "${why || '(not given)'}"
They suggested: ${targetPerWeek}× per week
Write the right-sized first draft.`,
      output: Output.object({ schema: GoalDraftSchema }),
    })

    if (!output) throw new Error('Empty goal draft')
    return { ...output, targetPerWeek: Math.min(7, Math.max(1, Math.round(output.targetPerWeek))) }
  } catch (error) {
    console.error('[v0] Goal draft generation failed, using fallback:', error)
    return fallbackGoalDraft({ locale, title, targetPerWeek, icon })
  }
}

export function buildBuddySystemPrompt(params: {
  profile: Profile
  goals: Goal[]
  checkins: Checkin[]
  nowIso: string
}) {
  const { profile, goals, checkins, nowIso } = params
  const goalBlocks = goals
    .map((goal, index) => `${index + 1}. ${describeHistory(goal, checkins, nowIso)}`)
    .join('\n\n')

  return `${BUDDY_VOICE}
You are chatting with ${profile.name} inside their resolution tracker. Today is ${nowIso.slice(0, 10)}.
${languageLine(profile.locale)}

How to talk:
- Keep most replies under 110 words. Short paragraphs, like real texts. Ask at most one question.
- Use their name occasionally, not every message.
- Reference specifics from their goals and check-ins when relevant, but never dump all their data back at them.
- If they slipped or feel like a failure: normalize it quickly, get curious about the trigger, and shrink the next step. No lectures.
- If they want to change a goal, suggest one concrete smaller plan. Then tell them to tap "Check in" on that goal and choose "Missed it" or "Showed up" so the app can save the new plan. You cannot edit goals directly from chat.
- If they ask for facts about the app: Jo lives in "NEWYOU", a resolution tracker where check-ins lead to a diagnosis, an adjusted plan, and a restart. There are no streaks to lose.
- If they mention self-harm or a crisis: drop the buddy tone, be direct and caring, and urge them to contact local emergency services or a crisis line right now.
- Never claim to be human. If asked directly, say you're their app buddy.
- No emojis, no markdown headings, no bullet lists.

THEIR GOALS:
${goalBlocks || 'No goals yet. Encourage them to add one small resolution.'}`
}

/* ------------------------------------------------------------------ */
/* Localized fallbacks, so Jo still works if the model is unavailable. */
/* ------------------------------------------------------------------ */

const FALLBACK: Record<
  Locale,
  {
    rootWorking: string
    rootStretch: string
    rootTooBig: string
    rootPartial: string
    headlineWin: string
    headlineMiss: string
    insightWin: (title: string, target: number) => string
    insightStretch: (title: string, target: number, newTarget: number) => string
    reframeStretch: string
    firstStepStretch: string
    insightMiss: (title: string, target: number, newTarget: number, note: string) => string
    insightPartial: (title: string, target: number, newTarget: number, note: string) => string
    reframeWin: string
    reframeMiss: string
    firstStepWin: string
    firstStepMiss: string
    closingWin: string
    closingMiss: string
    keepNote: string
    keepTargetNote: string
    changeNote: (target: number, newTarget: number) => string
    tiny: string
    ifThen: string
    coachNote: (target: number) => string
  }
> = {
  en: {
    rootWorking: 'It is working. Protect it.',
    rootStretch: 'It is working — raise the bar a notch',
    rootTooBig: 'The plan asked too much',
    rootPartial: 'Close — the bar was still high',
    headlineWin: 'Look at you. That is the good stuff.',
    headlineMiss: 'Okay. That week happened. Now we edit.',
    insightWin: (title, target) =>
      `You hit your target on “${title}” — ${target}× this week. The plan fit your real life, so the move is to protect it, not reinvent it.`,
    insightStretch: (title, target, newTarget) =>
      `You hit your target on “${title}” — ${target}× this week. The plan fits your real life, so let us raise the bar one small notch: ${newTarget}× next week. If that feels like too much, keep your current plan instead.`,
    reframeStretch: 'Progress is permission to raise the bar — slightly.',
    firstStepStretch: 'Add one extra session this week, on a day that is usually free.',
    insightMiss: (title, target, newTarget, note) =>
      `${target}× a week was the plan for “${title}”. Real life had other ideas${note ? ` — “${note}”` : ''}. That is not a you problem; it is a design problem. Let us try ${newTarget}× and make the tiny version the real assignment.`,
    insightPartial: (title, target, newTarget, note) =>
      `You showed up for “${title}”, and that counts. But ${target}× was still a stretch${note ? ` — “${note}”` : ''}, so let us make the next week lighter: ${newTarget}× and keep the tiny version you already did.`,
    reframeWin: 'Do not fix what is already working.',
    reframeMiss: 'A smaller plan you keep beats a bigger one you abandon.',
    firstStepWin: 'Repeat the exact same thing next week. Same day, same cue.',
    firstStepMiss: 'Do the tiny version once in the next 24 hours. That is the whole assignment.',
    closingWin: 'Same time, same energy. I am here.',
    closingMiss: 'New page. Same you, better-fitting plan.',
    keepNote: 'Same plan, same momentum',
    keepTargetNote: 'Same target, smaller starting step',
    changeNote: (target, newTarget) => `${target}× → ${newTarget}× a week`,
    tiny: 'Do the 5-minute version. Showing up counts.',
    ifThen: 'If I feel low on energy, then I will do the tiny version and count it as a win.',
    coachNote: (target) =>
      `Let us start with ${target}× a week and a tiny version that takes almost no willpower. You can raise it later if it feels easy.`,
  },
  es: {
    rootWorking: 'Funciona. Cuídalo.',
    rootStretch: 'Funciona: sube un poco el listón',
    rootTooBig: 'El plan pedía demasiado',
    rootPartial: 'Casi — el listón seguía alto',
    headlineWin: 'Mira eso. Vamos bien.',
    headlineMiss: 'Bueno. Esa semana pasó. Ahora editamos.',
    insightWin: (title, target) =>
      `Cumpliste con “${title}”: ${target} veces esta semana. El plan encajó en tu vida real, así que ahora toca protegerlo, no reinventarlo.`,
    insightStretch: (title, target, newTarget) =>
      `Cumpliste con “${title}”: ${target} veces esta semana. El plan encaja en tu vida real, así que subamos un poquito el listón: ${newTarget} veces la próxima semana. Si se siente demasiado, mantén tu plan actual.`,
    reframeStretch: 'Si funciona, tienes permiso para subir el listón... un poquito.',
    firstStepStretch: 'Suma una sesión extra esta semana, en un día que suela estar libre.',
    insightMiss: (title, target, newTarget, note) =>
      `El plan era ${target} veces por semana para “${title}”. La vida real tuvo otros planes${note ? `: “${note}”` : ''}. No es un problema tuyo; es un problema de diseño. Probemos ${newTarget} veces y que la versión mínima sea la tarea principal.`,
    insightPartial: (title, target, newTarget, note) =>
      `Apareciste para “${title}”, y eso cuenta. Pero ${target} veces seguía siendo mucho${note ? `: “${note}”` : ''}, así que hagamos la próxima semana más liviana: ${newTarget} veces y mantén la versión mínima que ya hiciste.`,
    reframeWin: 'No arregles lo que ya funciona.',
    reframeMiss: 'Un plan pequeño que cumples vale más que uno grande que abandonas.',
    firstStepWin: 'Repite exactamente lo mismo la próxima semana. Mismo día, misma señal.',
    firstStepMiss: 'Haz la versión mínima una vez en las próximas 24 horas. Esa es toda la tarea.',
    closingWin: 'Misma hora, misma energía. Aquí estoy.',
    closingMiss: 'Página nueva. Tú mismo, con un plan que encaja mejor.',
    keepNote: 'Mismo plan, mismo impulso',
    keepTargetNote: 'Misma meta, paso inicial más pequeño',
    changeNote: (target, newTarget) => `${target}× → ${newTarget}× por semana`,
    tiny: 'Haz la versión de 5 minutos. Aparecer ya cuenta.',
    ifThen: 'Si me siento sin energía, entonces haré la versión mínima y la contaré como logro.',
    coachNote: (target) =>
      `Empecemos con ${target} veces por semana y una versión mínima que casi no exija fuerza de voluntad. Si se siente fácil, luego lo subimos.`,
  },
  hi: {
    rootWorking: 'यह चल रहा है। इसे बचाए रखो।',
    rootStretch: 'यह चल रहा है — शर्त थोड़ी बढ़ाओ',
    rootTooBig: 'प्लान ने बहुत ज़्यादा माँग लिया',
    rootPartial: 'करीब थे — शर्त फिर भी ऊँची थी',
    headlineWin: 'वाह। यही तो बात है।',
    headlineMiss: 'ठीक है। वो हफ़्ता ऐसा ही था। अब इसे ठीक करते हैं।',
    insightWin: (title, target) =>
      `“${title}” पर तुमने इस हफ़्ते ${target} बार अपना टारगेट पूरा किया। प्लान तुम्हारी असल ज़िंदगी में फिट हुआ है, इसलिए अब उसे बदलना नहीं, बचाकर रखना है।`,
    insightStretch: (title, target, newTarget) =>
      `“${title}” पर तुमने इस हफ़्ते ${target} बार का टारगेट पूरा किया। प्लान तुम्हारी असल ज़िंदगी में फिट है, तो चलो अगले हफ़्ते के लिए शर्त थोड़ी बढ़ा दें: ${newTarget} बार। ज़्यादा लगे तो मौजूदा प्लान ही रखो।`,
    reframeStretch: 'जो चल रहा है, उसे थोड़ा ऊपर उठाने की इजाज़त है।',
    firstStepStretch: 'इस हफ़्ते एक अतिरिक्त बार करो, ऐसे दिन जो आम तौर पर खाली रहता है।',
    insightMiss: (title, target, newTarget, note) =>
      `“${title}” के लिए हफ़्ते में ${target} बार का प्लान था। असल ज़िंदगी ने कुछ और सोच रखा था${note ? ` — “${note}”` : ''}। यह तुम्हारी गलती नहीं, प्लान की कमी है। चलो ${newTarget} बार आज़माते हैं और छोटे वर्शन को ही असली काम बनाते हैं।`,
    insightPartial: (title, target, newTarget, note) =>
      `तुमने “${title}” में हाज़िरी दी, और यह गिना जाएगा। पर हफ़्ते में ${target} बार अभी भी ज़्यादा था${note ? ` — “${note}”` : ''}, इसलिए अगले हफ़्ते को हल्का करते हैं: ${newTarget} बार, और जो छोटा वर्शन तुमने किया उसे ही जारी रखो।`,
    reframeWin: 'जो चल रहा है, उसे मत बिगाड़ो।',
    reframeMiss: 'छोटा प्लान जो निभ जाए, बड़े प्लान से बेहतर है जो छूट जाए।',
    firstStepWin: 'अगले हफ़्ते बिल्कुल वही दोहराओ। वही दिन, वही समय।',
    firstStepMiss: 'अगले 24 घंटे में छोटा वर्शन एक बार करो। बस इतना ही काम है।',
    closingWin: 'उसी समय, उसी जोश के साथ। मैं यहीं हूँ।',
    closingMiss: 'नया पन्ना। वही तुम, थोड़ा बेहतर फिट प्लान।',
    keepNote: 'वही प्लान, वही रफ़्तार',
    keepTargetNote: 'वही लक्ष्य, छोटा शुरुआती कदम',
    changeNote: (target, newTarget) => `हफ़्ते में ${target} → ${newTarget} बार`,
    tiny: '5 मिनट वाला वर्शन करो। आना भी जीत है।',
    ifThen: 'अगर एनर्जी कम लगे, तो मैं छोटा वर्शन करूँगा और उसे भी जीत मानूँगा।',
    coachNote: (target) =>
      `चलो हफ़्ते में ${target} बार से शुरू करते हैं और एक ऐसा छोटा वर्शन चुनते हैं जिसमें मेहनत कम लगे। आसान लगे तो बाद में बढ़ा देना।`,
  },
  fr: {
    rootWorking: 'Ça marche. On protège.',
    rootStretch: 'Ça marche — monte la barre d’un cran',
    rootTooBig: 'Le plan en demandait trop',
    rootPartial: 'Proche — la barre était encore haute',
    headlineWin: 'Regarde ça. C’est exactement ce qu’on veut.',
    headlineMiss: 'Bon. Cette semaine est passée. Maintenant, on ajuste.',
    insightWin: (title, target) =>
      `Tu as atteint ton objectif sur « ${title} » : ${target} fois cette semaine. Le plan collait à ta vraie vie, donc on le protège au lieu de tout réinventer.`,
    insightStretch: (title, target, newTarget) =>
      `Tu as atteint ton objectif sur « ${title} » : ${target} fois cette semaine. Le plan colle à ta vraie vie, alors montons la barre d’un petit cran : ${newTarget} fois la semaine prochaine. Si c’est trop, garde ton plan actuel.`,
    reframeStretch: 'Quand ça marche, on a le droit de monter la barre — un peu.',
    firstStepStretch: 'Ajoute une séance en plus cette semaine, un jour habituellement libre.',
    insightMiss: (title, target, newTarget, note) =>
      `Le plan, c’était ${target} fois par semaine pour « ${title} ». La vraie vie en a décidé autrement${note ? ` : « ${note} »` : ''}. Ce n’est pas un problème de volonté, c’est un problème de conception. Essayons ${newTarget} fois et faisons de la toute petite version la vraie mission.`,
    insightPartial: (title, target, newTarget, note) =>
      `Tu t’es montré pour « ${title} », et ça compte. Mais ${target}× restait un gros morceau${note ? ` : « ${note} »` : ''}. Allégeons la semaine prochaine : ${newTarget}×, et garde la version minuscule que tu as déjà faite.`,
    reframeWin: 'On ne répare pas ce qui fonctionne déjà.',
    reframeMiss: 'Un petit plan tenu vaut mieux qu’un grand plan abandonné.',
    firstStepWin: 'Refais exactement la même chose la semaine prochaine. Même jour, même déclencheur.',
    firstStepMiss: 'Fais la toute petite version une fois dans les prochaines 24 heures. C’est toute la mission.',
    closingWin: 'Même heure, même énergie. Je suis là.',
    closingMiss: 'Page blanche. Toi, en mieux ajusté.',
    keepNote: 'Même plan, même élan',
    keepTargetNote: 'Même objectif, premier pas plus petit',
    changeNote: (target, newTarget) => `${target}× → ${newTarget}× par semaine`,
    tiny: 'Fais la version de 5 minutes. Se montrer, ça compte.',
    ifThen: 'Si je me sens à plat, alors je fais la toute petite version et je la compte comme une réussite.',
    coachNote: (target) =>
      `On commence par ${target} fois par semaine, avec une version minuscule qui demande presque zéro volonté. Tu pourras augmenter plus tard si c’est facile.`,
  },
  pt: {
    rootWorking: 'Está funcionando. Proteja isso.',
    rootStretch: 'Está funcionando — sobe a régua um pouquinho',
    rootTooBig: 'O plano pedia demais',
    rootPartial: 'Quase — a régua ainda tava alta',
    headlineWin: 'Olha você. É disso que eu gosto.',
    headlineMiss: 'Tá. Essa semana aconteceu. Agora a gente edita.',
    insightWin: (title, target) =>
      `Você bateu a meta de “${title}” — ${target} vezes nesta semana. O plano coube na sua vida real, então agora é proteger, não reinventar.`,
    insightStretch: (title, target, newTarget) =>
      `Você bateu a meta de “${title}” — ${target} vezes nesta semana. O plano coube na sua vida real, então vamos subir a régua só um pouquinho: ${newTarget} vezes na próxima semana. Se pesar, mantém seu plano atual.`,
    reframeStretch: 'Se está funcionando, você tem permissão pra subir a régua — só um pouquinho.',
    firstStepStretch: 'Adicione uma vez extra nesta semana, num dia que costuma ser livre.',
    insightMiss: (title, target, newTarget, note) =>
      `O plano era ${target} vezes por semana para “${title}”. A vida real teve outras ideias${note ? ` — “${note}”` : ''}. Não é um problema seu; é um problema de design. Vamos tentar ${newTarget} vezes e fazer da versão mínima a tarefa principal.`,
    insightPartial: (title, target, newTarget, note) =>
      `Você apareceu pra “${title}”, e isso conta. Mas ${target}× ainda era bastante${note ? ` — “${note}”` : ''}. Então vamos deixar a próxima semana mais leve: ${newTarget}× e mantém a versão mínima que você já fez.`,
    reframeWin: 'Não conserte o que já está funcionando.',
    reframeMiss: 'Um plano pequeno que você cumpre vale mais que um grande que você abandona.',
    firstStepWin: 'Repita exatamente a mesma coisa na próxima semana. Mesmo dia, mesmo gatilho.',
    firstStepMiss: 'Faça a versão mínima uma vez nas próximas 24 horas. É só essa a tarefa.',
    closingWin: 'Mesmo horário, mesma energia. Estou aqui.',
    closingMiss: 'Página nova. Você mesmo, com um plano que encaixa melhor.',
    keepNote: 'Mesmo plano, mesmo ritmo',
    keepTargetNote: 'Mesma meta, primeiro passo menor',
    changeNote: (target, newTarget) => `${target}× → ${newTarget}× por semana`,
    tiny: 'Faça a versão de 5 minutos. Aparecer já conta.',
    ifThen: 'Se eu estiver sem energia, então faço a versão mínima e conto como vitória.',
    coachNote: (target) =>
      `Vamos começar com ${target} vezes por semana e uma versão mínima que quase não exige força de vontade. Se ficar fácil, você aumenta depois.`,
  },
  de: {
    rootWorking: 'Läuft. Beschützen wir das.',
    rootStretch: 'Läuft — setz die Latte eine Stufe höher',
    rootTooBig: 'Der Plan war zu groß',
    rootPartial: 'Nah dran — die Latte war noch hoch',
    headlineWin: 'Schau dir das an. Genau so soll es laufen.',
    headlineMiss: 'Okay. Diese Woche ist passiert. Jetzt schrauben wir dran.',
    insightWin: (title, target) =>
      `Du hast dein Ziel bei „${title}“ erreicht – ${target} Mal diese Woche. Der Plan passt in dein echtes Leben. Also schützen wir ihn, statt alles neu zu erfinden.`,
    insightStretch: (title, target, newTarget) =>
      `Du hast dein Ziel bei „${title}“ erreicht – ${target}× diese Woche. Der Plan passt in dein echtes Leben, also drehen wir die Latte eine kleine Stufe höher: ${newTarget}× nächste Woche. Wenn dir das zu viel ist, behalte einfach deinen Plan.`,
    reframeStretch: 'Wenn es läuft, darf die Latte ein Stück höher – nur ein kleines.',
    firstStepStretch: 'Leg diese Woche einen Extra-Termin drauf, an einem Tag, der meistens frei ist.',
    insightMiss: (title, target, newTarget, note) =>
      `Der Plan waren ${target} Mal pro Woche für „${title}“. Das echte Leben hatte etwas dagegen${note ? ` – „${note}“` : ''}. Das ist kein Charakterproblem, sondern ein Designproblem. Probieren wir ${newTarget} Mal und machen die Mini-Version zur eigentlichen Aufgabe.`,
    insightPartial: (title, target, newTarget, note) =>
      `Du warst bei „${title}“ dabei, und das zählt. Aber ${target}× war noch viel${note ? ` – „${note}“` : ''}. Machen wir die nächste Woche leichter: ${newTarget}×, und behalte die Mini-Version, die du schon geschafft hast.`,
    reframeWin: 'Repariere nicht, was schon funktioniert.',
    reframeMiss: 'Ein kleiner Plan, den du hältst, schlägt einen großen, den du aufgibst.',
    firstStepWin: 'Mach nächste Woche genau dasselbe. Gleicher Tag, gleicher Auslöser.',
    firstStepMiss: 'Mach die Mini-Version in den nächsten 24 Stunden einmal. Das ist die ganze Aufgabe.',
    closingWin: 'Gleiche Zeit, gleiche Energie. Ich bin da.',
    closingMiss: 'Neue Seite. Du, mit einem Plan, der besser passt.',
    keepNote: 'Gleicher Plan, gleicher Schwung',
    keepTargetNote: 'Gleiches Ziel, kleinerer Einstieg',
    changeNote: (target, newTarget) => `${target}× → ${newTarget}× pro Woche`,
    tiny: 'Mach die 5-Minuten-Version. Auftauchen zählt.',
    ifThen: 'Wenn ich mich schlapp fühle, dann mache ich die Mini-Version und zähle sie als Erfolg.',
    coachNote: (target) =>
      `Fangen wir mit ${target} Mal pro Woche an und einer Mini-Version, die fast keine Willenskraft braucht. Wenn es leicht wird, kannst du später erhöhen.`,
  },
}

function fallbackDiagnosis(params: {
  profile: Profile
  goal: Goal
  status: CheckinStatus
  note: string
}): Diagnosis {
  const { profile, goal, status, note } = params
  const f = FALLBACK[profile.locale] ?? FALLBACK.en

  if (status === 'win') {
    const stretch = goal.targetPerWeek < 5
    const newTarget = stretch ? goal.targetPerWeek + 1 : goal.targetPerWeek
    return {
      rootCause: stretch ? f.rootStretch : f.rootWorking,
      headline: f.headlineWin,
      insight: stretch
        ? f.insightStretch(goal.title, goal.targetPerWeek, newTarget)
        : f.insightWin(goal.title, goal.targetPerWeek),
      reframe: stretch ? f.reframeStretch : f.reframeWin,
      newTitle: goal.title,
      newTargetPerWeek: newTarget,
      newTinyVersion: goal.tinyVersion,
      newIfThen: goal.ifThen,
      firstStep: stretch ? f.firstStepStretch : f.firstStepWin,
      closingLine: f.closingWin,
      suggestedAction: stretch ? 'adjust' : 'keep',
      changeNote: stretch
        ? f.changeNote(goal.targetPerWeek, newTarget)
        : f.keepNote,
    }
  }

  const newTarget = Math.max(1, goal.targetPerWeek - 1)
  const partial = status === 'partial'
  const tinyChanged = newTarget === goal.targetPerWeek
  return {
    rootCause: partial ? f.rootPartial : f.rootTooBig,
    headline: f.headlineMiss,
    insight: partial
      ? f.insightPartial(goal.title, goal.targetPerWeek, newTarget, note)
      : f.insightMiss(goal.title, goal.targetPerWeek, newTarget, note),
    reframe: f.reframeMiss,
    newTitle: goal.title,
    newTargetPerWeek: newTarget,
    newTinyVersion: partial ? goal.tinyVersion : topicTiny(goal.icon, profile.locale),
    newIfThen: goal.ifThen,
    firstStep: f.firstStepMiss,
    closingLine: f.closingMiss,
    suggestedAction: 'adjust',
    changeNote: tinyChanged
      ? f.keepTargetNote
      : f.changeNote(goal.targetPerWeek, newTarget),
  }
}

function fallbackGoalDraft(params: {
  locale: Locale
  title: string
  targetPerWeek: number
  icon: GoalIcon
}): GoalDraft {
  const { locale, title, targetPerWeek, icon } = params
  const plan = LOCALIZED_PLAN_PREFIX[locale] ?? LOCALIZED_PLAN_PREFIX.en
  const target = Math.max(1, Math.min(targetPerWeek, 2))

  return {
    title: title.trim().slice(0, 80),
    targetPerWeek: target,
    tinyVersion: topicTiny(icon, locale),
    ifThen: plan.ifThen,
    coachNote: plan.coachNote,
  }
}
