import type {
  EvaluationResult,
  LanguageMode,
  RubricPoint,
  TranscriptToken,
  VivaQuestion,
} from '@/types/viva'

/**
 * Common Indian English phonetic variations & STT mishearings mapped to canonical CS terminology.
 * Grading rewards technical semantic accuracy over accent or pronunciation.
 */
const PHONETIC_NORMALIZATION_MAP: Array<[RegExp, string, string]> = [
  [/\bisk[- ]?eduler\b/gi, 'scheduler', 'isk-eduler → scheduler'],
  [/\bischeduler\b/gi, 'scheduler', 'ischeduler → scheduler'],
  [/\bskeduler\b/gi, 'scheduler', 'skeduler → scheduler'],
  [/\bsheduler\b/gi, 'scheduler', 'sheduler → scheduler'],
  [/\bchain in\b/gi, 'chaining', 'chain in → chaining'],
  [/\bshaining\b/gi, 'chaining', 'shaining → chaining'],
  [/\blink list\b/gi, 'linked list', 'link list → linked list'],
  [/\blinkedlist\b/gi, 'linked list', 'linkedlist → linked list'],
  [/\blinear proving\b/gi, 'linear probing', 'linear proving → linear probing'],
  [/\bopen address\b/gi, 'open addressing', 'open address → open addressing'],
  [/\bopen dressing\b/gi, 'open addressing', 'open dressing → open addressing'],
  [/\bclastering\b/gi, 'clustering', 'clastering → clustering'],
  [/\bal[- ]?go[- ]?ri[- ]?dam\b/gi, 'algorithm', 'algoridam → algorithm'],
  [/\balgoridam\b/gi, 'algorithm', 'algoridam → algorithm'],
  [/\bo of log n\b/gi, 'o(log n)', 'o of log n → O(log n)'],
  [/\border of log n\b/gi, 'o(log n)', 'order of log n → O(log n)'],
  [/\blog in\b/gi, 'log n', 'log in → log n'],
  [/\bn login\b/gi, 'n log n', 'n login → n log n'],
  [/\bn square\b/gi, 'o(n^2)', 'n square → O(n²)'],
  [/\bshorted\b/gi, 'sorted', 'shorted → sorted'],
  [/\bmemorization\b/gi, 'memoization', 'memorization → memoization'],
  [/\bmemoisation\b/gi, 'memoization', 'memoisation → memoization'],
  [/\bmewtex\b/gi, 'mutex', 'mewtex → mutex'],
  [/\bsemafore\b/gi, 'semaphore', 'semafore → semaphore'],
  [/\bdedlock\b/gi, 'deadlock', 'dedlock → deadlock'],
  [/\bdead lock\b/gi, 'deadlock', 'dead lock → deadlock'],
  [/\bnormalisation\b/gi, 'normalization', 'normalisation → normalization'],
  [/\bpolymorphisam\b/gi, 'polymorphism', 'polymorphisam → polymorphism'],
  [/\brecursan\b/gi, 'recursion', 'recursan → recursion'],
  [/\bcashe\b/gi, 'cache', 'cashe → cache'],
  [/\bhas table\b/gi, 'hash table', 'has table → hash table'],
  [/\bsyn ack\b/gi, 'syn-ack', 'syn ack → SYN-ACK'],
  [/\bpreemtive\b/gi, 'preemptive', 'preemtive → preemptive'],
  [/\bpre-emptive\b/gi, 'preemptive', 'pre-emptive → preemptive'],
]

/**
 * Vernacular glue words in Hinglish, Kanglish, and Tanglish that are stripped internally
 * without penalizing technical grading.
 */
const VERNACULAR_GLUE_WORDS = new Set([
  // Hinglish
  'mein',
  'me',
  'hota',
  'hoti',
  'hai',
  'hain',
  'karte',
  'karta',
  'karti',
  'aur',
  'toh',
  'jab',
  'agar',
  'phir',
  'ke',
  'ka',
  'ki',
  'se',
  'par',
  'liye',
  'chahiye',
  'hone',
  'badh',
  'jaye',
  'andar',
  'dhundte',
  'jaise',
  'nahi',
  'karne',
  'deta',
  'rakhta',
  'baad',
  'har',
  // Kanglish
  'alli',
  'irbeku',
  'matte',
  'adre',
  'aadre',
  'aadaaga',
  'madtare',
  'madutte',
  'aagutte',
  'olage',
  'jasthi',
  'jote',
  'madi',
  'inda',
  'mele',
  'tanka',
  'aagbeku',
  'aagade',
  'nodutte',
  'aadmele',
  'aadru',
  'illa',
  'beku',
  'idu',
  // Tanglish
  'la',
  'irukum',
  'irukanum',
  'irundha',
  'pannum',
  'pannuvom',
  'panni',
  'aprom',
  'aana',
  'vandha',
  'varum',
  'kooda',
  'vachu',
  'ah',
  'lerndhu',
  'mudinja',
  'aagum',
  'varaikum',
  'na',
  'aagama',
  'paathukum',
  'panna',
  'aanalum',
])

const FILLER_PHRASES = [
  'you know',
  'kind of',
  'sort of',
  'i mean',
]

const FILLER_WORDS = new Set([
  'basically',
  'um',
  'umm',
  'uh',
  'uhh',
  'like',
  'actually',
  'literally',
  'matlab',
  'andre',
  'vandhu',
])

/**
 * Words that frequently suffer from noisy hostel / canteen STT confusion
 * and should be underlined so students can tap to fix inline.
 */
const SUSPECT_LOW_CONFIDENCE_WORDS = new Set([
  'isk-eduler',
  'ischeduler',
  'skeduler',
  'sheduler',
  'shaining',
  'proving',
  'clastering',
  'algoridam',
  'shorted',
  'login',
  'memorization',
  'mewtex',
  'semafore',
  'dedlock',
  'cashe',
  'preemtive',
  'recursan',
  'polymorphisam',
  'has',
  'dressing',
])

export function normalizeIndianTechnicalSpeech(raw: string): {
  normalized: string
  appliedNotes: string[]
} {
  let text = raw.toLowerCase()
  const appliedNotes: string[] = []

  for (const [pattern, replacement, note] of PHONETIC_NORMALIZATION_MAP) {
    if (pattern.test(text)) {
      text = text.replace(pattern, replacement)
      appliedNotes.push(note)
    }
  }

  return { normalized: text, appliedNotes }
}

export function stripVernacularGlue(text: string): string {
  return text
    .split(/\s+/)
    .filter((word) => {
      const clean = word.replace(/[^a-z0-9()+-]/gi, '').toLowerCase()
      return clean.length > 0 && !VERNACULAR_GLUE_WORDS.has(clean)
    })
    .join(' ')
}

export function detectFillers(transcript: string): {
  fillerCount: number
  fillersFound: string[]
} {
  const lower = transcript.toLowerCase()
  const found: string[] = []

  for (const phrase of FILLER_PHRASES) {
    const regex = new RegExp(`\\b${phrase.replace(/\s+/g, '\\s+')}\\b`, 'g')
    const matches = lower.match(regex)
    if (matches) {
      for (let i = 0; i < matches.length; i++) {
        found.push(phrase)
      }
    }
  }

  const words = lower.match(/[a-z']+/g) ?? []
  for (const w of words) {
    if (FILLER_WORDS.has(w)) {
      found.push(w)
    }
  }

  return {
    fillerCount: found.length,
    fillersFound: found,
  }
}

export function tokenizeTranscript(
  transcript: string,
  noiseDetected: boolean,
  existingTokens?: TranscriptToken[]
): TranscriptToken[] {
  const rawWords = transcript.trim().split(/\s+/).filter(Boolean)
  if (rawWords.length === 0) return []

  return rawWords.map((word, idx) => {
    const clean = word.replace(/[^a-z0-9-]/gi, '').toLowerCase()
    const prev = existingTokens?.[idx]
    if (prev && prev.edited && prev.text === word) {
      return {
        ...prev,
        confidence: 0.99,
        isLowConfidence: false,
      }
    }

    let confidence = noiseDetected ? 0.82 : 0.95
    let isLowConfidence = false
    let suggestedFix: string | undefined

    if (SUSPECT_LOW_CONFIDENCE_WORDS.has(clean)) {
      confidence = 0.52
      isLowConfidence = true
      for (const [pattern, replacement] of PHONETIC_NORMALIZATION_MAP) {
        if (pattern.test(clean)) {
          suggestedFix = replacement
          break
        }
      }
    } else if (noiseDetected && clean.length >= 7 && idx % 5 === 2) {
      confidence = 0.64
      isLowConfidence = true
    } else if (word.includes('?') || word.includes('[')) {
      confidence = 0.45
      isLowConfidence = true
    }

    return {
      id: `tok-${idx}-${clean}`,
      text: word,
      confidence,
      isLowConfidence,
      suggestedFix,
      edited: prev?.edited ?? false,
    }
  })
}

function matchRubricPoint(
  point: RubricPoint,
  normalizedFull: string,
  cleanedTechnical: string
): { matched: boolean; note?: string } {
  const haystack = `${normalizedFull} ${cleanedTechnical}`

  for (const kw of point.keywords) {
    const target = kw.toLowerCase()
    if (haystack.includes(target)) {
      return { matched: true, note: `Matched "${kw}"` }
    }
    // Check multi-word keyword partial semantic hit (all content words >= 3 chars present)
    const parts = target.split(/\s+/).filter((p) => p.length >= 3)
    if (parts.length >= 2 && parts.every((part) => haystack.includes(part))) {
      return { matched: true, note: `Semantic match for "${kw}"` }
    }
  }

  if (point.phoneticVariants) {
    for (const variant of point.phoneticVariants) {
      if (normalizedFull.includes(variant.toLowerCase())) {
        return {
          matched: true,
          note: `Accepted Indian phonetic match ("${variant}")`,
        }
      }
    }
  }

  return { matched: false }
}

export function buildSpokenCritique(params: {
  coveredPoints: string[]
  missedPoints: string[]
  score: number
  isLastQuestion: boolean
  nextQuestionNumber: number
  languageMode: LanguageMode
}): string {
  const {
    coveredPoints,
    missedPoints,
    score,
    isLastQuestion,
    nextQuestionNumber,
  } = params

  const shortLabel = (label: string) => {
    const cleaned = label.replace(/\s*\([^)]*\)/g, '').trim()
    return cleaned.length > 52 ? `${cleaned.slice(0, 49)}...` : cleaned
  }

  const nextCue = isLastQuestion
    ? 'Let us check your final viva score summary!'
    : `Let's move to question ${nextQuestionNumber}.`

  if (score >= 95 || missedPoints.length === 0) {
    const highlight = coveredPoints[0] ? shortLabel(coveredPoints[0]) : 'every key concept'
    return `Excellent viva answer—you nailed ${highlight} and covered all rubric points clearly! ${nextCue}`
  }

  if (coveredPoints.length > 0 && missedPoints.length > 0) {
    return `Good explanation of ${shortLabel(coveredPoints[0])}! You missed ${shortLabel(missedPoints[0])}, so include that in interviews. ${nextCue}`
  }

  return `Nice attempt, though the key rubric point ${shortLabel(missedPoints[0] ?? 'core definition')} was missing. Tap Try Again or check the hint to sharpen your explanation.`
}

export function buildModelEnglishAnswer(question: VivaQuestion): string {
  // Build a fluent, interview-ready spoken English answer incorporating every rubric point cleanly
  const points = question.rubric.map((r) => {
    const cleaned = r.label.trim().replace(/\.$/, '')
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
  })

  if (points.length === 0) {
    return question.hint || 'State the core definition clearly, explain how it works step by step, and give one practical example.'
  }

  if (points.length === 1) {
    return `To answer clearly in an interview: ${points[0]}.`
  }

  const first = points[0]
  const middle = points.slice(1, -1)
  const last = points[points.length - 1]

  const sentences: string[] = [`First, ${first.charAt(0).toLowerCase()}${first.slice(1)}.`]
  if (middle.length > 0) {
    const middleJoined = middle
      .map((m) => `${m.charAt(0).toLowerCase()}${m.slice(1)}`)
      .join(', and ')
    sentences.push(`Additionally, ${middleJoined}.`)
  }
  sentences.push(`Finally, ${last.charAt(0).toLowerCase()}${last.slice(1)}.`)

  return sentences.join(' ')
}

export interface EnglishRepetitionResult {
  spokenText: string
  matchPct: number
  wordResults: Array<{ word: string; matched: boolean }>
  feedback: string
}

export function evaluateEnglishRepetition(
  spokenText: string,
  modelAnswer: string
): EnglishRepetitionResult {
  const { normalized } = normalizeIndianTechnicalSpeech(spokenText)
  const spokenSet = new Set(
    normalized
      .replace(/[^a-z0-9\s-]/gi, ' ')
      .split(/\s+/)
      .filter(Boolean)
  )

  const modelWords = modelAnswer.trim().split(/\s+/).filter(Boolean)
  let totalMeaningful = 0
  let matchedMeaningful = 0

  const wordResults = modelWords.map((word) => {
    const clean = word.replace(/[^a-z0-9-]/gi, '').toLowerCase()
    const isShortConnector = clean.length <= 2
    const matched = clean.length === 0 || spokenSet.has(clean)
    if (!isShortConnector && clean.length > 0) {
      totalMeaningful++
      if (matched) matchedMeaningful++
    }
    return { word, matched }
  })

  const matchPct =
    totalMeaningful > 0
      ? Math.round((matchedMeaningful / totalMeaningful) * 100)
      : 0

  let feedback =
    'Good practice! Listen at 0.82× speed and repeat the highlighted words smoothly.'
  if (matchPct >= 85) {
    feedback =
      'Excellent spoken English! Your phrasing and technical vocabulary sounded confident and interview-ready.'
  } else if (matchPct >= 60) {
    feedback =
      'Nice improvement! Try repeating one more time to nail the remaining grey words smoothly.'
  }

  return {
    spokenText: spokenText.trim(),
    matchPct,
    wordResults,
    feedback,
  }
}

export function evaluateTranscriptLocally(params: {
  transcript: string
  question: VivaQuestion
  durationSec: number
  languageMode: LanguageMode
  noiseDetected?: boolean
  aiMode?: 'live' | 'demo'
  questionIndex?: number
  totalQuestions?: number
  existingTokens?: TranscriptToken[]
  feedbackAudioUrl?: string | null
  modelEnglishAnswer?: string
}): EvaluationResult {
  const {
    transcript,
    question,
    durationSec,
    languageMode,
    noiseDetected = false,
    aiMode = 'demo',
    questionIndex = 0,
    totalQuestions = 5,
    existingTokens,
    feedbackAudioUrl = null,
    modelEnglishAnswer,
  } = params

  const cleanTranscript = transcript.trim()
  const { normalized, appliedNotes } = normalizeIndianTechnicalSpeech(cleanTranscript)
  const technicalOnly = stripVernacularGlue(normalized)

  const coveredPoints: string[] = []
  const missedPoints: string[] = []
  const matchedNotes: Record<string, string> = {}

  for (const point of question.rubric) {
    const res = matchRubricPoint(point, normalized, technicalOnly)
    if (res.matched) {
      coveredPoints.push(point.label)
      if (res.note) {
        matchedNotes[point.label] = res.note
      }
    } else {
      missedPoints.push(point.label)
    }
  }

  if (appliedNotes.length > 0 && coveredPoints.length > 0) {
    const first = coveredPoints[0]
    matchedNotes[first] = `${matchedNotes[first] ?? 'Matched'} • Phonetic: ${appliedNotes[0]}`
  }

  const totalPoints = Math.max(question.rubric.length, 1)
  const score = Math.round((coveredPoints.length / totalPoints) * 100)

  const wordCount = cleanTranscript.split(/\s+/).filter(Boolean).length
  const safeSeconds = Math.max(durationSec, 2)
  const wpm = Math.min(260, Math.max(25, Math.round((wordCount / safeSeconds) * 60)))

  const { fillerCount, fillersFound } = detectFillers(cleanTranscript)
  const tokens = tokenizeTranscript(cleanTranscript, noiseDetected, existingTokens)
  const lowConfidenceDetected =
    noiseDetected || tokens.some((token) => token.isLowConfidence)

  const feedbackText = buildSpokenCritique({
    coveredPoints,
    missedPoints,
    score,
    isLastQuestion: questionIndex + 1 >= totalQuestions,
    nextQuestionNumber: questionIndex + 2,
    languageMode,
  })

  return {
    transcript: cleanTranscript,
    tokens,
    coveredPoints,
    missedPoints,
    matchedNotes,
    wpm,
    fillerCount,
    fillersFound,
    feedbackText,
    feedbackAudioUrl,
    modelEnglishAnswer: modelEnglishAnswer ?? buildModelEnglishAnswer(question),
    score,
    lowConfidenceDetected,
    noiseDetected,
    aiMode,
    durationSec: safeSeconds,
  }
}

/**
 * Generates realistic fallback transcript when no microphone/STT or API key is available,
 * letting students or reviewers test the full inline word-edit & rubric scoring loop.
 */
export function getDemoTranscriptForQuestion(
  question: VivaQuestion,
  languageMode: LanguageMode
): string {
  const curatedSample = question.sampleAnswers?.[languageMode]
  if (curatedSample) return curatedSample

  const r1 = question.rubric[0]?.keywords[0] ?? 'core concept'
  const r2 = question.rubric[1]?.keywords[0] ?? 'algorithm'
  const r3 = question.rubric[2]?.keywords[0]

  if (languageMode === 'hinglish') {
    return `Sir basically isme ${r1} use hota hai aur ${r2} ke through performance improve karte hain${r3 ? `, um, aur ${r3} bhi important hai` : ''}.`
  }
  if (languageMode === 'kanglish') {
    return `Sir basically idu ${r1} use madutte matte ${r2} inda efficient aagutte${r3 ? `, um, ${r3} kooda mukhya` : ''}.`
  }
  if (languageMode === 'tanglish') {
    return `Sir basically idhula ${r1} use pannum aprom ${r2} vachu fast ah work aagum${r3 ? `, um, ${r3} romba important` : ''}.`
  }

  return `Basically sir, this works using ${r1} and leverages ${r2} to maintain efficiency${r3 ? `, um, while also accounting for ${r3}` : ''}.`
}
