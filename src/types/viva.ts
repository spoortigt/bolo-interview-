export type LanguageMode =
  | 'indian-english'
  | 'hinglish'
  | 'kanglish'
  | 'tanglish'

export type PracticeMode = 'interview-prep' | 'my-viva'

export type QuestionCount = 3 | 5 | 10

export interface DailyQuestionCache {
  topicId: string
  dateKey: string
  count: QuestionCount
  variationSeed: number
  questions: VivaQuestion[]
  aiMode: 'live' | 'demo'
  generatedAt: string
}

export interface LanguageOption {
  id: LanguageMode
  label: string
  shortLabel: string
  regionTag: string
  sttLang: string
  example: string
  whisperHint: string
}

export interface RubricPoint {
  id: string
  label: string
  keywords: string[]
  phoneticVariants?: string[]
}

export interface VivaQuestion {
  id: string
  topicId: string
  topicTitle: string
  prompt: string
  hint: string
  rubric: RubricPoint[]
  sampleAnswers?: Partial<Record<LanguageMode, string>>
}

export interface CuratedTopic {
  id: string
  title: string
  shortTitle: string
  subtitle: string
  badge: string
  accentColor: string
  questions: VivaQuestion[]
}

export interface TranscriptToken {
  id: string
  text: string
  confidence: number
  isLowConfidence: boolean
  suggestedFix?: string
  edited?: boolean
}

export interface EvaluationResult {
  transcript: string
  tokens: TranscriptToken[]
  coveredPoints: string[]
  missedPoints: string[]
  matchedNotes: Record<string, string>
  wpm: number
  fillerCount: number
  fillersFound: string[]
  feedbackText: string
  feedbackAudioUrl: string | null
  modelEnglishAnswer: string
  score: number
  lowConfidenceDetected: boolean
  noiseDetected: boolean
  aiMode: 'live' | 'demo'
  durationSec: number
}

export interface SessionQuestionRecord {
  question: VivaQuestion
  evaluation: EvaluationResult
  attempts: number
}

export interface StudentProfile {
  name: string
  email: string
  loggedInAt: string
}

export interface CustomVivaSet {
  id: string
  title: string
  sourceName: string
  createdAt: string
  questions: VivaQuestion[]
}

export interface LevelInfo {
  level: number
  title: string
  minXp: number
  nextLevelXp: number | null
  progressPct: number
  xpIntoLevel: number
  xpNeededForNext: number
}

export interface UserProgress {
  xp: number
  streak: number
  lastPracticeDate: string | null
  practiceDates: string[]
  personalBests: Record<string, number>
  sessionsCompleted: number
  customSets: CustomVivaSet[]
}

export interface SessionSummaryData {
  topicId: string
  topicTitle: string
  languageMode: LanguageMode
  records: SessionQuestionRecord[]
  averageScore: number
  previousBest: number | null
  isNewBest: boolean
  xpBreakdown: {
    pointsCoveredCount: number
    pointsCoveredXp: number
    perfectAnswersCount: number
    perfectAnswersXp: number
    completionXp: number
    totalXp: number
  }
  previousXp: number
  newXp: number
  streak: number
}

export interface AiBackendStatus {
  configured: boolean
  provider: string
  notice: string
}
