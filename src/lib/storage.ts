import type {
  CustomVivaSet,
  DailyQuestionCache,
  LevelInfo,
  QuestionCount,
  SessionQuestionRecord,
  StudentProfile,
  UserProgress,
} from '@/types/viva'

const PROFILE_KEY = 'vivavoice_student_profile_v1'
const PROGRESS_KEY = 'vivavoice_user_progress_v1'
const DAILY_SET_PREFIX = 'vivavoice_daily_set_v1'

export const LEVELS: Array<{ level: number; title: string; minXp: number }> = [
  { level: 1, title: 'Beginner', minXp: 0 },
  { level: 2, title: 'Lab Survivor', minXp: 150 },
  { level: 3, title: 'Viva Challenger', minXp: 350 },
  { level: 4, title: 'Placement Contender', minXp: 650 },
  { level: 5, title: 'Interview Ready', minXp: 1100 },
]

export function getLevelInfo(xp: number): LevelInfo {
  let current = LEVELS[0]
  let next: (typeof LEVELS)[number] | null = LEVELS[1]

  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].minXp) {
      current = LEVELS[i]
      next = LEVELS[i + 1] ?? null
    }
  }

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      minXp: current.minXp,
      nextLevelXp: null,
      progressPct: 100,
      xpIntoLevel: xp - current.minXp,
      xpNeededForNext: 0,
    }
  }

  const span = next.minXp - current.minXp
  const xpIntoLevel = xp - current.minXp
  const progressPct = Math.min(100, Math.max(0, Math.round((xpIntoLevel / span) * 100)))

  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    nextLevelXp: next.minXp,
    progressPct,
    xpIntoLevel,
    xpNeededForNext: next.minXp - xp,
  }
}

export function getDefaultProgress(): UserProgress {
  return {
    xp: 0,
    streak: 0,
    lastPracticeDate: null,
    practiceDates: [],
    personalBests: {},
    sessionsCompleted: 0,
    customSets: [],
  }
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

export function loadStudentProfile(): StudentProfile | null {
  if (!isBrowser()) return null
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StudentProfile>
    if (!parsed.email || !parsed.name) return null
    return parsed as StudentProfile
  } catch {
    return null
  }
}

export function saveStudentProfile(profile: StudentProfile): void {
  if (!isBrowser()) return
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
}

export function clearStudentProfile(): void {
  if (!isBrowser()) return
  window.localStorage.removeItem(PROFILE_KEY)
}

function getProgressKey(email?: string): string {
  if (!email) return PROGRESS_KEY
  return `${PROGRESS_KEY}_${email.trim().toLowerCase()}`
}

export function loadUserProgress(email?: string): UserProgress {
  if (!isBrowser()) return getDefaultProgress()
  try {
    const raw =
      window.localStorage.getItem(getProgressKey(email)) ??
      window.localStorage.getItem(PROGRESS_KEY)
    if (!raw) return getDefaultProgress()
    const parsed = JSON.parse(raw) as Partial<UserProgress>
    return {
      ...getDefaultProgress(),
      ...parsed,
      personalBests: parsed.personalBests ?? {},
      practiceDates: parsed.practiceDates ?? [],
      customSets: parsed.customSets ?? [],
    }
  } catch {
    return getDefaultProgress()
  }
}

export function saveUserProgress(progress: UserProgress, email?: string): void {
  if (!isBrowser()) return
  window.localStorage.setItem(getProgressKey(email), JSON.stringify(progress))
}

export function saveCustomVivaSet(
  set: CustomVivaSet,
  email?: string
): UserProgress {
  const progress = loadUserProgress(email)
  const updated: UserProgress = {
    ...progress,
    customSets: [set, ...progress.customSets.filter((s) => s.id !== set.id)].slice(0, 8),
  }
  saveUserProgress(updated, email)
  return updated
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function loadDailyQuestionCache(
  topicId: string,
  count: QuestionCount,
  dateKey = getTodayDateKey()
): DailyQuestionCache | null {
  if (!isBrowser()) return null
  try {
    const key = `${DAILY_SET_PREFIX}_${dateKey}_${topicId}_${count}`
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DailyQuestionCache
    if (!parsed.questions?.length) return null
    return parsed
  } catch {
    return null
  }
}

export function saveDailyQuestionCache(cache: DailyQuestionCache): void {
  if (!isBrowser()) return
  const key = `${DAILY_SET_PREFIX}_${cache.dateKey}_${cache.topicId}_${cache.count}`
  window.localStorage.setItem(key, JSON.stringify(cache))
}

function getLocalDateKey(date = new Date()): string {
  return getTodayDateKey(date)
}

function isYesterday(prevKey: string, todayKey: string): boolean {
  const [py, pm, pd] = prevKey.split('-').map(Number)
  const [ty, tm, td] = todayKey.split('-').map(Number)
  const prevDate = new Date(py, pm - 1, pd)
  const todayDate = new Date(ty, tm - 1, td)
  const diffDays = Math.round((todayDate.getTime() - prevDate.getTime()) / 86_400_000)
  return diffDays === 1
}

export function calculateSessionXp(records: SessionQuestionRecord[]) {
  const pointsCoveredCount = records.reduce(
    (sum, rec) => sum + rec.evaluation.coveredPoints.length,
    0
  )
  const perfectAnswersCount = records.filter(
    (rec) => rec.evaluation.score === 100
  ).length

  const pointsCoveredXp = pointsCoveredCount * 10
  const perfectAnswersXp = perfectAnswersCount * 20
  const completionXp = 25
  const totalXp = pointsCoveredXp + perfectAnswersXp + completionXp

  return {
    pointsCoveredCount,
    pointsCoveredXp,
    perfectAnswersCount,
    perfectAnswersXp,
    completionXp,
    totalXp,
  }
}

export function recordCompletedSession(params: {
  topicId: string
  records: SessionQuestionRecord[]
  email?: string
}): {
  updatedProgress: UserProgress
  previousBest: number | null
  isNewBest: boolean
  averageScore: number
  xpBreakdown: ReturnType<typeof calculateSessionXp>
  previousXp: number
} {
  const current = loadUserProgress(params.email)
  const xpBreakdown = calculateSessionXp(params.records)
  const averageScore =
    params.records.length > 0
      ? Math.round(
          params.records.reduce((acc, r) => acc + r.evaluation.score, 0) /
            params.records.length
        )
      : 0

  const previousBest =
    typeof current.personalBests[params.topicId] === 'number'
      ? current.personalBests[params.topicId]
      : null

  const isNewBest = previousBest === null || averageScore > previousBest
  const bestScore = isNewBest ? averageScore : previousBest

  const todayKey = getLocalDateKey()
  let nextStreak = current.streak
  if (current.lastPracticeDate === todayKey) {
    nextStreak = Math.max(1, current.streak)
  } else if (current.lastPracticeDate && isYesterday(current.lastPracticeDate, todayKey)) {
    nextStreak = current.streak + 1
  } else {
    nextStreak = 1
  }

  const practiceDates = Array.from(new Set([...current.practiceDates, todayKey])).slice(-14)

  const updatedProgress: UserProgress = {
    ...current,
    xp: current.xp + xpBreakdown.totalXp,
    streak: nextStreak,
    lastPracticeDate: todayKey,
    practiceDates,
    personalBests: {
      ...current.personalBests,
      [params.topicId]: bestScore,
    },
    sessionsCompleted: current.sessionsCompleted + 1,
  }

  saveUserProgress(updatedProgress, params.email)

  return {
    updatedProgress,
    previousBest,
    isNewBest,
    averageScore,
    xpBreakdown,
    previousXp: current.xp,
  }
}
