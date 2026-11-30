import { ShieldCheck } from 'lucide-react'

interface WaveformVisualizerProps {
  bars: number[]
  elapsedMs: number
  voiceDetected?: boolean
}

function formatTimer(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function WaveformVisualizer({
  bars,
  elapsedMs,
  voiceDetected = false,
}: WaveformVisualizerProps) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-gradient-to-b from-rose-50/80 to-white p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
          <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
            {voiceDetected ? 'Mic Hearing Voice ✓' : 'Listening... Speak Now'}
          </span>
        </div>
        <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-sm font-bold text-white">
          {formatTimer(elapsedMs)}
        </span>
      </div>

      {/* Live 24-bar filtered waveform */}
      <div
        className="mt-4 flex h-16 items-center justify-between gap-1 px-1"
        aria-label="Live microphone waveform"
      >
        {bars.map((level, idx) => {
          const heightPct = Math.round(Math.min(100, Math.max(12, level * 100)))
          return (
            <div
              key={idx}
              className="w-full rounded-full bg-gradient-to-t from-indigo-600 via-indigo-500 to-amber-400 transition-all duration-75"
              style={{ height: `${heightPct}%` }}
            />
          )
        })}
      </div>

      {/* Tab-shift safe & bandpass pre-filter badge */}
      <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
        Tab-shift safe timer • 300–3400Hz noise filter active
      </div>
    </div>
  )
}
