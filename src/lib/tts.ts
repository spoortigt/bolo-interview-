/**
 * Indian English TTS helper
 * - Plays server-generated Neural TTS audio data URL if available.
 * - Falls back smoothly to browser Web Speech API prioritizing Indian English (en-IN) voices.
 */

let currentAudioEl: HTMLAudioElement | null = null

export function stopSpeaking(): void {
  if (currentAudioEl) {
    try {
      currentAudioEl.pause()
      currentAudioEl.currentTime = 0
    } catch {
      // ignore
    }
    currentAudioEl = null
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      // ignore
    }
  }
}

function pickIndianEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null

  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-in' && /neural|natural|google|heera|ravi|neerja/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
    voices.find((v) => /india/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en-')) ||
    voices[0] ||
    null
  )
}

export function speakText(
  text: string,
  options?: {
    audioDataUrl?: string | null
    muted?: boolean
    rate?: number
    onStart?: () => void
    onEnd?: () => void
  }
): void {
  stopSpeaking()
  if (options?.muted || !text.trim()) {
    options?.onEnd?.()
    return
  }

  // Prefer server-synthesized neural TTS audio when available (at normal rate)
  if (
    options?.audioDataUrl &&
    (!options.rate || options.rate === 1) &&
    typeof Audio !== 'undefined'
  ) {
    const audio = new Audio(options.audioDataUrl)
    currentAudioEl = audio
    audio.onplay = () => options.onStart?.()
    audio.onended = () => {
      currentAudioEl = null
      options.onEnd?.()
    }
    audio.onerror = () => {
      currentAudioEl = null
      speakWithBrowserSynthesis(text, options)
    }
    audio.play().catch(() => {
      currentAudioEl = null
      speakWithBrowserSynthesis(text, options)
    })
    return
  }

  speakWithBrowserSynthesis(text, options)
}

function speakWithBrowserSynthesis(
  text: string,
  options?: {
    rate?: number
    onStart?: () => void
    onEnd?: () => void
  }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options?.onEnd?.()
    return
  }

  try {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-IN'
    utterance.rate = options?.rate ?? 0.96
    utterance.pitch = 1.0

    const voice = pickIndianEnglishVoice()
    if (voice) {
      utterance.voice = voice
    }

    utterance.onstart = () => options?.onStart?.()
    utterance.onend = () => options?.onEnd?.()
    utterance.onerror = () => options?.onEnd?.()

    window.speechSynthesis.speak(utterance)
  } catch {
    options?.onEnd?.()
  }
}
