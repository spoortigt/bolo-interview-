import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Gauge,
  HelpCircle,
  Keyboard,
  Loader2,
  MessageSquareWarning,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { EditableTranscript } from '@/components/EditableTranscript'
import { WaveformVisualizer } from '@/components/WaveformVisualizer'
import { LANGUAGE_OPTIONS } from '@/data/curatedTopics'
import { generateQuestionSpeech, transcribeAndScore } from '@/lib/ai.functions'
import { audioRecorder, blobToBase64 } from '@/lib/audioRecorder'
import {
  evaluateEnglishRepetition,
  evaluateTranscriptLocally,
  getDemoTranscriptForQuestion,
  type EnglishRepetitionResult,
} from '@/lib/evaluator'
import { transcribeAudioLocally } from '@/lib/localWhisper'
import { speakText, stopSpeaking } from '@/lib/tts'
import type {
  AiBackendStatus,
  EvaluationResult,
  LanguageMode,
  SessionQuestionRecord,
  VivaQuestion,
} from '@/types/viva'

interface PracticeScreenProps {
  topicTitle: string
  questions: VivaQuestion[]
  languageMode: LanguageMode
  aiStatus: AiBackendStatus
  initialNotice?: string
  onCompleteSession: (records: SessionQuestionRecord[]) => void
  onExit: () => void
}

type Stage = 'ready' | 'recording' | 'processing' | 'feedback'

export function PracticeScreen({
  topicTitle,
  questions,
  languageMode,
  aiStatus,
  initialNotice,
  onCompleteSession,
  onExit,
}: PracticeScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [stage, setStage] = useState<Stage>('ready')
  const [muted, setMuted] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [showHint, setShowHint] = useState(false)

  // Recording UI state
  const [elapsedMs, setElapsedMs] = useState(0)
  const [bars, setBars] = useState<number[]>(() => new Array(24).fill(0.14))
  const [voiceDetected, setVoiceDetected] = useState(false)
  const [liveCaption, setLiveCaption] = useState('')
  const [micAlert, setMicAlert] = useState<string | null>(null)
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null)
  const [processingMessage, setProcessingMessage] = useState(
    'Evaluating your viva response...'
  )
  const [processingPercent, setProcessingPercent] = useState<number | null>(null)

  // Manual / demo fallback drawer
  const [showFallbackInput, setShowFallbackInput] = useState(false)
  const [typedAnswer, setTypedAnswer] = useState('')

  // Evaluation state
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null)
  const [recalcToast, setRecalcToast] = useState(false)
  const [attemptsOnCurrent, setAttemptsOnCurrent] = useState(0)
  const [records, setRecords] = useState<SessionQuestionRecord[]>([])

  // Proper English repeat-after-me practice state
  const [repeatState, setRepeatState] = useState<
    'idle' | 'recording' | 'checking'
  >('idle')
  const [repeatVoiceDetected, setRepeatVoiceDetected] = useState(false)
  const [repeatResult, setRepeatResult] =
    useState<EnglishRepetitionResult | null>(null)
  const [repeatError, setRepeatError] = useState<string | null>(null)

  const speechReqIdRef = useRef(0)

  const currentQuestion = questions[currentIndex]
  const langOption =
    LANGUAGE_OPTIONS.find((l) => l.id === languageMode) ?? LANGUAGE_OPTIONS[0]
  const isLastQuestion = currentIndex + 1 >= questions.length

  const speakQuestionAloud = async (
    q: VivaQuestion,
    index: number,
    isMuted: boolean
  ) => {
    const reqId = ++speechReqIdRef.current
    stopSpeaking()
    if (isMuted) return

    const spokenText = `Question ${index + 1}: ${q.prompt}`
    let audioDataUrl: string | null = null

    if (aiStatus.configured) {
      try {
        const res = await generateQuestionSpeech({ data: { text: spokenText } })
        if (reqId !== speechReqIdRef.current) return
        audioDataUrl = res.audioDataUrl
      } catch {
        audioDataUrl = null
      }
    }

    if (reqId !== speechReqIdRef.current) return
    speakText(spokenText, {
      audioDataUrl,
      muted: isMuted,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    })
  }

  // Speak question aloud on question change & clean up recorder on unmount
  useEffect(() => {
    setStage('ready')
    setShowHint(false)
    setEvaluation(null)
    setMicAlert(null)
    setLiveCaption('')
    setTypedAnswer('')
    setShowFallbackInput(false)
    setAttemptsOnCurrent(0)
    setElapsedMs(0)
    setProcessingPercent(null)
    setRepeatState('idle')
    setRepeatResult(null)
    setRepeatError(null)
    setRepeatVoiceDetected(false)
    setRecordedAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    void speakQuestionAloud(currentQuestion, currentIndex, muted)

    return () => {
      stopSpeaking()
      void audioRecorder.cancel()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, currentQuestion.id])

  const handleToggleMute = () => {
    const next = !muted
    setMuted(next)
    if (next) {
      stopSpeaking()
      setIsSpeaking(false)
    }
  }

  const handleStartRecording = async () => {
    stopSpeaking()
    setIsSpeaking(false)
    setMicAlert(null)
    setLiveCaption('')
    setElapsedMs(0)
    setVoiceDetected(false)
    setBars(new Array(24).fill(0.14))

    try {
      await audioRecorder.start(langOption.sttLang, {
        onTick: (ms) => setElapsedMs(ms),
        onLevels: (nextBars, rms) => {
          setBars(nextBars)
          if (rms > 0.012) setVoiceDetected(true)
        },
        onLiveCaption: (text) => setLiveCaption(text),
        onError: (msg) => setMicAlert(msg),
      })
      setStage('recording')
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Microphone access denied. You can use the Type / Simulate Answer panel below.'
      setMicAlert(msg)
      setShowFallbackInput(true)
      setStage('ready')
    }
  }

  const handleCancelRecording = async () => {
    await audioRecorder.cancel()
    setElapsedMs(0)
    setLiveCaption('')
    setStage('ready')
  }

  const submitToEvaluation = async (payload: {
    audioBase64?: string
    mimeType?: string
    clientTranscript?: string
    durationSec: number
    noiseFloorRms?: number
    peakRms?: number
  }) => {
    setStage('processing')
    setMicAlert(null)

    try {
      const result = await transcribeAndScore({
        data: {
          audioBase64: payload.audioBase64,
          mimeType: payload.mimeType,
          clientTranscript: payload.clientTranscript,
          durationSec: payload.durationSec,
          noiseFloorRms: payload.noiseFloorRms,
          peakRms: payload.peakRms,
          question: {
            id: currentQuestion.id,
            topicId: currentQuestion.topicId,
            topicTitle: currentQuestion.topicTitle,
            prompt: currentQuestion.prompt,
            hint: currentQuestion.hint,
            rubric: currentQuestion.rubric,
          },
          languageMode,
          questionIndex: currentIndex,
          totalQuestions: questions.length,
        },
      })

      setEvaluation(result)
      setAttemptsOnCurrent((n) => n + 1)
      setRepeatState('idle')
      setRepeatResult(null)
      setRepeatError(null)
      setStage('feedback')

      // Automatically play 2-sentence critique, then repeat the proper English model answer aloud for practice
      if (!muted) {
        speakText(result.feedbackText, {
          audioDataUrl: result.feedbackAudioUrl,
          muted,
          onStart: () => setIsSpeaking(true),
          onEnd: () => {
            if (result.modelEnglishAnswer) {
              speakText(
                `Now listen to the proper English answer and try repeating it: ${result.modelEnglishAnswer}`,
                {
                  muted: false,
                  rate: 0.92,
                  onStart: () => setIsSpeaking(true),
                  onEnd: () => setIsSpeaking(false),
                }
              )
            } else {
              setIsSpeaking(false)
            }
          },
        })
      }
    } catch {
      // Ultimate safety fallback: evaluate the REAL transcript locally if server call fails
      if (!payload.clientTranscript?.trim()) {
        setStage('ready')
        setMicAlert(
          "Couldn't transcribe your recording right now. Play back your audio below, try again, or type what you said."
        )
        setShowFallbackInput(true)
        return
      }
      const fallback = evaluateTranscriptLocally({
        transcript: payload.clientTranscript.trim(),
        question: currentQuestion,
        durationSec: payload.durationSec,
        languageMode,
        questionIndex: currentIndex,
        totalQuestions: questions.length,
      })
      setEvaluation(fallback)
      setAttemptsOnCurrent((n) => n + 1)
      setStage('feedback')
    }
  }

  const handleStopAndSubmit = async () => {
    const rec = await audioRecorder.stop()

    // Silence or accidental mic tap (< 1.5s): discard audio unpenalized
    if (rec.tooShortOrSilent) {
      setStage('ready')
      setElapsedMs(0)
      setLiveCaption('')
      setMicAlert("I couldn't hear anything. Tap to speak again.")
      return
    }

    // Preserve playable WAV (preferred, universal) or WebM recording URL so student can verify their spoken audio
    const playableBlob = rec.wavBlob ?? rec.blob
    if (playableBlob) {
      const nextUrl = URL.createObjectURL(playableBlob)
      setRecordedAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return nextUrl
      })
    }

    setStage('processing')
    setMicAlert(null)
    setProcessingPercent(null)

    let resolvedTranscript = rec.clientTranscript.trim()

    // When OPENAI_API_KEY is not configured and browser SpeechRecognition didn't capture words
    // (e.g. Brave blocks Google's cloud Speech API), run real local Whisper AI directly on captured 16kHz PCM!
    if (!aiStatus.configured && !resolvedTranscript && (rec.pcm16k || rec.blob)) {
      try {
        setProcessingMessage(
          'Transcribing your real voice with local Whisper AI...'
        )
        resolvedTranscript = await transcribeAudioLocally(
          { pcm16k: rec.pcm16k, blob: rec.wavBlob ?? rec.blob },
          languageMode,
          (update) => {
            setProcessingMessage(update.message)
            setProcessingPercent(
              update.stage === 'downloading' && typeof update.percent === 'number'
                ? update.percent
                : null
            )
          }
        )
      } catch (err) {
        setStage('ready')
        setProcessingPercent(null)
        const reason =
          err instanceof Error ? err.message : 'Local Whisper failed to load'
        setMicAlert(
          `Could not run local Whisper transcription (${reason}). Play back your recording below or type your answer.`
        )
        setShowFallbackInput(true)
        return
      }

      if (!resolvedTranscript) {
        setStage('ready')
        setProcessingPercent(null)
        setMicAlert(
          "I couldn't hear clear words in that recording. Listen to your recording below and tap to speak again."
        )
        return
      }
    }

    setProcessingPercent(null)
    setProcessingMessage('Grading CS rubric & generating examiner feedback...')

    let audioBase64: string | undefined
    if (aiStatus.configured && rec.blob) {
      try {
        audioBase64 = await blobToBase64(rec.blob)
      } catch {
        audioBase64 = undefined
      }
    }

    await submitToEvaluation({
      audioBase64,
      mimeType: rec.mimeType,
      clientTranscript: resolvedTranscript || undefined,
      durationSec: rec.durationSec,
      noiseFloorRms: rec.noiseFloorRms,
      peakRms: rec.peakRms,
    })
  }

  const handleSubmitTypedOrDemo = async (overrideText?: string, simulateNoise = false) => {
    const text = (overrideText ?? typedAnswer).trim()
    if (!text) return
    const estimatedDuration = Math.max(
      4,
      Math.round((text.split(/\s+/).length / 130) * 60)
    )
    await submitToEvaluation({
      clientTranscript: text,
      durationSec: estimatedDuration,
      noiseFloorRms: simulateNoise ? 0.06 : 0.01,
      peakRms: simulateNoise ? 0.11 : 0.25,
    })
  }

  // Inline word edit recalculates rubric checklist & score immediately without re-recording
  const handleEditTranscriptWord = (index: number, newValue: string) => {
    if (!evaluation) return
    const nextTokens = evaluation.tokens.map((tok, i) =>
      i === index
        ? {
            ...tok,
            text: newValue,
            confidence: 0.99,
            isLowConfidence: false,
            edited: true,
          }
        : tok
    )
    const updatedTranscript = nextTokens.map((t) => t.text).join(' ')
    const recalculated = evaluateTranscriptLocally({
      transcript: updatedTranscript,
      question: currentQuestion,
      durationSec: evaluation.durationSec,
      languageMode,
      noiseDetected: evaluation.noiseDetected,
      aiMode: evaluation.aiMode,
      questionIndex: currentIndex,
      totalQuestions: questions.length,
      existingTokens: nextTokens,
      feedbackAudioUrl: null,
      modelEnglishAnswer: evaluation.modelEnglishAnswer,
    })

    setEvaluation(recalculated)
    setRecalcToast(true)
    setTimeout(() => setRecalcToast(false), 2200)
  }

  const handleStartEnglishRepeat = async () => {
    stopSpeaking()
    setIsSpeaking(false)
    setRepeatError(null)
    setRepeatVoiceDetected(false)
    try {
      await audioRecorder.start('en-IN', {
        onTick: () => {},
        onLevels: (_bars, rms) => {
          if (rms > 0.012) setRepeatVoiceDetected(true)
        },
        onError: (msg) => setRepeatError(msg),
      })
      setRepeatState('recording')
    } catch (err) {
      setRepeatError(
        err instanceof Error
          ? err.message
          : 'Microphone permission denied. Please allow mic access to practice repeating in English.'
      )
      setRepeatState('idle')
    }
  }

  const handleStopEnglishRepeat = async () => {
    if (!evaluation) return
    const rec = await audioRecorder.stop()
    if (rec.tooShortOrSilent) {
      setRepeatState('idle')
      setRepeatError("I couldn't hear your repetition clearly. Tap Repeat in English and speak aloud.")
      return
    }

    setRepeatState('checking')
    setRepeatError(null)
    try {
      let spoken = rec.clientTranscript.trim()
      if (!spoken && (rec.pcm16k || rec.wavBlob || rec.blob)) {
        spoken = await transcribeAudioLocally(
          { pcm16k: rec.pcm16k, blob: rec.wavBlob ?? rec.blob },
          'indian-english'
        )
      }
      if (!spoken) {
        setRepeatError(
          "Couldn't detect clear English words. Listen at 0.82× speed and try speaking closer to the mic."
        )
        setRepeatState('idle')
        return
      }
      const checked = evaluateEnglishRepetition(
        spoken,
        evaluation.modelEnglishAnswer
      )
      setRepeatResult(checked)
    } catch (err) {
      setRepeatError(
        err instanceof Error
          ? err.message
          : 'Could not transcribe repetition right now.'
      )
    } finally {
      setRepeatState('idle')
    }
  }

  const handleTryAgain = () => {
    stopSpeaking()
    void audioRecorder.cancel()
    setEvaluation(null)
    setMicAlert(null)
    setLiveCaption('')
    setRepeatState('idle')
    setRepeatResult(null)
    setRepeatError(null)
    setStage('ready')
  }

  const handleNextOrFinish = () => {
    if (!evaluation) return
    stopSpeaking()
    const updatedRecords: SessionQuestionRecord[] = [
      ...records.filter((r) => r.question.id !== currentQuestion.id),
      {
        question: currentQuestion,
        evaluation,
        attempts: Math.max(1, attemptsOnCurrent),
      },
    ]

    if (isLastQuestion) {
      onCompleteSession(updatedRecords)
    } else {
      setRecords(updatedRecords)
      setCurrentIndex((i) => i + 1)
    }
  }

  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100)

  const sampleAnswer = getDemoTranscriptForQuestion(currentQuestion, languageMode)
  const noisySampleAnswer = sampleAnswer
    .replace(/\bchaining\b/i, 'chain in')
    .replace(/\blinear probing\b/i, 'linear proving')
    .replace(/\bscheduler\b/i, 'isk-eduler')

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-8">
      {/* Top Session Bar */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-4 pb-3 pt-3.5 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[11px] font-bold text-white">
                Q {currentIndex + 1} / {questions.length}
              </span>
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                {langOption.label}
              </span>
            </div>
            <p className="mt-1 truncate text-xs font-semibold text-slate-600">
              {topicTitle}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleMute}
              title={muted ? 'Unmute examiner voice' : 'Mute examiner voice'}
              className={`rounded-xl border p-2 transition ${
                muted
                  ? 'border-slate-200 bg-slate-100 text-slate-400'
                  : 'border-indigo-200 bg-indigo-50 text-indigo-700'
              }`}
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className={`h-4 w-4 ${isSpeaking ? 'animate-pulse' : ''}`} />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeaking()
                void audioRecorder.cancel()
                onExit()
              }}
              title="Exit viva session"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Question Progress Bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      <main className="flex-1 space-y-4 px-4 pt-4">
        {initialNotice && currentIndex === 0 && stage === 'ready' && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-[11px] font-medium text-indigo-800">
            {initialNotice}
          </div>
        )}

        {/* Question Delivery Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              Examiner Question
            </span>
            <button
              type="button"
              onClick={() =>
                void speakQuestionAloud(currentQuestion, currentIndex, false)
              }
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Volume2 className="h-3.5 w-3.5" />
              {isSpeaking ? 'Speaking...' : 'Replay Voice'}
            </button>
          </div>

          <h1 className="mt-2.5 text-base font-bold leading-snug text-slate-900">
            {currentQuestion.prompt}
          </h1>

          {/* Hidden Hint Dropdown */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-indigo-700"
            >
              <HelpCircle className="h-3.5 w-3.5 text-amber-500" />
              {showHint ? 'Hide Hint' : 'Need a Hint?'}
              {showHint ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
              {currentQuestion.rubric.length} rubric points
            </span>
          </div>

          {showHint && (
            <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 text-xs leading-relaxed text-amber-950">
              <span className="font-bold">Hint: </span>
              {currentQuestion.hint}
            </div>
          )}
        </section>

        {/* Silence / Short Tap / Mic Warning Banner */}
        {micAlert && (
          <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs font-semibold text-amber-900">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{micAlert}</span>
            </div>
            {recordedAudioUrl && stage === 'ready' && (
              <audio
                controls
                src={recordedAudioUrl}
                className="h-9 w-full"
              />
            )}
          </div>
        )}

        {/* STAGE 1: Ready to Record */}
        {stage === 'ready' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xs">
            <p className="text-xs font-medium text-slate-500">
              Speak naturally in <strong className="text-slate-700">{langOption.label}</strong> — switch tabs anytime to peek at notes without stopping capture.
            </p>

            {/* Pulsing Mic CTA */}
            <div className="relative mx-auto mt-6 flex h-24 w-24 items-center justify-center">
              <span className="animate-mic-ring absolute inset-0 rounded-full bg-indigo-500/35" />
              <button
                type="button"
                onClick={() => void handleStartRecording()}
                className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-indigo-700 text-white shadow-xl shadow-indigo-600/35 transition hover:scale-105 active:scale-95"
                aria-label="Tap to answer"
              >
                <Mic className="h-8 w-8" />
              </button>
            </div>

            <p className="mt-4 text-sm font-bold text-slate-900">
              Tap to answer
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Audio filtered 300–3400Hz • Recordings under 1.5s are discarded unpenalized
            </p>

            {/* No-Mic / Reviewer Quick Test Drawer */}
            <div className="mt-5 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowFallbackInput((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
              >
                <Keyboard className="h-3.5 w-3.5" />
                {showFallbackInput
                  ? 'Hide text / simulator fallback'
                  : 'No mic or noisy canteen? Type or simulate answer'}
              </button>

              {showFallbackInput && (
                <div className="mt-3 space-y-2.5 text-left">
                  <textarea
                    rows={3}
                    value={typedAnswer}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    placeholder={`Type your ${langOption.label} answer here...`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!typedAnswer.trim()}
                      onClick={() => void handleSubmitTypedOrDemo()}
                      className="flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                      Grade Typed Answer
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSubmitTypedOrDemo(noisySampleAnswer, true)}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Simulate {langOption.shortLabel} Answer
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* STAGE 2: Recording Active (Tab-Shift Safe) */}
        {stage === 'recording' && (
          <section className="space-y-3">
            <WaveformVisualizer
              bars={bars}
              elapsedMs={elapsedMs}
              voiceDetected={voiceDetected}
            />

            {liveCaption && (
              <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600">
                <span className="font-bold text-slate-400">LIVE PREVIEW: </span>
                {liveCaption}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => void handleCancelRecording()}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-slate-300 bg-white py-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleStopAndSubmit()}
                className="col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-600/25 transition hover:bg-rose-700 active:scale-[0.99]"
              >
                <Square className="h-4 w-4 fill-white" />
                Stop &amp; Submit
              </button>
            </div>
          </section>
        )}

        {/* STAGE 3: Transcribing & Rubric Grading */}
        {stage === 'processing' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
            <Loader2 className="mx-auto h-9 w-9 animate-spin text-indigo-600" />
            <h2 className="mt-3 text-sm font-bold text-slate-900">
              {processingMessage}
            </h2>
            {processingPercent !== null && (
              <div className="mx-auto mt-3 w-full max-w-xs overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-2 rounded-full bg-indigo-600 transition-all duration-200"
                  style={{ width: `${Math.min(100, Math.max(4, processingPercent))}%` }}
                />
              </div>
            )}
            <p className="mt-2 text-xs text-slate-500">
              {processingPercent !== null
                ? 'First-time local Whisper model download (cached in your browser afterwards — works in Brave with zero API keys).'
                : `Transcribing your real voice & grading ${currentQuestion.rubric.length} rubric points for ${langOption.label}.`}
            </p>
          </section>
        )}

        {/* STAGE 4: Instant Evaluation & Spoken Feedback */}
        {stage === 'feedback' && evaluation && (
          <section className="space-y-3.5">
            {/* Background noise warning when STT confidence drops */}
            {evaluation.lowConfidenceDetected && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                <MessageSquareWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Background noise detected. Tap any underlined word to edit
                  before scoring.
                </span>
              </div>
            )}

            {/* Instant Score Recalculated Toast */}
            {recalcToast && (
              <div className="rounded-xl bg-emerald-600 px-3.5 py-2 text-center text-xs font-bold text-white shadow-sm">
                ✓ Word updated — rubric score recalculated instantly!
              </div>
            )}

            {/* Delivery Stats Row */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Score
                </p>
                <p
                  className={`mt-1 text-2xl font-extrabold ${
                    evaluation.score >= 75
                      ? 'text-emerald-600'
                      : evaluation.score >= 50
                        ? 'text-amber-600'
                        : 'text-rose-600'
                  }`}
                >
                  {evaluation.score}%
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-xs">
                <p className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <Gauge className="h-3 w-3" />
                  Pace
                </p>
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {evaluation.wpm}{' '}
                  <span className="text-[11px] font-semibold text-slate-400">
                    WPM
                  </span>
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Fillers
                </p>
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {evaluation.fillerCount}
                </p>
              </div>
            </div>

            {evaluation.fillersFound.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 px-1 text-[11px] text-slate-500">
                <span className="font-semibold">Fillers detected:</span>
                {Array.from(new Set(evaluation.fillersFound)).map((f) => (
                  <span
                    key={f}
                    className="rounded-full bg-slate-200/80 px-2 py-0.5 font-medium text-slate-700"
                  >
                    &ldquo;{f}&rdquo;
                  </span>
                ))}
              </div>
            )}

            {/* Recorded Voice Playback Verification */}
            {recordedAudioUrl && (
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-xs">
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Your Recorded Voice
                </p>
                <audio controls src={recordedAudioUrl} className="h-9 w-full" />
              </div>
            )}

            {/* Editable Transcript (tap underlined words to fix & recalculate immediately) */}
            <EditableTranscript
              tokens={evaluation.tokens}
              onEditToken={handleEditTranscriptWord}
            />

            {/* 2-Sentence Spoken Feedback Card */}
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                  Examiner Spoken Critique
                </span>
                <button
                  type="button"
                  onClick={() =>
                    speakText(evaluation.feedbackText, {
                      audioDataUrl: evaluation.feedbackAudioUrl,
                      muted: false,
                      onStart: () => setIsSpeaking(true),
                      onEnd: () => setIsSpeaking(false),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 shadow-xs hover:bg-indigo-100"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Replay
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed font-medium text-indigo-950">
                &ldquo;{evaluation.feedbackText}&rdquo;
              </p>
            </div>

            {/* Proper English Answer — Listen & Repeat Practice Card */}
            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50/80 to-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    <Sparkles className="h-3.5 w-3.5" />
                    Proper English Answer • Practice Speaking
                  </span>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Listen to the interview-ready English answer and repeat it aloud to sharpen your English
                  </p>
                </div>
              </div>

              {/* Proper English Model Answer (highlights matched words after repeating) */}
              <div className="mt-3 rounded-xl border border-emerald-200/80 bg-white p-3 text-xs leading-relaxed text-slate-800">
                {repeatResult ? (
                  <p className="flex flex-wrap gap-x-1 gap-y-1">
                    {repeatResult.wordResults.map((item, idx) => (
                      <span
                        key={`${idx}-${item.word}`}
                        className={
                          item.matched
                            ? 'rounded bg-emerald-100 px-1 font-semibold text-emerald-900'
                            : 'text-slate-400'
                        }
                      >
                        {item.word}
                      </span>
                    ))}
                  </p>
                ) : (
                  <p className="font-medium text-slate-800">
                    &ldquo;{evaluation.modelEnglishAnswer}&rdquo;
                  </p>
                )}
              </div>

              {/* Playback Speed Controls + Repeat After Me Mic */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    speakText(evaluation.modelEnglishAnswer, {
                      muted: false,
                      rate: 0.96,
                      onStart: () => setIsSpeaking(true),
                      onEnd: () => setIsSpeaking(false),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-[11px] font-bold text-emerald-800 shadow-2xs transition hover:bg-emerald-50"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Listen (1.0×)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    speakText(evaluation.modelEnglishAnswer, {
                      muted: false,
                      rate: 0.8,
                      onStart: () => setIsSpeaking(true),
                      onEnd: () => setIsSpeaking(false),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-[11px] font-bold text-emerald-800 shadow-2xs transition hover:bg-emerald-50"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Slow (0.8×)
                </button>

                {repeatState === 'idle' && (
                  <button
                    type="button"
                    onClick={() => void handleStartEnglishRepeat()}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-emerald-700"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    {repeatResult ? 'Repeat Again' : 'Repeat in English'}
                  </button>
                )}

                {repeatState === 'recording' && (
                  <button
                    type="button"
                    onClick={() => void handleStopEnglishRepeat()}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-[11px] font-bold text-white shadow-sm animate-pulse hover:bg-rose-700"
                  >
                    <Square className="h-3 w-3 fill-white" />
                    {repeatVoiceDetected ? 'Hearing You ✓ • Stop' : 'Speaking... Stop'}
                  </button>
                )}

                {repeatState === 'checking' && (
                  <span className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-600">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Checking English...
                  </span>
                )}
              </div>

              {repeatError && (
                <p className="mt-2.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
                  {repeatError}
                </p>
              )}

              {repeatResult && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-900">
                      English Practice Match
                    </span>
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                      {repeatResult.matchPct}%
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-emerald-900">
                    {repeatResult.feedback}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-500">
                    You said: &ldquo;{repeatResult.spokenText}&rdquo;
                  </p>
                </div>
              )}
            </div>

            {/* Rubric Checklist (Covered Green ✓ / Missed Grey) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Rubric Checklist
                </h3>
                <span className="text-xs font-bold text-emerald-700">
                  {evaluation.coveredPoints.length} / {currentQuestion.rubric.length}{' '}
                  covered
                </span>
              </div>

              <ul className="mt-3 space-y-2">
                {currentQuestion.rubric.map((point) => {
                  const isCovered = evaluation.coveredPoints.includes(point.label)
                  const matchNote = evaluation.matchedNotes[point.label]
                  return (
                    <li
                      key={point.id}
                      className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs ${
                        isCovered
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                      }`}
                    >
                      {isCovered ? (
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                      )}
                      <div>
                        <p className="font-semibold leading-snug">{point.label}</p>
                        {isCovered && matchNote && (
                          <p className="mt-0.5 text-[10px] font-medium text-emerald-700">
                            {matchNote}
                          </p>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>

            {/* Bottom Actions: Try Again / Next Question */}
            <div className="grid grid-cols-5 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleTryAgain}
                className="col-span-2 flex items-center justify-center gap-1.5 rounded-2xl border border-slate-300 bg-white py-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Try Again
              </button>
              <button
                type="button"
                onClick={handleNextOrFinish}
                className="col-span-3 flex items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.99]"
              >
                {isLastQuestion ? 'View Score Summary' : 'Next Question'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
