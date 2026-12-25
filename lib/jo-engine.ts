import { gateway, generateText } from 'ai'
import { getDictionary, interpolate, type TranslationKey } from '@/lib/i18n'
import type { Checkin, Goal, Locale, Profile } from '@/lib/types'

const MODEL_ID = 'anthropic/claude-haiku-5.5'

const gatewayState = globalThis as unknown as {
  __againGatewayState?: 'available' | 'unavailable'
}

/**
 * The app prefers the Vercel AI Gateway. If this team/project cannot use it
 * (for example, Gateway credit is not enabled), Jo falls back to a built-in,
 * data-aware, multilingual engine so the product still works end to end.
 */
export async function isGatewayAvailable(): Promise<boolean> {
  if (gatewayState.__againGatewayState === 'available') return true
  if (gatewayState.__againGatewayState === 'unavailable') return false

  try {
    await generateText({
      model: gateway(MODEL_ID),
      prompt: 'Reply with: ok',
      maxOutputTokens: 4,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(6000),
    })
    gatewayState.__againGatewayState = 'available'
    return true
  } catch (error) {
    console.warn(
      '[v0] AI Gateway unavailable; using Jo’s built-in engine instead.',
      error instanceof Error ? error.message : error,
    )
    gatewayState.__againGatewayState = 'unavailable'
    return false
  }
}

function normalize(input: string) {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function tokensOf(input: string) {
  const normalized = normalize(input)
  return normalized ? normalized.split(' ') : []
}

function matches(tokens: string[], keywords: string[]) {
  const joined = ` ${tokens.join(' ')} `
  return keywords.some((keyword) => {
    const prefix = keyword.endsWith('*')
    const normalized = normalize(prefix ? keyword.slice(0, -1) : keyword)
    if (!normalized) return false
    if (prefix) return tokens.some((token) => token.startsWith(normalized))
    return joined.includes(` ${normalized} `)
  })
}

const KEYWORDS = {
  crisis: [
    'suicide',
    'suicidal',
    'kill myself',
    'end my life',
    'want to die',
    'self harm',
    'self-harm',
    'hurt myself',
    'suicidio',
    'quitarme la vida',
    'me quiero morir',
    'autolesion*',
    'आत्महत्या',
    'खुद को मार*',
    'मरना चाहता',
    'जीना नहीं',
    'me tuer',
    'envie de mourir',
    'me faire du mal',
    'me matar',
    'tirar minha vida',
    'quero morrer',
    'não quero viver',
    'nao quero viver',
    'selbstmord',
    'umbringen',
    'mir das leben nehmen',
    'nicht mehr leben',
  ],
  identity: [
    'are you human',
    'are you an ai',
    'are you a bot',
    'are you real',
    'who are you',
    'what are you',
    'eres humano',
    'eres una ia',
    'quién eres',
    'quien eres',
    'tum insaan',
    'तुम इंसान',
    'कौन हो',
    'es-tu humain',
    'tu es une ia',
    'qui es-tu',
    'você é humano',
    'voce e humano',
    'você é uma ia',
    'quem é você',
    'bist du ein mensch',
    'bist du eine ki',
    'wer bist du',
  ],
  easier: [
    'easier',
    'easy',
    'too hard',
    'too much',
    'overwhelmed',
    'overwhelming',
    'smaller',
    'simplify',
    'shrink it',
    'can t do it',
    'facil',
    'mas facil',
    'muy dificil',
    'demasiado',
    'no puedo con todo',
    'आसान',
    'मुश्किल',
    'बहुत ज़्यादा',
    'plus facile',
    'trop dur',
    'trop difficile',
    'mais facil',
    'muito dificil',
    'einfacher',
    'zu schwer',
    'zu viel',
    'überfordert',
    'uberfordert',
    'stuck',
    'hard',
    'dificil',
    'atascad*',
    'trabad*',
    'bloquead*',
    'bloque',
    'coince*',
    'अटक*',
    'फँस*',
    'festgefahren',
  ],
  restart: [
    'restart',
    'start over',
    'start again',
    'reset',
    'back to zero',
    'fresh start',
    'from scratch',
    'reiniciar',
    'empezar de nuevo',
    'volver a empezar',
    'desde cero',
    'फिर से शुरू',
    'नए सिरे',
    'दोबारा शुरू',
    'recommencer',
    'repartir',
    'recomecar',
    'comecar de novo',
    'do zero',
    'neu starten',
    'nochmal anfangen',
    'von vorn',
    'neustart',
  ],
  slip: [
    'slip*',
    'missed',
    'miss',
    'skipped',
    'skip',
    'failed',
    'fail*',
    'forgot*',
    'gave up',
    'fell off',
    'messed up',
    'screwed up',
    'dropped the ball',
    'no self control',
    'didn t do',
    'did not do',
    'couldn t do',
    'could not do',
    'didn t go',
    'did not go',
    'didn t work',
    'did not work',
    'regue',
    'la regue',
    'falle',
    'falte',
    'no fui',
    'lo deje',
    'no pude',
    'no hice',
    'salte',
    'छूट*',
    'नहीं किया',
    'नहीं कर पाया',
    'छोड़ दिया',
    'रह गया',
    'फेल',
    'rate',
    'loup*',
    'pas reussi',
    'abandonne',
    'saute',
    'j ai craque',
    'faltei',
    'pulei',
    'nao consegui',
    'desisti',
    'vacilei',
    'verpasst',
    'nicht geschafft',
    'ausgelassen',
    'gescheitert',
    'aufgegeben',
    'vermasselt',
  ],
  win: [
    'did it',
    'nailed it',
    'crushed it',
    'so proud',
    'i m proud',
    'worked out',
    'went for a run',
    'went for a walk',
    'i walked',
    'i read',
    'i slept',
    'i saved',
    'i cooked',
    'checked in',
    'logre',
    'lo hice',
    'lo logre',
    'cumpli',
    'orgullo*',
    'कर लिया',
    'हो गया',
    'जीत',
    'reussi',
    'j ai fait',
    'fier',
    'consegui',
    'fiz',
    'orgulho',
    'geschafft',
    'stolz',
    'erledigt',
  ],
  motivation: [
    'motivation',
    'motivated',
    'unmotivated',
    'demotivated',
    'motivacion',
    'desmotivad*',
    'sin ganas',
    'no tengo ganas',
    'flojera',
    'cansad*',
    'agotad*',
    'मोटिवेशन',
    'मन नहीं',
    'थक*',
    'आलस',
    'बोर',
    'envie de rien',
    'pas envie',
    'fatigue*',
    'epuise*',
    'paresseux',
    'sem vontade',
    'desanimad*',
    'exaust*',
    'keine lust',
    'mude',
    'erschopft',
    'antriebslos',
    'lustlos',
    'lazy',
    'bored',
    'tired',
    'exhausted',
    'no energy',
    'dont feel like',
    'don t feel like',
    'cant be bothered',
    'can t be bothered',
    'why bother',
    'pointless',
    'want to quit',
    'giving up',
    'give up',
  ],
  advice: [
    'what should i do',
    'what do i do',
    'how do i',
    'help me',
    'need a plan',
    'give me a plan',
    'any tips',
    'what next',
    'advice',
    'que hago',
    'que deberia',
    'ayudame',
    'como hago',
    'consejo',
    'क्या करूँ',
    'क्या करूं',
    'क्या करू',
    'मदद',
    'कैसे',
    'सलाह',
    'que faire',
    'aide moi',
    'comment',
    'conseil',
    'o que faco',
    'o que fazer',
    'me ajuda',
    'dica',
    'was soll ich',
    'hilf mir',
    'tipp',
    'rat',
  ],
  thanks: [
    'thanks',
    'thank you',
    'gracias',
    'धन्यवाद',
    'शुक्रिया',
    'merci',
    'obrigad*',
    'valeu',
    'danke',
  ],
  greeting: [
    'hi',
    'hey',
    'hello',
    'yo',
    'hola',
    'buenas',
    'namaste',
    'नमस्ते',
    'bonjour',
    'salut',
    'ola',
    'oi',
    'hallo',
    'moin',
    'guten morgen',
  ],
} as const

type ChatCopy = {
  greeting: string
  thanks: string
  identity: string
  crisis: string
  slip: string
  slipNoGoal: string
  motivation: string
  easier: string
  easierOne: string
  restart: string
  win: string
  advice: string
  defaultA: string
  defaultB: string
  none: string
}

const CHAT_COPY: Record<Locale, ChatCopy> = {
  en: {
    greeting: "Hey {name}. Jo here. What's on your mind — a goal, a wobble, or a win?",
    thanks: "Anytime. That's what I'm here for. Want to pick the next tiny step, or just talk it out?",
    identity:
      "I'm Jo, your app buddy — not a human, and not pretending to be one. I help you do check-ins, spot the pattern, and shrink the plan until it fits. What's going on?",
    crisis:
      "I'm glad you told me, and I'm taking this seriously. I can't keep you safe myself. Please contact your local emergency number or a crisis line right now, and reach out to someone you trust who can be with you. If you're in immediate danger, call emergency services.",
    slip:
      'Okay. That week happened. Missing it doesn’t erase what you want — it just means the plan needs a better fit for your real life. What got in the way: time, energy, or “{goal}” asking for too much?',
    slipNoGoal:
      "Okay. No lecture, and no fresh shame. A missed week isn't a verdict on you. Tell me what happened — and if you're ready, we'll pick one small thing worth putting a plan around.",
    motivation:
      'Motivation is a flaky coworker — don’t wait for it to show up. You said why “{goal}” matters: “{why}”. Let’s make today’s bar almost silly: {tiny}. Want to try just that?',
    easier:
      'Let’s shrink it. For “{goal}”, drop to {nextTarget}× a week for now and make the tiny version the whole bar: {tiny}. Once it feels easy again, we can raise it. Save it by tapping “{checkin}” on the goal, choosing how the week went, and accepting Jo’s tweak.',
    easierOne:
      'Let’s make the bar almost nothing. Keep “{goal}” at 1× a week for now, and count only the tiny version: {tiny}. Once that feels automatic, we can raise the target. Save it by tapping “{checkin}” on the goal, choosing how the week went, and accepting Jo’s tweak.',
    restart:
      'Good. Restarting is allowed — it’s literally the name of the app. Tap “{checkin}” on “{goal}”, tell me honestly how the week went, and I’ll write you a smaller plan for attempt {nextAttempt}. Nothing is lost.',
    win: 'That’s the good stuff. Tap “{checkin}” on “{goal}” and log it so we remember what worked. What made it possible this time?',
    advice:
      'Let’s make it concrete. Pick “{goal}” and do just its tiny version today: {tiny}. If that still feels too big, come back and we’ll cut it down. Which goal is on your mind?',
    defaultA:
      'I hear you. Let’s make it concrete instead of huge. For “{goal}”, today’s whole bar is this: {tiny}. What’s the part that feels hardest right now?',
    defaultB:
      "Got it. We don't have to solve the whole week — just the next move. For “{goal}”, that could be: {tiny}. What's getting in the way most?",
    none: 'No goals on the board yet, and that’s fine. Go to “{add}” and tell me one thing you want to change — I’ll make the first version small enough to survive a bad week. What’s been nagging you?',
  },
  es: {
    greeting: 'Hola, {name}. Soy Jo. ¿Qué tienes en la cabeza: un propósito, un tropiezo o una victoria?',
    thanks: 'Cuando quieras. Para eso estoy. ¿Elegimos el siguiente paso mínimo o prefieres hablarlo?',
    identity:
      'Soy Jo, tu compañero en la app; no soy humano ni finjo serlo. Te ayudo con los check-ins, a ver el patrón y a achicar el plan hasta que encaje. ¿Qué está pasando?',
    crisis:
      'Me alegra que me lo cuentes y me lo tomo en serio. Yo no puedo cuidarte solo. Llama ahora al número de emergencias de tu zona o a una línea de crisis, y busca a alguien de confianza que pueda estar contigo. Si estás en peligro inmediato, llama a los servicios de emergencia.',
    slip:
      'Está bien. Esa semana pasó. Faltar no borra lo que quieres; solo dice que el plan necesita encajar mejor con tu vida real. ¿Qué se interpuso: el tiempo, la energía o que “{goal}” pedía demasiado?',
    slipNoGoal:
      'Está bien. Sin sermones y sin vergüenza nueva. Una semana perdida no define quién eres. Cuéntame qué pasó y, si quieres, elegimos una cosa pequeña con la que trabajar.',
    motivation:
      'La motivación es una compañera poco fiable; no voy a esperar a que aparezca. Tú mismo dijiste por qué importa “{goal}”: “{why}”. Hagamos que la meta de hoy sea casi ridícula: {tiny}. ¿Te animas solo a eso?',
    easier:
      'Vamos a achicarlo. Para “{goal}”, bajemos a {nextTarget}× por semana por ahora y que la versión mínima sea todo el listón: {tiny}. Cuando vuelva a sentirse fácil, subimos la meta. Para guardarlo, toca “{checkin}” en el propósito, cuéntame cómo fue la semana y acepta el ajuste de Jo.',
    easierOne:
      'Dejemos el listón casi en nada. Mantén “{goal}” en 1× por semana por ahora y cuenta solo la versión mínima: {tiny}. Cuando eso salga casi solo, subimos la meta. Para guardarlo, toca “{checkin}” en el propósito, cuéntame cómo fue la semana y acepta el ajuste de Jo.',
    restart:
      'Bien. Reiniciar está permitido: es literalmente el nombre de la app. Toca “{checkin}” en “{goal}”, cuéntame con sinceridad cómo fue la semana y te escribiré un plan más pequeño para el intento {nextAttempt}. No se pierde nada.',
    win: 'Eso es lo bueno. Toca “{checkin}” en “{goal}” y regístralo para recordar qué funcionó. ¿Qué lo hizo posible esta vez?',
    advice:
      'Vamos a lo concreto. Elige “{goal}” y haz solo su versión mínima hoy: {tiny}. Si aún se siente demasiado grande, vuelve y la recortamos. ¿Qué propósito tienes en mente?',
    defaultA:
      'Te escucho. Hagámoslo concreto en vez de enorme. Para “{goal}”, todo el listón de hoy es esto: {tiny}. ¿Qué parte se siente más difícil ahora?',
    defaultB:
      'Entendido. No tenemos que resolver toda la semana, solo el siguiente movimiento. Para “{goal}” podría ser: {tiny}. ¿Qué es lo que más se interpone?',
    none: 'Aún no hay propósitos en el tablero, y no pasa nada. Ve a “{add}” y cuéntame una cosa que quieras cambiar; haré que la primera versión sea lo bastante pequeña para sobrevivir a una mala semana. ¿Qué te ronda la cabeza?',
  },
  hi: {
    greeting: 'नमस्ते {name}। मैं Jo हूँ। बताओ, मन में क्या है — कोई लक्ष्य, एक उतार-चढ़ाव, या कोई जीत?',
    thanks: 'कभी भी। मैं इसी के लिए हूँ। अगला छोटा कदम चुनें या बस बात करें?',
    identity:
      'मैं Jo हूँ, तुम्हारा ऐप बडी — इंसान नहीं और इंसान होने का नाटक भी नहीं करता। मैं चेक-इन में, पैटर्न समझने में और प्लान को छोटा करके फिट करने में मदद करता हूँ। क्या चल रहा है?',
    crisis:
      'मुझे बताने के लिए धन्यवाद, मैं इसे गंभीरता से ले रहा हूँ। मैं अकेले तुम्हारी सुरक्षा की ज़िम्मेदारी नहीं ले सकता। कृपया अभी अपने यहाँ के आपातकालीन नंबर या किसी हेल्पलाइन पर संपर्क करो, और किसी भरोसेमंद इंसान को अपने पास बुलाओ। अगर तुम्हें तुरंत खतरा है, तो आपातकालीन सेवा को कॉल करो।',
    slip:
      'ठीक है। वो हफ़्ता ऐसा ही बीता। चूकने से तुम्हारी चाहत मिट नहीं जाती — बस प्लान को असल ज़िंदगी में बेहतर फिट होना है। क्या रोका: समय, एनर्जी, या “{goal}” की माँग ज़्यादा होना?',
    slipNoGoal:
      'ठीक है। कोई उपदेश नहीं, कोई नई शर्म नहीं। एक छूटा हफ़्ता तुम्हारे बारे में फ़ैसला नहीं है। बताओ क्या हुआ — और चाहो तो हम एक छोटी चीज़ चुनकर उसका प्लान बना लें।',
    motivation:
      'मोटिवेशन एक भरोसेमंद साथी नहीं है — उसका इंतज़ार नहीं करूँगा। तुमने खुद कहा था कि “{goal}” क्यों मायने रखता है: “{why}”। आज की लकीर को मज़ाक जैसी छोटी करते हैं: {tiny}। बस इतना आज़माओगे?',
    easier:
      'चलो इसे छोटा करते हैं। “{goal}” के लिए अभी {nextTarget}× प्रति सप्ताह कर दो और सबसे छोटे वर्शन को ही पूरी शर्त बना दो: {tiny}। जब आसान लगे, तब बढ़ा देंगे। इसे सेव करने के लिए लक्ष्य पर “{checkin}” दबाओ, हफ़्ते के बारे में सच बताओ और Jo का बदलाव अपनाओ।',
    easierOne:
      'शर्त को लगभग शून्य कर देते हैं। “{goal}” को अभी हफ़्ते में 1 बार ही रखो, और सिर्फ़ सबसे छोटे वर्शन को गिनो: {tiny}। जब यह अपने आप होने लगे, तब लक्ष्य बढ़ाएँगे। सेव करने के लिए लक्ष्य पर “{checkin}” दबाओ, हफ़्ते के बारे में सच बताओ और Jo का बदलाव अपनाओ।',
    restart:
      'बढ़िया। रीस्टार्ट करना जायज़ है — ऐप का नाम ही यही है। “{goal}” पर “{checkin}” दबाओ, इस हफ़्ते के बारे में ईमानदारी से बताओ, और मैं कोशिश {nextAttempt} के लिए छोटा प्लान लिख दूँगा। कुछ भी खोया नहीं है।',
    win: 'यही तो अच्छी बात है। “{goal}” पर “{checkin}” दबाकर इसे दर्ज करो ताकि हमें याद रहे कि क्या काम आया। इस बार किस चीज़ ने इसे संभव बनाया?',
    advice:
      'इसे ठोस बनाते हैं। “{goal}” चुनो और आज बस उसका छोटा वर्शन करो: {tiny}। अगर यह भी बड़ा लगे, वापस आकर हम इसे और छाँट लेंगे। कौन सा लक्ष्य मन में है?',
    defaultA:
      'मैं सुन रहा हूँ। इसे बड़ा नहीं, ठोस बनाते हैं। “{goal}” के लिए आज की पूरी शर्त यह है: {tiny}। अभी सबसे कठिन कौन सा हिस्सा लग रहा है?',
    defaultB:
      'समझ गया। पूरा हफ़्ता नहीं सुलझाना है, बस अगला कदम। “{goal}” के लिए वो यह हो सकता है: {tiny}। सबसे ज़्यादा क्या रोक रहा है?',
    none: 'बोर्ड पर अभी कोई लक्ष्य नहीं है, और कोई बात नहीं। “{add}” पर जाओ और मुझे एक चीज़ बताओ जो तुम बदलना चाहते हो — मैं पहला वर्शन इतना छोटा बना दूँगा कि बुरा हफ़्ता भी झेल जाए। किस बात से परेशान हो?',
  },
  fr: {
    greeting: "Salut {name}. Ici Jo. Qu'est-ce qui t'occupe l'esprit : un objectif, un faux pas ou une victoire ?",
    thanks: "Avec plaisir. C'est exactement mon rôle. On choisit le prochain tout petit pas, ou tu préfères juste en parler ?",
    identity:
      "Moi, c'est Jo, ton pote dans l'app — pas un humain, et je ne fais pas semblant. Je t'aide à faire tes check-ins, repérer le schéma et réduire le plan jusqu'à ce qu'il tienne. Qu'est-ce qui se passe ?",
    crisis:
      "Merci de me l'avoir dit, je prends ça au sérieux. Je ne peux pas assurer ta sécurité à moi seul. Appelle tout de suite le numéro d'urgence local ou une ligne d'écoute, et contacte une personne de confiance qui peut rester avec toi. Si tu es en danger immédiat, appelle les secours.",
    slip:
      "D'accord. Cette semaine est passée. L'avoir manquée n'efface pas ce que tu veux — ça dit juste que le plan doit mieux coller à ta vraie vie. Qu'est-ce qui a gêné : le temps, l'énergie, ou « {goal} » qui en demandait trop ?",
    slipNoGoal:
      "D'accord. Pas de sermon, pas de honte neuve. Une semaine ratée n'est pas un verdict sur toi. Raconte-moi ce qui s'est passé — et si tu veux, on choisira une petite chose à transformer en plan.",
    motivation:
      "La motivation est une collègue peu fiable ; je ne vais pas attendre qu'elle se pointe. Tu as dit que « {goal} » compte pour cette raison : « {why} ». Mettons la barre d'aujourd'hui à presque rien : {tiny}. On essaie juste ça ?",
    easier:
      "On réduit. Pour « {goal} », passe à {nextTarget}× par semaine pour l'instant et fais de la version minuscule toute la barre : {tiny}. Quand ce sera redevenu facile, on remontera. Pour enregistrer, touche « {checkin} » sur l'objectif, dis comment s'est passée la semaine et accepte l'ajustement de Jo.",
    easierOne:
      "Mettons la barre presque à zéro. Garde « {goal} » à 1× par semaine pour l'instant, et ne compte que la version minuscule : {tiny}. Quand ça deviendra automatique, on remontera l'objectif. Pour enregistrer, touche « {checkin} » sur l'objectif, raconte ta semaine et accepte l'ajustement de Jo.",
    restart:
      "Bien. Recommencer est permis — c'est littéralement le nom de l'app. Touche « {checkin} » sur « {goal} », raconte honnêtement ta semaine et je t'écrirai un plan plus petit pour l'essai {nextAttempt}. Rien n'est perdu.",
    win: "Ça, c'est bon. Touche « {checkin} » sur « {goal} » et note-le pour se souvenir de ce qui a marché. Qu'est-ce qui l'a rendu possible cette fois ?",
    advice:
      "On rend ça concret. Prends « {goal} » et fais juste sa version minuscule aujourd'hui : {tiny}. Si c'est encore trop grand, reviens et on coupe. Quel objectif t'occupe l'esprit ?",
    defaultA:
      "Je t'écoute. Rendons ça concret plutôt qu'énorme. Pour « {goal} », toute la barre d'aujourd'hui, c'est ça : {tiny}. Qu'est-ce qui te paraît le plus dur là, maintenant ?",
    defaultB:
      "Compris. On n'a pas à résoudre toute la semaine, juste le prochain pas. Pour « {goal} », ça pourrait être : {tiny}. Qu'est-ce qui gêne le plus ?",
    none: "Encore aucun objectif au tableau, et ce n'est pas grave. Va dans « {add} » et dis-moi une chose que tu veux changer — je rendrai la première version assez petite pour survivre à une mauvaise semaine. Qu'est-ce qui te trotte dans la tête ?",
  },
  pt: {
    greeting: 'Oi {name}. Aqui é o Jo. O que tá na sua cabeça — um propósito, um deslize ou uma vitória?',
    thanks: 'Disponha. É pra isso que eu tô aqui. Quer escolher o próximo passinho ou prefere só conversar?',
    identity:
      'Eu sou o Jo, seu parceiro no app — não sou humano e não finjo ser. Ajudo nos check-ins, a enxergar o padrão e a encolher o plano até caber. O que tá rolando?',
    crisis:
      'Fico feliz que você me contou, e levo isso a sério. Eu não consigo te manter em segurança sozinho. Fale agora com o número de emergência da sua região ou um centro de valorização da vida, e chame alguém de confiança para ficar com você. Se houver perigo imediato, acione o serviço de emergência.',
    slip:
      'Tá. Essa semana aconteceu. Falhar não apaga o que você quer — só mostra que o plano precisa encaixar melhor na sua vida real. O que atrapalhou: tempo, energia ou “{goal}” pedindo demais?',
    slipNoGoal:
      'Tá. Sem sermão e sem culpa nova. Uma semana perdida não é um veredito sobre você. Me conta o que rolou — e, se quiser, a gente escolhe uma coisinha pra virar plano.',
    motivation:
      'Motivação é uma colega que falta muito; não dá pra esperar ela aparecer. Você mesmo disse por que “{goal}” importa: “{why}”. Bora deixar a meta de hoje quase ridícula: {tiny}. Quer tentar só isso?',
    easier:
      'Bora encolher. Pra “{goal}”, desce pra {nextTarget}× por semana por enquanto e deixa a versão mínima ser a régua toda: {tiny}. Quando ficar fácil de novo, a gente sobe. Pra salvar, toca em “{checkin}” no propósito, conta como foi a semana e aceita o ajuste do Jo.',
    easierOne:
      'Vamos deixar a régua quase no chão. Mantém “{goal}” em 1× por semana por enquanto e conta só a versão mínima: {tiny}. Quando isso ficar quase automático, a gente sobe a meta. Pra salvar, toca em “{checkin}” no propósito, conta como foi a semana e aceita o ajuste do Jo.',
    restart:
      'Boa. Recomeçar é permitido — é literalmente o nome do app. Toca em “{checkin}” em “{goal}”, me conta com sinceridade como foi a semana e eu escrevo um plano menor pra tentativa {nextAttempt}. Nada foi perdido.',
    win: 'Isso é que é bom. Toca em “{checkin}” em “{goal}” e registra pra lembrar do que funcionou. O que tornou isso possível dessa vez?',
    advice:
      'Bora deixar concreto. Escolhe “{goal}” e faz só a versão mínima hoje: {tiny}. Se ainda parecer grande demais, volta aqui e a gente corta. Qual propósito tá te chamando?',
    defaultA:
      'Tô ouvindo. Vamos deixar concreto em vez de gigante. Pra “{goal}”, a régua toda de hoje é isso: {tiny}. Qual parte tá mais pesada agora?',
    defaultB:
      'Entendi. A gente não precisa resolver a semana toda, só o próximo passo. Pra “{goal}”, poderia ser: {tiny}. O que tá atrapalhando mais?',
    none: 'Ainda não tem propósito no quadro, e tudo bem. Vai em “{add}” e me conta uma coisa que você quer mudar — eu deixo a primeira versão pequena o bastante pra sobreviver a uma semana ruim. O que tá te incomodando?',
  },
  de: {
    greeting: 'Hey {name}. Jo hier. Was geht dir durch den Kopf — ein Vorsatz, ein Hänger oder ein Erfolg?',
    thanks: 'Gern. Genau dafür bin ich da. Wollen wir den nächsten Mini-Schritt picken oder erstmal drüber reden?',
    identity:
      'Ich bin Jo, dein App-Buddy — kein Mensch und ich tue auch nicht so. Ich helfe dir bei Check-ins, beim Erkennen des Musters und dabei, den Plan kleiner zu machen, bis er passt. Was ist los?',
    crisis:
      'Danke, dass du es erzählst — ich nehme das ernst. Ich kann dich nicht allein sicher halten. Ruf bitte sofort die örtliche Notrufnummer oder eine Krisen-Hotline an und hol dir jemanden, dem du vertraust, an deine Seite. Wenn du in akuter Gefahr bist, ruf den Notruf.',
    slip:
      'Okay. Diese Woche ist passiert. Sie verpasst zu haben löscht nicht aus, was du willst — es heißt nur, dass der Plan besser in dein echtes Leben passen muss. Was war im Weg: Zeit, Energie oder hat „{goal}“ zu viel verlangt?',
    slipNoGoal:
      'Okay. Keine Predigt, keine neue Scham. Eine verpasste Woche ist kein Urteil über dich. Erzähl mir, was los war — und wenn du magst, suchen wir uns eine kleine Sache für einen Plan.',
    motivation:
      'Motivation ist eine unzuverlässige Kollegin — auf die warte ich nicht. Du hast gesagt, warum „{goal}“ wichtig ist: „{why}“. Machen wir die Latte für heute fast lächerlich: {tiny}. Willst du es nur damit versuchen?',
    easier:
      'Machen wir es kleiner. Bei „{goal}“ geh runter auf {nextTarget}× pro Woche und lass die Mini-Version die ganze Latte sein: {tiny}. Wenn es sich wieder leicht anfühlt, erhöhen wir. Zum Speichern tippe bei „{goal}“ auf „{checkin}“, erzähl ehrlich von der Woche und akzeptiere Jos Anpassung.',
    easierOne:
      'Machen wir die Latte fast null. Bleib bei „{goal}“ erstmal bei 1× pro Woche und zähl nur die Mini-Version: {tiny}. Wenn das fast von allein läuft, erhöhen wir das Ziel. Zum Speichern tippe bei „{goal}“ auf „{checkin}“, erzähl ehrlich von der Woche und akzeptiere Jos Anpassung.',
    restart:
      'Gut. Neu starten ist erlaubt — so heißt die App buchstäblich. Tippe bei „{goal}“ auf „{checkin}“, sag ehrlich, wie die Woche lief, und ich schreibe dir einen kleineren Plan für Versuch {nextAttempt}. Nichts ist verloren.',
    win: 'Das ist das Gute daran. Tippe bei „{goal}“ auf „{checkin}“ und trag es ein, damit wir uns merken, was funktioniert hat. Was hat es diesmal möglich gemacht?',
    advice:
      'Machen wir es konkret. Nimm dir „{goal}“ und mach heute nur die Mini-Version: {tiny}. Wenn das noch zu groß ist, komm zurück und wir kürzen. Welcher Vorsatz schwebt dir vor?',
    defaultA:
      'Ich höre dich. Lass es uns konkret machen statt riesig. Für „{goal}“ ist die ganze Latte heute das: {tiny}. Welcher Teil fühlt sich gerade am schwersten an?',
    defaultB:
      'Verstanden. Wir müssen nicht die ganze Woche lösen, nur den nächsten Schritt. Für „{goal}“ könnte das sein: {tiny}. Was blockiert am meisten?',
    none: 'Noch keine Vorsätze auf dem Board, und das ist okay. Geh auf „{add}“ und erzähl mir eine Sache, die du ändern willst — ich mache die erste Version klein genug, um eine schlechte Woche zu überleben. Was nagt an dir?',
  },
}

function stripEnd(text: string) {
  return text.trim().replace(/[.!?。]+$/u, '')
}

function pickGoal(goals: Goal[], checkins: Checkin[], tokens: string[]): Goal | null {
  if (goals.length === 0) return null
  const phrase = ` ${tokens.join(' ')} `
  const named = goals.find((goal) => {
    const titleTokens = tokensOf(goal.title).filter((token) => token.length > 3)
    return titleTokens.some((token) => phrase.includes(` ${token} `))
  })
  if (named) return named

  const latest = [...checkins].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0]
  if (latest) {
    const fromLatest = goals.find((goal) => goal.id === latest.goalId)
    if (fromLatest) return fromLatest
  }
  return goals[0]
}

export function buildChatReply(params: {
  profile: Profile
  goals: Goal[]
  checkins: Checkin[]
  userText: string
}): string {
  const { profile, goals, checkins, userText } = params
  const locale = profile.locale
  const copy = CHAT_COPY[locale] ?? CHAT_COPY.en
  const dict = getDictionary(locale)
  const tokens = tokensOf(userText)
  const goal = pickGoal(goals, checkins, tokens)

  const context: Record<string, string> = {
    name: profile.name,
    goal: goal?.title ?? dict['goal.tinyLabel'],
    tiny: goal?.tinyVersion ?? dict['goal.tinyLabel'],
    why: goal ? stripEnd(goal.why) : '',
    nextTarget: String(goal ? Math.max(1, goal.targetPerWeek - 1) : 2),
    nextAttempt: String(goal ? goal.attempt + 1 : 1),
    checkin: dict['goal.checkin'],
    add: dict['goals.add'],
  }

  if (matches(tokens, [...KEYWORDS.crisis])) return copy.crisis
  if (matches(tokens, [...KEYWORDS.identity])) return copy.identity
  if (matches(tokens, [...KEYWORDS.easier])) {
    if (!goal) return copy.none
    return interpolate(goal.targetPerWeek <= 1 ? copy.easierOne : copy.easier, context)
  }
  if (matches(tokens, [...KEYWORDS.restart])) return goal ? interpolate(copy.restart, context) : copy.none
  if (matches(tokens, [...KEYWORDS.slip])) return goal ? interpolate(copy.slip, context) : copy.slipNoGoal
  if (matches(tokens, [...KEYWORDS.win])) return goal ? interpolate(copy.win, context) : copy.none
  if (matches(tokens, [...KEYWORDS.motivation])) {
    return goal ? interpolate(copy.motivation, context) : copy.none
  }
  if (matches(tokens, [...KEYWORDS.advice])) return goal ? interpolate(copy.advice, context) : copy.none
  if (matches(tokens, [...KEYWORDS.thanks])) return copy.thanks

  const isGreeting =
    tokens.length <= 6 &&
    tokens.length > 0 &&
    (KEYWORDS.greeting as readonly string[]).some((word) => normalize(word) === tokens[0])
  if (isGreeting) return interpolate(copy.greeting, context)

  if (!goal) return copy.none
  const hash = tokens.reduce((sum, token) => sum + token.length + token.charCodeAt(0), 0)
  return interpolate(hash % 2 === 0 ? copy.defaultA : copy.defaultB, context)
}

/** Localized small-first-step suggestions used when a model is unavailable. */
export const TOPIC_TINY: Record<Locale, Record<Goal['icon'], string>> = {
  en: {
    move: 'Take a 5-minute walk, or stand up and stretch for 2 minutes.',
    book: 'Read one page — paper or screen.',
    mind: 'Take three slow breaths, or write one sentence about today.',
    sleep: 'Put your phone away 10 minutes before bed tonight.',
    money: 'Move a small amount into savings — even the price of a coffee.',
    create: 'Spend 5 minutes on the thing — one sketch, one note, one paragraph.',
    food: 'Add a glass of water or one vegetable to your next meal.',
    connect: 'Send one message to someone you like.',
  },
  es: {
    move: 'Camina 5 minutos o levántate y estira 2 minutos.',
    book: 'Lee una página, en papel o en pantalla.',
    mind: 'Respira hondo tres veces o escribe una frase sobre tu día.',
    sleep: 'Guarda el celular 10 minutos antes de dormir.',
    money: 'Pasa una cantidad pequeña a ahorros, aunque sea un café.',
    create: 'Dedica 5 minutos: un boceto, una nota o un párrafo.',
    food: 'Suma un vaso de agua o una verdura a tu próxima comida.',
    connect: 'Manda un mensaje a alguien que quieras.',
  },
  hi: {
    move: '5 मिनट टहलो, या 2 मिनट खड़े होकर स्ट्रेच करो।',
    book: 'एक पन्ना पढ़ो — कागज़ पर या स्क्रीन पर।',
    mind: 'तीन धीमी साँसें लो, या आज के बारे में एक वाक्य लिखो।',
    sleep: 'सोने से 10 मिनट पहले फ़ोन दूर रखो।',
    money: 'थोड़ी-सी रकम बचत में डालो — एक कप चाय जितनी भी।',
    create: '5 मिनट उस चीज़ पर दो — एक स्केच, एक नोट या एक पैराग्राफ़।',
    food: 'अगले खाने में एक गिलास पानी या एक सब्ज़ी जोड़ो।',
    connect: 'किसी अपने को एक मैसेज भेजो।',
  },
  fr: {
    move: 'Marche 5 minutes, ou lève-toi et étire-toi 2 minutes.',
    book: 'Lis une page — papier ou écran.',
    mind: 'Fais trois respirations lentes, ou écris une phrase sur ta journée.',
    sleep: 'Range ton téléphone 10 minutes avant de dormir.',
    money: 'Mets un petit montant de côté — même le prix d’un café.',
    create: 'Passe 5 minutes dessus : un croquis, une note ou un paragraphe.',
    food: 'Ajoute un verre d’eau ou un légume à ton prochain repas.',
    connect: 'Envoie un message à quelqu’un que tu aimes bien.',
  },
  pt: {
    move: 'Caminhe 5 minutos, ou levante e alongue por 2 minutos.',
    book: 'Leia uma página — no papel ou na tela.',
    mind: 'Respire fundo três vezes ou escreva uma frase sobre o seu dia.',
    sleep: 'Deixe o celular longe 10 minutos antes de dormir.',
    money: 'Guarde um valor pequeno — mesmo o preço de um café.',
    create: 'Fique 5 minutos nisso: um rascunho, uma nota ou um parágrafo.',
    food: 'Adicione um copo de água ou um legume à próxima refeição.',
    connect: 'Mande uma mensagem para alguém de quem você gosta.',
  },
  de: {
    move: 'Geh 5 Minuten spazieren oder steh auf und streck dich 2 Minuten.',
    book: 'Lies eine Seite — auf Papier oder am Bildschirm.',
    mind: 'Atme dreimal langsam durch oder schreib einen Satz über heute.',
    sleep: 'Leg dein Handy heute 10 Minuten vor dem Schlafen weg.',
    money: 'Leg einen kleinen Betrag zurück — selbst den Preis eines Kaffees.',
    create: 'Verbring 5 Minuten damit: eine Skizze, eine Notiz, ein Absatz.',
    food: 'Gib ein Glas Wasser oder ein Gemüse zu deiner nächsten Mahlzeit.',
    connect: 'Schick jemandem, den du magst, eine Nachricht.',
  },
}

export const LOCALIZED_PLAN_PREFIX: Record<Locale, { ifThen: string; coachNote: string }> = {
  en: {
    ifThen: 'If I feel low on energy, then I will do the tiny version and count it as a win.',
    coachNote:
      'This is deliberately small. On a good week you can do more; on a bad week, the tiny version still counts.',
  },
  es: {
    ifThen: 'Si me siento sin energía, haré la versión mínima y la contaré como logro.',
    coachNote:
      'Es pequeño a propósito. En una buena semana puedes hacer más; en una mala, la versión mínima igual cuenta.',
  },
  hi: {
    ifThen: 'अगर एनर्जी कम लगे, तो मैं छोटा वर्शन करूँगा और उसे भी जीत मानूँगा।',
    coachNote:
      'यह जानबूझकर छोटा रखा है। अच्छे हफ़्ते में ज़्यादा कर सकते हो; बुरे हफ़्ते में छोटा वर्शन भी गिना जाएगा।',
  },
  fr: {
    ifThen: 'Si je me sens à plat, alors je fais la toute petite version et je la compte comme une réussite.',
    coachNote:
      'C’est petit exprès. Une bonne semaine, tu peux faire plus ; une mauvaise semaine, la version minuscule compte quand même.',
  },
  pt: {
    ifThen: 'Se eu estiver sem energia, faço a versão mínima e conto como vitória.',
    coachNote:
      'É pequeno de propósito. Numa semana boa dá pra fazer mais; numa semana ruim, a versão mínima ainda conta.',
  },
  de: {
    ifThen: 'Wenn ich mich schlapp fühle, mache ich die Mini-Version und zähle sie als Erfolg.',
    coachNote:
      'Das ist absichtlich klein. In einer guten Woche geht mehr; in einer schlechten zählt die Mini-Version trotzdem.',
  },
}

export function topicTiny(icon: Goal['icon'], locale: Locale) {
  return (TOPIC_TINY[locale] ?? TOPIC_TINY.en)[icon] ?? TOPIC_TINY.en.mind
}

// Compile-time guard that the dictionary keys used above exist in every locale.
const _engineKeyCheck: TranslationKey[] = ['goal.checkin', 'goals.add', 'goal.tinyLabel']
void _engineKeyCheck
