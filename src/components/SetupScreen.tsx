import { useRef, useState, type ChangeEvent } from 'react'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  FileText,
  Flame,
  Info,
  Languages,
  Loader2,
  LogOut,
  Mic,
  RefreshCw,
  Sparkles,
  Trophy,
  Upload,
} from 'lucide-react'
import { CURATED_TOPICS, LANGUAGE_OPTIONS } from '@/data/curatedTopics'
import { generateDailyQuestions, parseMaterial } from '@/lib/ai.functions'
import {
  getLevelInfo,
  getTodayDateKey,
  loadDailyQuestionCache,
  saveCustomVivaSet,
  saveDailyQuestionCache,
} from '@/lib/storage'
import type {
  AiBackendStatus,
  CustomVivaSet,
  LanguageMode,
  PracticeMode,
  QuestionCount,
  StudentProfile,
  UserProgress,
  VivaQuestion,
} from '@/types/viva'

interface SetupScreenProps {
  profile: StudentProfile
  progress: UserProgress
  aiStatus: AiBackendStatus
  languageMode: LanguageMode
  onLanguageChange: (mode: LanguageMode) => void
  onStartSession: (payload: {
    topicId: string
    topicTitle: string
    questions: VivaQuestion[]
    notice?: string
  }) => void
  onProgressUpdated: (progress: UserProgress) => void
  onLogout: () => void
}

const SAMPLE_VIVA_NOTES = `Module 1 - Hashing & Collision Resolution:
Hash tables map keys to bucket indices using a hash function. When two keys collide, Separate Chaining stores colliding records in a linked list per bucket. Open Addressing stores all records inside the array using Linear Probing, Quadratic Probing, or Double Hashing. High load factor causes primary clustering and degrades lookup from O(1) to O(n).

Module 2 - Operating Systems CPU Scheduling & Deadlocks:
The CPU scheduler picks ready processes from the ready queue. Preemptive scheduling like Round Robin uses a fixed time quantum and context switching, while non-preemptive FCFS runs until completion. Deadlock occurs when all four Coffman conditions hold: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.

Module 3 - DBMS Transactions & Normalization:
ACID guarantees Atomicity (all-or-nothing rollback), Consistency (valid invariants), Isolation (concurrent transactions do not interfere), and Durability (committed data persists after crash). Normalization eliminates redundancy: 1NF atomic values, 2NF removes partial dependency, 3NF removes transitive dependency.`

export function SetupScreen({
  profile,
  progress,
  aiStatus,
  languageMode,
  onLanguageChange,
  onStartSession,
  onProgressUpdated,
  onLogout,
}: SetupScreenProps) {
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('interview-prep')
  const [selectedTopicId, setSelectedTopicId] = useState<string>(CURATED_TOPICS[0].id)
  const [interviewCount, setInterviewCount] = useState<QuestionCount>(5)
  const [isGeneratingDaily, setIsGeneratingDaily] = useState(false)
  const [dailyVariationSeed, setDailyVariationSeed] = useState(0)

  // My Viva ingestion state
  const [notesText, setNotesText] = useState('')
  const [uploadedFile, setUploadedFile] = useState<{
    name: string
    mimeType: string
    base64: string
    sizeKb: number
  } | null>(null)
  const [vivaCount, setVivaCount] = useState<QuestionCount>(5)
  const [isParsing, setIsParsing] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const levelInfo = getLevelInfo(progress.xp)
  const selectedLang =
    LANGUAGE_OPTIONS.find((l) => l.id === languageMode) ?? LANGUAGE_OPTIONS[0]
  const selectedTopic =
    CURATED_TOPICS.find((t) => t.id === selectedTopicId) ?? CURATED_TOPICS[0]
  const todayKey = getTodayDateKey()
  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })

  const initials = profile.name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('')

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setParseError(null)

    if (file.size > 6 * 1024 * 1024) {
      setParseError('File is larger than 6 MB. Please upload a smaller PDF, photo, or TXT note.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      const commaIdx = result.indexOf(',')
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result
      setUploadedFile({
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
      })
    }
    reader.readAsDataURL(file)
  }

  const handleStartCurated = async (forceFresh = false) => {
    setIsGeneratingDaily(true)
    try {
      const nextSeed = forceFresh ? dailyVariationSeed + 1 : dailyVariationSeed
      if (forceFresh) {
        setDailyVariationSeed(nextSeed)
      }

      // Reuse today's cached daily set for this domain + count unless user explicitly asked for a fresh shuffle
      if (!forceFresh) {
        const cached = loadDailyQuestionCache(
          selectedTopic.id,
          interviewCount,
          todayKey
        )
        if (cached && cached.variationSeed === nextSeed) {
          onStartSession({
            topicId: selectedTopic.id,
            topicTitle: selectedTopic.title,
            questions: cached.questions,
            notice: `Today's ${selectedTopic.shortTitle} Daily Set (${todayFormatted}) — ${interviewCount} fresh interview questions.`,
          })
          return
        }
      }

      const res = await generateDailyQuestions({
        data: {
          topicId: selectedTopic.id,
          dateKey: todayKey,
          questionCount: interviewCount,
          languageMode,
          variationSeed: nextSeed,
        },
      })

      saveDailyQuestionCache({
        topicId: selectedTopic.id,
        dateKey: todayKey,
        count: interviewCount,
        variationSeed: nextSeed,
        questions: res.questions,
        aiMode: res.aiMode,
        generatedAt: new Date().toISOString(),
      })

      onStartSession({
        topicId: selectedTopic.id,
        topicTitle: selectedTopic.title,
        questions: res.questions,
        notice: res.notice,
      })
    } finally {
      setIsGeneratingDaily(false)
    }
  }

  const handleParseAndStartViva = async () => {
    if (!notesText.trim() && !uploadedFile) {
      setParseError('Upload a syllabus PDF/photo or paste your study notes first.')
      return
    }

    setParseError(null)
    setIsParsing(true)
    try {
      const res = await parseMaterial({
        data: {
          text: notesText.trim() || undefined,
          fileName: uploadedFile?.name || 'My Study Notes',
          fileBase64: uploadedFile?.base64,
          mimeType: uploadedFile?.mimeType,
          questionCount: vivaCount,
          languageMode,
        },
      })

      if (!res.questions.length) {
        setParseError('Could not extract viva questions from this material. Try pasting more text.')
        return
      }

      const customSet: CustomVivaSet = {
        id: res.questions[0].topicId,
        title: res.questions[0].topicTitle,
        sourceName: uploadedFile?.name || 'Pasted Notes',
        createdAt: new Date().toISOString(),
        questions: res.questions,
      }
      const nextProgress = saveCustomVivaSet(customSet, profile.email)
      onProgressUpdated(nextProgress)

      onStartSession({
        topicId: customSet.id,
        topicTitle: customSet.title,
        questions: res.questions,
        notice: res.notice,
      })
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Failed to parse study notes. Please try again.'
      )
    } finally {
      setIsParsing(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-8">
      {/* Top Student Profile & Gamification Header */}
      <header className="bg-indigo-950 px-4 pb-5 pt-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-sm font-extrabold text-indigo-950 shadow">
              {initials || 'CS'}
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">{profile.name}</p>
              <p className="text-[11px] text-indigo-200">{profile.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1 rounded-full bg-orange-500/20 px-2.5 py-1 text-xs font-bold text-amber-300"
              title="Daily practice streak"
            >
              <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {progress.streak}d
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="rounded-lg p-1.5 text-indigo-300 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* XP & 5-Level Bar */}
        <div className="mt-4 rounded-xl bg-white/10 p-3 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-amber-300">
              Lv.{levelInfo.level} • {levelInfo.title}
            </span>
            <span className="font-mono text-[11px] text-indigo-100">
              {progress.xp} XP
              {levelInfo.nextLevelXp ? ` / ${levelInfo.nextLevelXp}` : ' MAX'}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-indigo-900">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${Math.max(6, levelInfo.progressPct)}%` }}
            />
          </div>
        </div>
      </header>

      <main className="space-y-4 px-4 pt-4">
        {/* Non-blocking API Key Status Notice */}
        {!aiStatus.configured && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-semibold">API key not set:</span> Running in
              Demo &amp; Browser Speech mode with full Indian CS phonetic &amp;
              code-mix rubric grading. Set <code className="font-mono font-semibold">OPENAI_API_KEY</code> in{' '}
              <code className="font-mono">.env</code> to enable Whisper + Neural TTS.
            </div>
          </div>
        )}

        {/* Language & Code-Mix Mode Selector */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Languages className="h-3.5 w-3.5 text-indigo-600" />
              Speaking Language Mode
            </h2>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
              {selectedLang.regionTag}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {LANGUAGE_OPTIONS.map((lang) => {
              const active = lang.id === languageMode
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => onLanguageChange(lang.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{lang.label}</span>
                    <span
                      className={`text-[10px] font-semibold ${
                        active ? 'text-indigo-600' : 'text-slate-400'
                      }`}
                    >
                      {lang.shortLabel}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>

          <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-[11px] italic text-slate-600">
            &ldquo;{selectedLang.example}&rdquo;
          </p>
        </section>

        {/* Mode Switcher: Interview Prep vs My Viva */}
        <section className="rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setPracticeMode('interview-prep')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                practiceMode === 'interview-prep'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Interview Prep
            </button>
            <button
              type="button"
              onClick={() => setPracticeMode('my-viva')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                practiceMode === 'my-viva'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              My Viva Notes
            </button>
          </div>
        </section>

        {/* Interview Prep: Curated CS Topics + Daily Fresh Generator */}
        {practiceMode === 'interview-prep' ? (
          <section className="space-y-3">
            {/* Daily Fresh Questions Banner */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-amber-50/70 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                  <CalendarDays className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-indigo-950">
                    Daily Interview Set • {todayFormatted}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Generates new {selectedTopic.shortTitle} questions every day
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isGeneratingDaily}
                onClick={() => void handleStartCurated(true)}
                title="Generate a fresh new set of questions right now"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-indigo-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 shadow-2xs transition hover:bg-indigo-50 disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${isGeneratingDaily ? 'animate-spin' : ''}`} />
                Fresh Set
              </button>
            </div>

            {/* Question Limit Picker: 3, 5, or 10 Questions */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Question Limit
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  Pick session length
                </span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {([3, 5, 10] as QuestionCount[]).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setInterviewCount(cnt)}
                    className={`rounded-xl border py-2 text-xs font-bold transition ${
                      interviewCount === cnt
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cnt} Questions
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-sm font-bold text-slate-900">
                Choose Interview Domain
              </h2>
              <span className="text-[11px] font-semibold text-slate-400">
                12+ Qs / domain
              </span>
            </div>

            <div className="space-y-2.5">
              {CURATED_TOPICS.map((topic) => {
                const isSelected = topic.id === selectedTopicId
                const best = progress.personalBests[topic.id]
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedTopicId(topic.id)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/15'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {topic.title}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {topic.badge}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {topic.subtitle}
                        </p>
                      </div>
                      {typeof best === 'number' && (
                        <div className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700">
                          <Trophy className="h-3 w-3 text-emerald-600" />
                          {best}%
                        </div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              disabled={isGeneratingDaily}
              onClick={() => void handleStartCurated(false)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60"
            >
              {isGeneratingDaily ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Today&apos;s {interviewCount} {selectedTopic.shortTitle} Questions...
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  Start Daily {selectedTopic.shortTitle} Set ({interviewCount} Qs)
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </section>
        ) : (
          /* My Viva: Syllabus PDF/Photo Upload or Paste Notes */
          <section className="space-y-3.5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Upload Syllabus or Paste Notes
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setNotesText(SAMPLE_VIVA_NOTES)
                    setParseError(null)
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                >
                  <Sparkles className="h-3 w-3" />
                  Load Sample Notes
                </button>
              </div>

              {/* File Upload Dropzone */}
              <div className="mt-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-3.5 text-xs font-semibold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50"
                >
                  <Upload className="h-4 w-4" />
                  {uploadedFile
                    ? `${uploadedFile.name} (${uploadedFile.sizeKb} KB) — Tap to replace`
                    : 'Upload Syllabus PDF, Lab Photo, or TXT'}
                </button>
              </div>

              {/* Or Paste Notes */}
              <div className="mt-3">
                <label
                  htmlFor="viva-notes"
                  className="block text-xs font-semibold text-slate-600"
                >
                  Or paste syllabus topics / lecture notes
                </label>
                <textarea
                  id="viva-notes"
                  rows={5}
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  placeholder="Paste your lab manual, OS/DBMS syllabus, or revision notes here..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* Question Count Picker: 3, 5, or 10 */}
              <div className="mt-3">
                <span className="block text-xs font-semibold text-slate-600">
                  Number of Viva Questions
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {([3, 5, 10] as QuestionCount[]).map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setVivaCount(count)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        vivaCount === count
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {count} Questions
                    </button>
                  ))}
                </div>
              </div>

              {parseError && (
                <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {parseError}
                </p>
              )}

              <button
                type="button"
                disabled={isParsing}
                onClick={handleParseAndStartViva}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {isParsing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating {vivaCount} Viva Questions &amp; Rubrics...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate {vivaCount} Questions &amp; Start Viva
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            {/* Saved Custom Viva Sets from localStorage */}
            {progress.customSets.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Saved Viva Sets (Local)
                </h3>
                <div className="mt-2.5 space-y-2">
                  {progress.customSets.map((set) => (
                    <button
                      key={set.id}
                      type="button"
                      onClick={() =>
                        onStartSession({
                          topicId: set.id,
                          topicTitle: set.title,
                          questions: set.questions,
                        })
                      }
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 text-indigo-600" />
                        <div>
                          <p className="text-xs font-bold text-slate-800">
                            {set.title}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {set.questions.length} questions • {set.sourceName}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}
