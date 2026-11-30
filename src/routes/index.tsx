import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { LoginScreen } from '@/components/LoginScreen'
import { PracticeScreen } from '@/components/PracticeScreen'
import { SetupScreen } from '@/components/SetupScreen'
import { SummaryScreen } from '@/components/SummaryScreen'
import { getAiStatus } from '@/lib/ai.functions'
import {
  clearStudentProfile,
  getDefaultProgress,
  loadStudentProfile,
  loadUserProgress,
  recordCompletedSession,
  saveStudentProfile,
} from '@/lib/storage'
import type {
  AiBackendStatus,
  LanguageMode,
  SessionQuestionRecord,
  SessionSummaryData,
  StudentProfile,
  UserProgress,
  VivaQuestion,
} from '@/types/viva'

export const Route = createFileRoute('/')({
  loader: async () => {
    const aiStatus = await getAiStatus()
    return { aiStatus }
  },
  component: VivaVoiceApp,
})

type AppScreen = 'setup' | 'practice' | 'summary'

interface ActiveSession {
  topicId: string
  topicTitle: string
  questions: VivaQuestion[]
  notice?: string
}

function VivaVoiceApp() {
  const { aiStatus } = Route.useLoaderData() as { aiStatus: AiBackendStatus }

  const [hydrated, setHydrated] = useState(false)
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [progress, setProgress] = useState<UserProgress>(() => getDefaultProgress())
  const [languageMode, setLanguageMode] = useState<LanguageMode>('indian-english')
  const [screen, setScreen] = useState<AppScreen>('setup')
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null)
  const [summary, setSummary] = useState<SessionSummaryData | null>(null)

  useEffect(() => {
    const savedProfile = loadStudentProfile()
    setProfile(savedProfile)
    setProgress(loadUserProgress(savedProfile?.email))
    setHydrated(true)
  }, [])

  const handleLogin = (nextProfile: StudentProfile) => {
    saveStudentProfile(nextProfile)
    setProfile(nextProfile)
    setProgress(loadUserProgress(nextProfile.email))
    setScreen('setup')
  }

  const handleLogout = () => {
    clearStudentProfile()
    setProfile(null)
    setActiveSession(null)
    setSummary(null)
    setScreen('setup')
  }

  const handleStartSession = (payload: ActiveSession) => {
    setActiveSession(payload)
    setSummary(null)
    setScreen('practice')
  }

  const handleCompleteSession = (records: SessionQuestionRecord[]) => {
    if (!activeSession) return
    const result = recordCompletedSession({
      topicId: activeSession.topicId,
      records,
      email: profile?.email,
    })
    setProgress(result.updatedProgress)
    setSummary({
      topicId: activeSession.topicId,
      topicTitle: activeSession.topicTitle,
      languageMode,
      records,
      averageScore: result.averageScore,
      previousBest: result.previousBest,
      isNewBest: result.isNewBest,
      xpBreakdown: result.xpBreakdown,
      previousXp: result.previousXp,
      newXp: result.updatedProgress.xp,
      streak: result.updatedProgress.streak,
    })
    setScreen('summary')
  }

  return (
    <div className="min-h-screen bg-slate-200/70 sm:py-4">
      <div className="mx-auto min-h-screen w-full max-w-md overflow-hidden bg-white shadow-2xl sm:min-h-[calc(100vh-2rem)] sm:rounded-3xl sm:border sm:border-slate-200/80">
        {!hydrated ? (
          <div className="flex min-h-screen flex-col items-center justify-center bg-indigo-950 px-6 text-center text-white">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-400 border-t-amber-400" />
            <p className="mt-4 text-sm font-bold">Loading VivaVoice...</p>
          </div>
        ) : !profile ? (
          <LoginScreen aiStatus={aiStatus} onLogin={handleLogin} />
        ) : screen === 'practice' && activeSession ? (
          <PracticeScreen
            topicTitle={activeSession.topicTitle}
            questions={activeSession.questions}
            languageMode={languageMode}
            aiStatus={aiStatus}
            initialNotice={activeSession.notice}
            onCompleteSession={handleCompleteSession}
            onExit={() => setScreen('setup')}
          />
        ) : screen === 'summary' && summary ? (
          <SummaryScreen
            summary={summary}
            practiceDates={progress.practiceDates}
            onPracticeAgain={() => {
              if (activeSession) {
                setScreen('practice')
              } else {
                setScreen('setup')
              }
            }}
            onBackToSetup={() => setScreen('setup')}
          />
        ) : (
          <SetupScreen
            profile={profile}
            progress={progress}
            aiStatus={aiStatus}
            languageMode={languageMode}
            onLanguageChange={setLanguageMode}
            onStartSession={handleStartSession}
            onProgressUpdated={setProgress}
            onLogout={handleLogout}
          />
        )}
      </div>
    </div>
  )
}
