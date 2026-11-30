import {
  Award,
  CheckCircle2,
  Flame,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import { LEVELS, getLevelInfo } from '@/lib/storage'
import type { SessionSummaryData } from '@/types/viva'

interface SummaryScreenProps {
  summary: SessionSummaryData
  practiceDates: string[]
  onPracticeAgain: () => void
  onBackToSetup: () => void
}

export function SummaryScreen({
  summary,
  practiceDates,
  onPracticeAgain,
  onBackToSetup,
}: SummaryScreenProps) {
  const levelInfo = getLevelInfo(summary.newXp)
  const prevLevelInfo = getLevelInfo(summary.previousXp)
  const leveledUp = levelInfo.level > prevLevelInfo.level

  // Build last 7 days streak strip
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const label = d.toLocaleDateString('en-IN', { weekday: 'narrow' })
    return { key, label, active: practiceDates.includes(key) }
  })

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-8">
      {/* Celebratory Hero */}
      <header className="bg-gradient-to-b from-indigo-950 via-indigo-900 to-slate-900 px-5 pb-7 pt-6 text-center text-white">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-indigo-950 shadow-lg">
          <Trophy className="h-7 w-7" />
        </div>

        <p className="mt-3 text-xs font-bold uppercase tracking-widest text-indigo-300">
          Viva Session Complete
        </p>
        <h1 className="mt-1 text-3xl font-black tracking-tight">
          {summary.averageScore}%
        </h1>
        <p className="mt-1 text-xs text-indigo-200">{summary.topicTitle}</p>

        {/* Personal Best Comparison */}
        <div className="mt-3 flex items-center justify-center gap-2">
          {summary.isNewBest ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-indigo-950 shadow">
              <Sparkles className="h-3.5 w-3.5" />
              New Personal Best!
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-100">
              <Award className="h-3.5 w-3.5 text-amber-300" />
              Personal Best: {summary.previousBest}%
            </span>
          )}
        </div>
      </header>

      <main className="space-y-4 px-4 -mt-3">
        {/* XP Earned Breakdown Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Zap className="h-4 w-4 text-amber-500" />
              XP Earned
            </h2>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
              +{summary.xpBreakdown.totalXp} XP
            </span>
          </div>

          <div className="mt-3 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-700">
              <span>
                Rubric points covered ({summary.xpBreakdown.pointsCoveredCount} ×
                10 XP)
              </span>
              <span className="font-bold text-slate-900">
                +{summary.xpBreakdown.pointsCoveredXp} XP
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-700">
              <span>
                Perfect 100% answers ({summary.xpBreakdown.perfectAnswersCount} ×
                20 XP)
              </span>
              <span className="font-bold text-slate-900">
                +{summary.xpBreakdown.perfectAnswersXp} XP
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-700">
              <span>Session completion bonus</span>
              <span className="font-bold text-slate-900">
                +{summary.xpBreakdown.completionXp} XP
              </span>
            </div>
          </div>

          {/* 5-Level Progression Bar */}
          <div className="mt-4 border-t border-slate-100 pt-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-indigo-900">
                Level {levelInfo.level}: {levelInfo.title}
                {leveledUp && (
                  <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                    LEVEL UP!
                  </span>
                )}
              </span>
              <span className="font-mono text-[11px] font-semibold text-slate-500">
                {summary.newXp} XP
              </span>
            </div>

            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-emerald-500 transition-all duration-700"
                style={{ width: `${Math.max(8, levelInfo.progressPct)}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] font-medium text-slate-400">
              {LEVELS.map((lv) => (
                <span
                  key={lv.level}
                  className={
                    lv.level <= levelInfo.level
                      ? 'font-bold text-indigo-700'
                      : undefined
                  }
                >
                  L{lv.level}
                </span>
              ))}
            </div>

            <p className="mt-1.5 text-[11px] text-slate-500">
              {levelInfo.nextLevelXp
                ? `${levelInfo.xpNeededForNext} XP to reach Level ${levelInfo.level + 1} (${LEVELS[levelInfo.level]?.title})`
                : 'Max level reached — You are Interview Ready!'}
            </p>
          </div>
        </section>

        {/* Daily Streak & 7-Day Activity */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <Flame className="h-5 w-5 fill-orange-500" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  {summary.streak} Day Streak
                </p>
                <p className="text-[11px] text-slate-500">
                  Keep practicing daily before placement season!
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-7 gap-1.5">
            {last7Days.map((day) => (
              <div
                key={day.key}
                className={`flex flex-col items-center rounded-xl py-2 text-[11px] font-bold ${
                  day.active
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                <span>{day.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Per-Question Breakdown */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Question Breakdown
          </h2>
          <div className="mt-3 space-y-2.5">
            {summary.records.map((rec, idx) => (
              <div
                key={rec.question.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">
                    Q{idx + 1}. {rec.question.prompt}
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                      rec.evaluation.score >= 75
                        ? 'bg-emerald-100 text-emerald-700'
                        : rec.evaluation.score >= 50
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {rec.evaluation.score}%
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    {rec.evaluation.coveredPoints.length}/
                    {rec.question.rubric.length} points
                  </span>
                  <span>{rec.evaluation.wpm} WPM</span>
                  <span>{rec.evaluation.fillerCount} fillers</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Action CTAs */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onPracticeAgain}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-slate-300 bg-white py-3.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
          >
            <RotateCcw className="h-4 w-4" />
            Practice Again
          </button>
          <button
            type="button"
            onClick={onBackToSetup}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 py-3.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700"
          >
            <Home className="h-4 w-4" />
            All Topics
          </button>
        </div>
      </main>
    </div>
  )
}
