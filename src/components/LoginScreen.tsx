import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import {
  ArrowLeft,
  AudioWaveform,
  CheckCircle2,
  Flame,
  Languages,
  Lock,
  Mail,
  Mic,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'
import type { AiBackendStatus, StudentProfile } from '@/types/viva'

interface LoginScreenProps {
  aiStatus: AiBackendStatus
  onLogin: (profile: StudentProfile) => void
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function generateOtpCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

export function LoginScreen({ aiStatus, onLogin }: LoginScreenProps) {
  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')

  const [sentOtp, setSentOtp] = useState('')
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', ''])
  const [resendCooldown, setResendCooldown] = useState(0)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const inputRefs = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  const deriveNameFromEmail = (rawEmail: string) =>
    rawEmail
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())

  const handleSendOtp = (e: FormEvent) => {
    e.preventDefault()
    const trimmedEmail = email.trim().toLowerCase()
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address (e.g., priya@gmail.com).')
      return
    }

    setError(null)
    setIsSending(true)
    setTimeout(() => {
      const code = generateOtpCode()
      setSentOtp(code)
      setDigits(['', '', '', '', '', ''])
      setResendCooldown(30)
      setStep('otp')
      setIsSending(false)
      setTimeout(() => inputRefs.current[0]?.focus(), 50)
    }, 350)
  }

  const handleResendOtp = () => {
    if (resendCooldown > 0) return
    const code = generateOtpCode()
    setSentOtp(code)
    setDigits(['', '', '', '', '', ''])
    setResendCooldown(30)
    setError(null)
    inputRefs.current[0]?.focus()
  }

  const completeLogin = (enteredCode: string) => {
    if (enteredCode.length < 6) {
      setError('Please enter all 6 digits of the OTP sent to your email.')
      return
    }
    if (enteredCode !== sentOtp) {
      setError('Incorrect OTP code. Please check the 6-digit code and try again.')
      return
    }

    const trimmedEmail = email.trim().toLowerCase()
    setError(null)
    onLogin({
      name: name.trim() || deriveNameFromEmail(trimmedEmail),
      email: trimmedEmail,
      loggedInAt: new Date().toISOString(),
    })
  }

  const handleVerifySubmit = (e: FormEvent) => {
    e.preventDefault()
    completeLogin(digits.join(''))
  }

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '')
    if (!clean) {
      const next = [...digits]
      next[index] = ''
      setDigits(next)
      setError(null)
      return
    }

    const next = [...digits]
    next[index] = clean[clean.length - 1]
    setDigits(next)
    setError(null)

    if (index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleDigitKeyDown = (
    index: number,
    e: KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    e.preventDefault()
    const next = ['0', '1', '2', '3', '4', '5'].map((_, idx) => pasted[idx] ?? '')
    setDigits(next)
    setError(null)
    const focusIdx = Math.min(5, pasted.length)
    inputRefs.current[focusIdx]?.focus()
  }

  const handleAutofillDemoOtp = () => {
    if (!sentOtp) return
    setDigits(sentOtp.split(''))
    setError(null)
  }

  const handleDemoSignIn = () => {
    onLogin({
      name: 'Aarav Sharma',
      email: 'aarav.sharma@gmail.com',
      loggedInAt: new Date().toISOString(),
    })
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 px-5 py-6 text-white">
      {/* Top Hero */}
      <div>
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200">
            <Mic className="h-3.5 w-3.5 text-amber-400" />
            VivaVoice India
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200">
            <Lock className="h-3 w-3 text-amber-300" />
            Email OTP Login
          </span>
        </div>

        <div className="mt-5">
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Ace Your CS Lab Viva &amp; Campus Placements
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Practice spoken technical answers in{' '}
            <span className="font-semibold text-amber-300">
              Indian English, Hinglish, Kanglish, or Tanglish
            </span>{' '}
            with instant rubric scoring—even from a noisy hostel room.
          </p>
        </div>

        {/* Feature highlights */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <Languages className="h-4 w-4 text-amber-400" />
            <p className="mt-1.5 text-xs font-semibold text-white">
              Code-Mix Ready
            </p>
            <p className="mt-0.5 text-[11px] text-slate-300">
              Grades CS accuracy, not accent
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <AudioWaveform className="h-4 w-4 text-emerald-400" />
            <p className="mt-1.5 text-xs font-semibold text-white">
              Hostel Noise Filter
            </p>
            <p className="mt-0.5 text-[11px] text-slate-300">
              300–3400Hz + tab-shift safe mic
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <CheckCircle2 className="h-4 w-4 text-sky-400" />
            <p className="mt-1.5 text-xs font-semibold text-white">
              Tap-to-Fix Words
            </p>
            <p className="mt-0.5 text-[11px] text-slate-300">
              Edit misheard terms instantly
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <Flame className="h-4 w-4 text-orange-400" />
            <p className="mt-1.5 text-xs font-semibold text-white">
              XP &amp; Daily Streaks
            </p>
            <p className="mt-0.5 text-[11px] text-slate-300">
              5 levels to Interview Ready
            </p>
          </div>
        </div>

        {/* Passwordless Email OTP Card */}
        {step === 'email' ? (
          <form
            onSubmit={handleSendOtp}
            className="mt-5 rounded-2xl bg-white p-5 text-slate-900 shadow-xl"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                <Mail className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Sign in with Email OTP
                </h2>
                <p className="text-[11px] text-slate-500">
                  No password needed — we&apos;ll send a 6-digit code to your email
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="student-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="student-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="priya.nair@gmail.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="student-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Display Name{' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <div className="relative mt-1">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="student-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Priya Nair"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSending}
                className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60"
              >
                {isSending ? 'Sending OTP...' : 'Send 6-Digit OTP'}
              </button>

              <button
                type="button"
                onClick={handleDemoSignIn}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Quick Demo Sign-In (aarav.sharma@gmail.com)
              </button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={handleVerifySubmit}
            className="mt-5 rounded-2xl bg-white p-5 text-slate-900 shadow-xl"
          >
            <button
              type="button"
              onClick={() => {
                setStep('email')
                setError(null)
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Change email
            </button>

            <h2 className="mt-2 text-base font-bold text-slate-900">
              Check your email for the OTP
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              We sent a 6-digit verification code to{' '}
              <span className="font-semibold text-slate-800">
                {email.trim().toLowerCase()}
              </span>
            </p>

            {/* Simulated Email Inbox Notification (works without SMTP keys) */}
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-950">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Simulated Email Delivery
                </p>
                <p className="mt-0.5">
                  Your VivaVoice OTP is{' '}
                  <span className="rounded bg-white px-1.5 py-0.5 font-mono text-sm font-extrabold tracking-widest text-indigo-900 shadow-2xs">
                    {sentOtp}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutofillDemoOtp}
                className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700"
              >
                Autofill
              </button>
            </div>

            {/* 6-Digit OTP Boxes */}
            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Enter 6-Digit OTP
              </label>
              <div className="mt-1.5 grid grid-cols-6 gap-2">
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                    onPaste={handleOtpPaste}
                    aria-label={`OTP digit ${idx + 1}`}
                    className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 text-center font-mono text-lg font-extrabold text-indigo-950 focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                ))}
              </div>
            </div>

            {error && (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="mt-4 w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.99]"
            >
              Verify OTP &amp; Sign In
            </button>

            <div className="mt-3 flex items-center justify-center">
              <button
                type="button"
                disabled={resendCooldown > 0}
                onClick={handleResendOtp}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-indigo-700 disabled:cursor-not-allowed disabled:text-slate-400"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {resendCooldown > 0
                  ? `Resend OTP in ${resendCooldown}s`
                  : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Footer AI backend status */}
      <div className="mt-5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-[11px] text-slate-300">
        <div className="flex items-center gap-1.5 font-semibold text-white">
          <ShieldCheck
            className={`h-3.5 w-3.5 ${
              aiStatus.configured ? 'text-emerald-400' : 'text-amber-400'
            }`}
          />
          {aiStatus.provider}
        </div>
        <p className="mt-0.5 leading-snug text-slate-300/90">{aiStatus.notice}</p>
      </div>
    </div>
  )
}
