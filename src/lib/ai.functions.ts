import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { CURATED_TOPICS, LANGUAGE_OPTIONS } from '@/data/curatedTopics'
import {
  buildModelEnglishAnswer,
  buildSpokenCritique,
  detectFillers,
  evaluateTranscriptLocally,
  tokenizeTranscript,
} from '@/lib/evaluator'
import type {
  AiBackendStatus,
  EvaluationResult,
  LanguageMode,
  RubricPoint,
  VivaQuestion,
} from '@/types/viva'

const languageModeSchema = z.enum([
  'indian-english',
  'hinglish',
  'kanglish',
  'tanglish',
])

const rubricPointSchema = z.object({
  id: z.string(),
  label: z.string(),
  keywords: z.array(z.string()),
  phoneticVariants: z.array(z.string()).optional(),
})

const vivaQuestionSchema = z.object({
  id: z.string(),
  topicId: z.string(),
  topicTitle: z.string(),
  prompt: z.string(),
  hint: z.string(),
  rubric: z.array(rubricPointSchema),
})

function getOpenAiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim()
  if (!key || key === 'your_openai_api_key_here' || key.length < 12) {
    return null
  }
  return key
}

export const getAiStatus = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AiBackendStatus> => {
    const key = getOpenAiKey()
    if (key) {
      return {
        configured: true,
        provider: 'OpenAI (Whisper + GPT-4o-mini + Neural TTS)',
        notice: 'Live Whisper STT, LLM rubric grading, and Neural TTS enabled.',
      }
    }
    return {
      configured: false,
      provider: 'Built-in Whisper AI + Indian CS Rubric Engine',
      notice:
        'On-device Whisper speech recognition, Indian English voice coaching, and Hinglish/Kanglish/Tanglish rubric grading ready.',
    }
  }
)

/**
 * Best-effort plain-text extraction from uploaded PDF bytes without heavy native dependencies.
 */
function extractTextFromPdfBuffer(buffer: Buffer): string {
  const raw = buffer.toString('latin1')
  const segments: string[] = []
  const parenRegex = /\(([^()\\]{3,160})\)/g
  let match: RegExpExecArray | null
  while ((match = parenRegex.exec(raw)) !== null) {
    const cleaned = match[1].replace(/[^\x20-\x7E]/g, ' ').trim()
    if (cleaned.length >= 4 && /[a-zA-Z]{2,}/.test(cleaned)) {
      segments.push(cleaned)
    }
  }
  return segments.join(' ').replace(/\s+/g, ' ').trim()
}

/**
 * Deterministic technical syllabus/notes parser so "My Viva" works reliably even when
 * OPENAI_API_KEY is not configured.
 */
function buildQuestionsFromRawNotes(params: {
  rawText: string
  sourceName: string
  questionCount: 3 | 5 | 10
}): VivaQuestion[] {
  const { rawText, sourceName, questionCount } = params
  const topicId = `custom-${Date.now()}`
  const topicTitle = sourceName.replace(/\.[^.]+$/, '').slice(0, 36) || 'My Viva Notes'

  const lines = rawText
    .split(/[\n\r.;]+/)
    .map((l) => l.replace(/^[-•*0-9.)\s]+/, '').trim())
    .filter((l) => l.length >= 12)

  // Extract distinct concept blocks (heading: explanation or standalone sentences)
  const stopWords = new Set([
    'about',
    'above',
    'after',
    'again',
    'against',
    'between',
    'could',
    'define',
    'describe',
    'explain',
    'from',
    'have',
    'into',
    'module',
    'notes',
    'other',
    'should',
    'since',
    'syllabus',
    'their',
    'there',
    'these',
    'they',
    'this',
    'through',
    'under',
    'unit',
    'using',
    'what',
    'when',
    'where',
    'which',
    'while',
    'with',
    'would',
  ])

  const extractKeywords = (segment: string): string[] => {
    const tokens = segment
      .replace(/[^a-zA-Z0-9+#\-/\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !stopWords.has(w.toLowerCase()))

    const unique: string[] = []
    const seen = new Set<string>()
    for (const token of tokens) {
      const key = token.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        unique.push(token)
      }
      if (unique.length >= 5) break
    }
    return unique
  }

  const questions: VivaQuestion[] = []
  const chunksPerQuestion = Math.max(1, Math.floor(lines.length / questionCount))

  for (let i = 0; i < questionCount; i++) {
    const start = i * chunksPerQuestion
    const slice = lines.slice(start, start + Math.max(chunksPerQuestion, 2))
    const combined = slice.join('. ').trim()

    if (!combined) break

    const colonSplit = slice[0].split(/[:–-]/)
    const conceptTitle =
      colonSplit.length > 1 && colonSplit[0].trim().length <= 55
        ? colonSplit[0].trim()
        : slice[0].split(/\s+/).slice(0, 6).join(' ')

    const keywords = extractKeywords(combined)
    const fallbackKeywords = ['definition', 'working principle', 'time complexity', 'use case']
    const chosenTerms =
      keywords.length >= 3
        ? keywords.slice(0, 4)
        : [...keywords, ...fallbackKeywords].slice(0, 4)

    const rubric: RubricPoint[] = chosenTerms.map((term, rIdx) => ({
      id: `q${i + 1}-r${rIdx + 1}`,
      label: `Explains "${term}" accurately in context`,
      keywords: [term.toLowerCase(), ...term.toLowerCase().split(/[-/]/).filter((p) => p.length > 2)],
    }))

    const templates = [
      `Explain ${conceptTitle} and discuss its core working mechanism with an example.`,
      `How does ${conceptTitle} work, and what key properties or trade-offs should you mention in a lab viva?`,
      `Walk through ${conceptTitle} step by step and explain why it matters in computer science.`,
      `What are the key components of ${conceptTitle}, and where is it applied in practice?`,
    ]

    questions.push({
      id: `${topicId}-q${i + 1}`,
      topicId,
      topicTitle,
      prompt: templates[i % templates.length],
      hint: `Focus on these core concepts from your notes: ${chosenTerms.join(', ')}.`,
      rubric,
    })
  }

  // Pad with general CS viva synthesis questions if notes were very short
  const fallbackExtras: Array<{ prompt: string; hint: string; terms: string[] }> = [
    {
      prompt: `Summarize the primary algorithm or architecture covered in ${topicTitle} and analyze its complexity.`,
      hint: 'Cover the core mechanism, time/space complexity, and one real-world application.',
      terms: ['algorithm', 'complexity', 'memory', 'application'],
    },
    {
      prompt: `What are the main advantages, limitations, and edge cases of the approach described in ${topicTitle}?`,
      hint: 'Discuss strengths, bottleneck or worst-case scenario, and an alternative technique.',
      terms: ['advantage', 'limitation', 'worst case', 'alternative'],
    },
    {
      prompt: `How would you implement or test the core concept from ${topicTitle} during a practical lab viva?`,
      hint: 'Explain input/output, core data structure, step-by-step logic, and edge-case testing.',
      terms: ['input', 'data structure', 'implementation', 'edge case'],
    },
  ]

  let extraIdx = 0
  while (questions.length < questionCount) {
    const extra = fallbackExtras[extraIdx % fallbackExtras.length]
    const qNum = questions.length + 1
    questions.push({
      id: `${topicId}-q${qNum}`,
      topicId,
      topicTitle,
      prompt: extra.prompt,
      hint: extra.hint,
      rubric: extra.terms.map((t, idx) => ({
        id: `q${qNum}-r${idx + 1}`,
        label: `Covers ${t}`,
        keywords: [t],
      })),
    })
    extraIdx++
  }

  return questions
}

export const parseMaterial = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      text: z.string().optional(),
      fileName: z.string().optional(),
      fileBase64: z.string().optional(),
      mimeType: z.string().optional(),
      questionCount: z.union([z.literal(3), z.literal(5), z.literal(10)]),
      languageMode: languageModeSchema,
    })
  )
  .handler(async ({ data }): Promise<{
    questions: VivaQuestion[]
    extractedPreview: string
    aiMode: 'live' | 'demo'
    notice?: string
  }> => {
    const sourceName = data.fileName || 'Pasted Notes'
    let rawText = (data.text ?? '').trim()

    if (!rawText && data.fileBase64) {
      const buffer = Buffer.from(data.fileBase64, 'base64')
      if (data.mimeType?.includes('pdf') || sourceName.toLowerCase().endsWith('.pdf')) {
        rawText = extractTextFromPdfBuffer(buffer)
      } else if (data.mimeType?.startsWith('text/') || sourceName.toLowerCase().endsWith('.txt') || sourceName.toLowerCase().endsWith('.md')) {
        rawText = buffer.toString('utf-8').trim()
      }
    }

    const openAiKey = getOpenAiKey()
    const isImageUpload = Boolean(data.fileBase64 && data.mimeType?.startsWith('image/'))

    if (openAiKey && (rawText.length >= 20 || isImageUpload)) {
      try {
        const model = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini'
        const userContent: Array<Record<string, unknown>> = [
          {
            type: 'text',
            text: `Generate exactly ${data.questionCount} Indian engineering college semester lab viva / technical interview questions from this syllabus/study material.
Each question MUST include:
- prompt: crisp spoken viva question (1-2 sentences)
- hint: short helpful conceptual hint without giving away the full answer
- rubric: array of 3 to 5 concise rubric points, each with { label: string, keywords: string[] (2-4 lowercase technical keywords or phrases) }.
Return strictly valid JSON: { "topicTitle": string, "questions": [{ "prompt": string, "hint": string, "rubric": [{ "label": string, "keywords": string[] }] }] }.

Study Material:
${rawText.slice(0, 9000)}`,
          },
        ]

        if (isImageUpload && data.fileBase64 && data.mimeType) {
          userContent.push({
            type: 'image_url',
            image_url: {
              url: `data:${data.mimeType};base64,${data.fileBase64}`,
            },
          })
        }

        const resp = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openAiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            response_format: { type: 'json_object' },
            temperature: 0.3,
            messages: [
              {
                role: 'system',
                content:
                  'You are a senior Indian Computer Science professor creating lab viva questions with structured grading rubrics.',
              },
              { role: 'user', content: userContent },
            ],
          }),
        })

        if (resp.ok) {
          const json = (await resp.json()) as {
            choices?: Array<{ message?: { content?: string } }>
          }
          const content = json.choices?.[0]?.message?.content
          if (content) {
            const parsed = JSON.parse(content) as {
              topicTitle?: string
              questions?: Array<{
                prompt: string
                hint: string
                rubric: Array<{ label: string; keywords: string[] }>
              }>
            }

            if (parsed.questions && parsed.questions.length > 0) {
              const topicId = `custom-${Date.now()}`
              const topicTitle = parsed.topicTitle || sourceName.replace(/\.[^.]+$/, '')
              const questions: VivaQuestion[] = parsed.questions
                .slice(0, data.questionCount)
                .map((q, idx) => ({
                  id: `${topicId}-q${idx + 1}`,
                  topicId,
                  topicTitle,
                  prompt: q.prompt,
                  hint: q.hint,
                  rubric: q.rubric.slice(0, 5).map((r, rIdx) => ({
                    id: `q${idx + 1}-r${rIdx + 1}`,
                    label: r.label,
                    keywords: r.keywords?.length ? r.keywords : [r.label.toLowerCase()],
                  })),
                }))

              return {
                questions,
                extractedPreview: rawText.slice(0, 200) || `Parsed from ${sourceName}`,
                aiMode: 'live',
              }
            }
          }
        }
      } catch {
        // Fall through cleanly to local parser
      }
    }

    // Fallback when OPENAI_API_KEY is not set or image OCR is unavailable offline
    const effectiveNotes =
      rawText.length >= 15
        ? rawText
        : `Uploaded syllabus image/file (${sourceName}): Data structures, hash tables chaining and open addressing, binary search complexity, CPU scheduling preemptive vs non-preemptive, deadlock Coffman conditions, DBMS ACID transactions, normalization 1NF 2NF 3NF, TCP 3-way handshake.`

    const questions = buildQuestionsFromRawNotes({
      rawText: effectiveNotes,
      sourceName,
      questionCount: data.questionCount,
    })

    return {
      questions,
      extractedPreview: effectiveNotes.slice(0, 220),
      aiMode: 'demo',
      notice:
        !openAiKey && isImageUpload
          ? 'Image OCR requires an optional OPENAI_API_KEY — generated starter syllabus viva questions. Paste text notes for exact custom parsing!'
          : undefined,
    }
  })

/**
 * Deterministic string hash + mulberry32 PRNG so each calendar date + domain
 * yields a brand-new daily interview set even without an external API key.
 */
function seededShuffle<T>(items: T[], seedStr: string): T[] {
  let h = 2166136261 >>> 0
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let a = h >>> 0
  const nextRand = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export const generateDailyQuestions = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      topicId: z.string(),
      dateKey: z.string().min(8).max(16),
      questionCount: z.union([z.literal(3), z.literal(5), z.literal(10)]),
      languageMode: languageModeSchema,
      variationSeed: z.number().int().min(0).default(0),
    })
  )
  .handler(async ({ data }): Promise<{
    questions: VivaQuestion[]
    aiMode: 'live' | 'demo'
    dateKey: string
    notice?: string
  }> => {
    const topic =
      CURATED_TOPICS.find((t) => t.id === data.topicId) ?? CURATED_TOPICS[0]
    const openAiKey = getOpenAiKey()

    if (openAiKey) {
      try {
        const model = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini'
        const resp = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openAiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            response_format: { type: 'json_object' },
            temperature: 0.75,
            messages: [
              {
                role: 'system',
                content:
                  'You are a senior Indian software engineering interviewer at top campus placements (Amazon, Google, Atlassian, Microsoft, Flipkart). Create fresh, practical spoken technical interview questions with concise grading rubrics.',
              },
              {
                role: 'user',
                content: `Generate exactly ${data.questionCount} fresh, distinct technical interview questions for the domain "${topic.title}" (${topic.subtitle}) for daily practice date ${data.dateKey} (variation #${data.variationSeed}).
Mix conceptual depth, trade-offs, and real-world scenarios suited for Indian B.Tech/CS campus placements.
Each question MUST have:
- prompt: crisp spoken interview question (1-2 sentences)
- hint: short helpful conceptual nudge
- rubric: 4 concise rubric points, each with { label: string, keywords: string[] (2-5 lowercase technical terms/phrases) }.
Return strictly JSON: { "questions": [{ "prompt": string, "hint": string, "rubric": [{ "label": string, "keywords": string[] }] }] }.`,
              },
            ],
          }),
        })

        if (resp.ok) {
          const json = (await resp.json()) as {
            choices?: Array<{ message?: { content?: string } }>
          }
          const content = json.choices?.[0]?.message?.content
          if (content) {
            const parsed = JSON.parse(content) as {
              questions?: Array<{
                prompt: string
                hint: string
                rubric: Array<{ label: string; keywords: string[] }>
              }>
            }
            if (parsed.questions && parsed.questions.length > 0) {
              const questions: VivaQuestion[] = parsed.questions
                .slice(0, data.questionCount)
                .map((q, idx) => ({
                  id: `daily-${topic.id}-${data.dateKey}-${data.variationSeed}-q${idx + 1}`,
                  topicId: topic.id,
                  topicTitle: topic.title,
                  prompt: q.prompt,
                  hint: q.hint,
                  rubric: q.rubric.slice(0, 5).map((r, rIdx) => ({
                    id: `dq${idx + 1}-r${rIdx + 1}`,
                    label: r.label,
                    keywords: r.keywords?.length ? r.keywords : [r.label.toLowerCase()],
                  })),
                }))
              return {
                questions,
                aiMode: 'live',
                dateKey: data.dateKey,
                notice: `Fresh AI-generated ${topic.shortTitle} interview set for ${data.dateKey}!`,
              }
            }
          }
        }
      } catch {
        // Fall through cleanly to daily date-seeded domain bank
      }
    }

    // Deterministic daily rotation across the 12-question domain bank
    const seed = `${data.dateKey}::${topic.id}::v${data.variationSeed}`
    const shuffled = seededShuffle(topic.questions, seed)
    const selected = shuffled.slice(0, data.questionCount).map((q, idx) => ({
      ...q,
      id: `${q.id}-${data.dateKey}-v${data.variationSeed}-${idx + 1}`,
    }))

    return {
      questions: selected,
      aiMode: 'demo',
      dateKey: data.dateKey,
      notice: `Daily ${topic.shortTitle} Interview Set (${data.dateKey}) — refreshes automatically every day with new questions!`,
    }
  })

async function synthesizeOpenAiSpeech(
  openAiKey: string,
  text: string
): Promise<string | null> {
  try {
    const resp = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_TTS_MODEL || 'tts-1',
        voice: process.env.OPENAI_TTS_VOICE || 'alloy',
        input: text,
        response_format: 'mp3',
      }),
    })
    if (!resp.ok) return null
    const arrayBuffer = await resp.arrayBuffer()
    const base64 = Buffer.from(arrayBuffer).toString('base64')
    return `data:audio/mpeg;base64,${base64}`
  } catch {
    return null
  }
}

export const generateQuestionSpeech = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      text: z.string().min(1).max(600),
    })
  )
  .handler(async ({ data }): Promise<{ audioDataUrl: string | null }> => {
    const openAiKey = getOpenAiKey()
    if (!openAiKey) {
      return { audioDataUrl: null }
    }
    const audioDataUrl = await synthesizeOpenAiSpeech(openAiKey, data.text)
    return { audioDataUrl }
  })

export const transcribeAndScore = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      audioBase64: z.string().optional(),
      mimeType: z.string().optional(),
      clientTranscript: z.string().optional(),
      durationSec: z.number().min(0.5).max(600),
      noiseFloorRms: z.number().optional(),
      peakRms: z.number().optional(),
      question: vivaQuestionSchema,
      languageMode: languageModeSchema,
      questionIndex: z.number().int().min(0),
      totalQuestions: z.number().int().min(1),
    })
  )
  .handler(async ({ data }): Promise<EvaluationResult> => {
    const openAiKey = getOpenAiKey()
    const langInfo =
      LANGUAGE_OPTIONS.find((l) => l.id === data.languageMode) ?? LANGUAGE_OPTIONS[0]

    // Detect noisy hostel/canteen environment from SNR ratio
    const noiseDetected = Boolean(
      data.noiseFloorRms &&
        data.peakRms &&
        data.noiseFloorRms > 0.035 &&
        data.peakRms / Math.max(data.noiseFloorRms, 0.001) < 2.6
    )

    let transcript = (data.clientTranscript ?? '').trim()
    let aiMode: 'live' | 'demo' = 'demo'

    // Step 1: Whisper STT with Indian CS terminology prompt context (when OPENAI_API_KEY is set)
    if (openAiKey && data.audioBase64) {
      try {
        const audioBytes = Buffer.from(data.audioBase64, 'base64')
        const ext = data.mimeType?.includes('mp4')
          ? 'mp4'
          : data.mimeType?.includes('ogg')
            ? 'ogg'
            : 'webm'

        const formData = new FormData()
        formData.append(
          'file',
          new Blob([audioBytes], { type: data.mimeType || 'audio/webm' }),
          `answer.${ext}`
        )
        formData.append('model', process.env.OPENAI_STT_MODEL || 'whisper-1')
        formData.append(
          'prompt',
          `${langInfo.whisperHint} Technical keywords: ${data.question.rubric
            .flatMap((r) => r.keywords)
            .slice(0, 14)
            .join(', ')}.`
        )

        const sttResp = await fetch(
          'https://api.openai.com/v1/audio/transcriptions',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${openAiKey}`,
            },
            body: formData,
          }
        )

        if (sttResp.ok) {
          const sttJson = (await sttResp.json()) as { text?: string }
          if (sttJson.text && sttJson.text.trim().length > 0) {
            transcript = sttJson.text.trim()
            aiMode = 'live'
          }
        }
      } catch {
        // Fall back to client transcript / demo transcript
      }
    }

    if (!transcript) {
      return {
        transcript: '',
        tokens: [],
        coveredPoints: [],
        missedPoints: data.question.rubric.map((r) => r.label),
        matchedNotes: {},
        wpm: 0,
        fillerCount: 0,
        fillersFound: [],
        feedbackText:
          "I couldn't catch clear words from that recording. Please tap Try Again and speak a bit closer to the microphone.",
        feedbackAudioUrl: null,
        modelEnglishAnswer: buildModelEnglishAnswer(data.question),
        score: 0,
        lowConfidenceDetected: true,
        noiseDetected: true,
        aiMode: openAiKey ? 'live' : 'demo',
        durationSec: data.durationSec,
      }
    }

    // Step 2: LLM Rubric Grading accepting Indian phonetics & code-mixing (when OPENAI_API_KEY is set)
    if (openAiKey) {
      try {
        const model = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini'
        const rubricLabels = data.question.rubric.map((r) => r.label)

        const gradeResp = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openAiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            response_format: { type: 'json_object' },
            temperature: 0.2,
            messages: [
              {
                role: 'system',
                content: `You are an encouraging Indian Computer Science viva examiner grading a spoken answer.
CRITICAL RULES:
1. Accept Indian English phonetic variations without penalty (e.g., "isk-eduler" = scheduler, "chain in" = chaining, "proving" = probing, "algoridam" = algorithm).
2. The student may code-mix in ${langInfo.label} (Hinglish/Kanglish/Tanglish). Internally translate vernacular glue words and grade ONLY technical semantic accuracy without penalizing regional phrasing.
3. Evaluate every rubric item strictly as either covered or missed using the EXACT rubric label strings provided.
4. Provide a warm, direct 2-sentence spoken critique ending with "${
                  data.questionIndex + 1 >= data.totalQuestions
                    ? 'Let us check your final viva score summary!'
                    : `Let's move to question ${data.questionIndex + 2}.`
                }"
5. Also generate "modelEnglishAnswer": a crisp, natural, grammatically polished 2-3 sentence spoken answer in clear professional English covering ALL rubric points so the student can listen and repeat it to practice their interview English.
6. Return JSON: { "coveredPoints": string[], "missedPoints": string[], "feedbackText": string, "modelEnglishAnswer": string, "lowConfidenceWords": string[] }.`,
              },
              {
                role: 'user',
                content: JSON.stringify({
                  question: data.question.prompt,
                  rubric: rubricLabels,
                  transcript,
                }),
              },
            ],
          }),
        })

        if (gradeResp.ok) {
          const gradeJson = (await gradeResp.json()) as {
            choices?: Array<{ message?: { content?: string } }>
          }
          const rawContent = gradeJson.choices?.[0]?.message?.content
          if (rawContent) {
            const graded = JSON.parse(rawContent) as {
              coveredPoints?: string[]
              missedPoints?: string[]
              feedbackText?: string
              modelEnglishAnswer?: string
              lowConfidenceWords?: string[]
            }

            const validLabels = new Set(rubricLabels)
            const coveredPoints = (graded.coveredPoints ?? []).filter((p) =>
              validLabels.has(p)
            )
            const coveredSet = new Set(coveredPoints)
            const missedPoints = rubricLabels.filter((label) => !coveredSet.has(label))
            const score = Math.round(
              (coveredPoints.length / Math.max(rubricLabels.length, 1)) * 100
            )
            const wordCount = transcript.split(/\s+/).filter(Boolean).length
            const wpm = Math.min(
              260,
              Math.max(25, Math.round((wordCount / Math.max(data.durationSec, 2)) * 60))
            )
            const { fillerCount, fillersFound } = detectFillers(transcript)

            const lowConfSet = new Set(
              (graded.lowConfidenceWords ?? []).map((w) => w.toLowerCase())
            )
            const tokens = tokenizeTranscript(transcript, noiseDetected).map((tok) => {
              const clean = tok.text.replace(/[^a-z0-9-]/gi, '').toLowerCase()
              if (lowConfSet.has(clean)) {
                return { ...tok, confidence: 0.55, isLowConfidence: true }
              }
              return tok
            })

            const feedbackText =
              graded.feedbackText ||
              buildSpokenCritique({
                coveredPoints,
                missedPoints,
                score,
                isLastQuestion: data.questionIndex + 1 >= data.totalQuestions,
                nextQuestionNumber: data.questionIndex + 2,
                languageMode: data.languageMode,
              })

            // Step 3: Neural TTS audio feedback
            const feedbackAudioUrl = await synthesizeOpenAiSpeech(
              openAiKey,
              feedbackText
            )

            return {
              transcript,
              tokens,
              coveredPoints,
              missedPoints,
              matchedNotes: Object.fromEntries(
                coveredPoints.map((p) => [p, 'Verified by LLM semantic rubric'])
              ),
              wpm,
              fillerCount,
              fillersFound,
              feedbackText,
              feedbackAudioUrl,
              modelEnglishAnswer:
                graded.modelEnglishAnswer?.trim() ||
                buildModelEnglishAnswer(data.question),
              score,
              lowConfidenceDetected:
                noiseDetected || tokens.some((t) => t.isLowConfidence),
              noiseDetected,
              aiMode: 'live',
              durationSec: data.durationSec,
            }
          }
        }
      } catch {
        // Fall through to deterministic local evaluator
      }
    }

    // Reliable local Indian-phonetic + code-mix rubric evaluation (zero-key ready!)
    return evaluateTranscriptLocally({
      transcript,
      question: data.question,
      durationSec: data.durationSec,
      languageMode: data.languageMode,
      noiseDetected,
      aiMode,
      questionIndex: data.questionIndex,
      totalQuestions: data.totalQuestions,
      feedbackAudioUrl: null,
    })
  })
