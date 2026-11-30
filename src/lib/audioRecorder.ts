/**
 * Singleton AudioRecorderController
 * - Enforces a single active capture pipeline so concurrent recordings never corrupt audio.
 * - Routes mic input through a 300Hz-3400Hz Web Audio bandpass filter to suppress hostel fan noise & chatter.
 * - Uses an inline Web Worker with setInterval for tab-shift safe timing (decoupled from requestAnimationFrame).
 * - Detects accidental taps (< 1.5s) and silence using RMS amplitude tracking.
 */

export interface RecordingCallbacks {
  onTick: (elapsedMs: number) => void
  onLevels: (bars: number[], rms: number) => void
  onLiveCaption?: (text: string) => void
  onError?: (message: string) => void
}

export interface RecordingResult {
  blob: Blob | null
  mimeType: string
  durationSec: number
  avgRms: number
  peakRms: number
  noiseFloorRms: number
  clientTranscript: string
  speechRecFailed: boolean
  tooShortOrSilent: boolean
  reason?: 'too-short' | 'silent'
}

interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean
    0: { transcript: string }
  }>
}

function createTimerWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null
  try {
    const code = `
      let intervalId = null;
      let startedAt = 0;
      self.onmessage = function(e) {
        if (e.data === 'start') {
          if (intervalId) clearInterval(intervalId);
          startedAt = Date.now();
          intervalId = setInterval(function() {
            self.postMessage({ elapsedMs: Date.now() - startedAt });
          }, 100);
        } else if (e.data === 'stop') {
          if (intervalId) clearInterval(intervalId);
          intervalId = null;
        }
      };
    `
    const blob = new Blob([code], { type: 'application/javascript' })
    const url = URL.createObjectURL(blob)
    const worker = new Worker(url)
    URL.revokeObjectURL(url)
    return worker
  } catch {
    return null
  }
}

class AudioRecorderController {
  private mediaRecorder: MediaRecorder | null = null
  private rawStream: MediaStream | null = null
  private audioContext: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private worker: Worker | null = null
  private fallbackTimer: ReturnType<typeof setInterval> | null = null
  private levelInterval: ReturnType<typeof setInterval> | null = null
  private recognition: BrowserSpeechRecognition | null = null

  private chunks: Blob[] = []
  private startedAt = 0
  private elapsedMs = 0
  private rmsSamples: number[] = []
  private peakRms = 0
  private mimeType = 'audio/webm;codecs=opus'
  private liveFinalTranscript = ''
  private liveInterimTranscript = ''
  private speechRecFailed = false
  private isRecording = false

  public get active(): boolean {
    return this.isRecording
  }

  public async start(
    sttLang: string,
    callbacks: RecordingCallbacks
  ): Promise<void> {
    // Singleton guard: stop & clean up any existing recording pipeline first
    await this.cleanup()

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      throw new Error(
        'Microphone API unavailable in this browser. Use the Type / Simulate Answer drawer below.'
      )
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    })

    this.rawStream = stream
    this.chunks = []
    this.rmsSamples = []
    this.peakRms = 0
    this.elapsedMs = 0
    this.liveFinalTranscript = ''
    this.liveInterimTranscript = ''
    this.speechRecFailed = false

    // Build Web Audio 300Hz-3400Hz bandpass pre-filter for hostel fans & canteen chatter
    let recordStream: MediaStream = stream
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      const ctx = new AudioCtx()
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }
      this.audioContext = ctx

      const source = ctx.createMediaStreamSource(stream)

      const highpass = ctx.createBiquadFilter()
      highpass.type = 'highpass'
      highpass.frequency.value = 300
      highpass.Q.value = 0.7

      const lowpass = ctx.createBiquadFilter()
      lowpass.type = 'lowpass'
      lowpass.frequency.value = 3400
      lowpass.Q.value = 0.7

      const gain = ctx.createGain()
      gain.gain.value = 1.25

      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.75
      this.analyser = analyser

      const destination = ctx.createMediaStreamDestination()

      source.connect(highpass)
      highpass.connect(lowpass)
      lowpass.connect(gain)
      gain.connect(analyser)
      gain.connect(destination)

      recordStream = destination.stream
    } catch {
      // Fall back to direct mic stream if Web Audio API fails
      recordStream = stream
    }

    // Choose preferred MIME audio/webm;codecs=opus with safe fallback
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/mp4',
    ]
    const supportedMime =
      typeof MediaRecorder !== 'undefined'
        ? candidates.find((m) => MediaRecorder.isTypeSupported(m))
        : undefined
    this.mimeType = supportedMime ?? 'audio/webm'

    const recorder = supportedMime
      ? new MediaRecorder(recordStream, { mimeType: supportedMime })
      : new MediaRecorder(recordStream)

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        this.chunks.push(event.data)
      }
    }

    recorder.onerror = () => {
      callbacks.onError?.('Audio capture encountered an error. Please try again.')
    }

    this.mediaRecorder = recorder
    this.startedAt = Date.now()
    this.isRecording = true

    // Capture chunks every 500ms so switching tabs never drops buffered audio
    recorder.start(500)

    // Tab-shift safe timing via Web Worker setInterval (never throttled by rAF)
    const worker = createTimerWorker()
    if (worker) {
      this.worker = worker
      worker.onmessage = (event: MessageEvent<{ elapsedMs: number }>) => {
        this.elapsedMs = event.data.elapsedMs
        callbacks.onTick(this.elapsedMs)
      }
      worker.postMessage('start')
    } else {
      this.fallbackTimer = setInterval(() => {
        this.elapsedMs = Date.now() - this.startedAt
        callbacks.onTick(this.elapsedMs)
      }, 100)
    }

    // Waveform + RMS sampling via setInterval (decoupled from browser animation frames)
    const timeData = new Uint8Array(this.analyser?.fftSize ?? 256)
    const freqData = new Uint8Array(this.analyser?.frequencyBinCount ?? 128)
    this.levelInterval = setInterval(() => {
      if (!this.analyser) {
        callbacks.onLevels(new Array(24).fill(0.15), 0.04)
        return
      }
      this.analyser.getByteTimeDomainData(timeData)
      this.analyser.getByteFrequencyData(freqData)

      let sumSquares = 0
      for (let i = 0; i < timeData.length; i++) {
        const normalized = (timeData[i] - 128) / 128
        sumSquares += normalized * normalized
      }
      const rms = Math.sqrt(sumSquares / timeData.length)
      this.rmsSamples.push(rms)
      if (rms > this.peakRms) this.peakRms = rms

      // Downsample frequency spectrum to 24 crisp bars
      const bars: number[] = []
      const barCount = 24
      const stride = Math.max(1, Math.floor((freqData.length * 0.65) / barCount))
      for (let b = 0; b < barCount; b++) {
        let bucket = 0
        for (let j = 0; j < stride; j++) {
          bucket += freqData[b * stride + j] ?? 0
        }
        const avg = bucket / stride / 255
        bars.push(Math.min(1, Math.max(0.08, avg * 1.45)))
      }
      callbacks.onLevels(bars, rms)
    }, 80)

    // Best-effort parallel browser SpeechRecognition (en-IN) for zero-API-key mode & live captions
    this.startBrowserRecognition(sttLang, callbacks)
  }

  private startBrowserRecognition(
    sttLang: string,
    callbacks: RecordingCallbacks
  ): void {
    if (typeof window === 'undefined') return
    const SpeechRecCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => BrowserSpeechRecognition
          webkitSpeechRecognition?: new () => BrowserSpeechRecognition
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => BrowserSpeechRecognition
        }
      ).webkitSpeechRecognition

    if (!SpeechRecCtor) {
      this.speechRecFailed = true
      return
    }

    try {
      const rec = new SpeechRecCtor()
      rec.continuous = true
      rec.interimResults = true
      rec.lang = sttLang || 'en-IN'
      let accumulatedFinals = ''

      rec.onresult = (event) => {
        let sessionFinal = ''
        let interimText = ''
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i]
          const seg = item[0]?.transcript ?? ''
          if (item.isFinal) {
            sessionFinal += `${seg} `
          } else {
            interimText += seg
          }
        }
        this.liveFinalTranscript = `${accumulatedFinals} ${sessionFinal}`.trim()
        this.liveInterimTranscript = interimText.trim()
        const combined = `${this.liveFinalTranscript} ${this.liveInterimTranscript}`.trim()
        callbacks.onLiveCaption?.(combined)
      }
      rec.onerror = (event) => {
        // Brave blocks Google cloud SpeechRecognition with "network" / "service-not-allowed"
        if (
          event.error === 'network' ||
          event.error === 'service-not-allowed' ||
          event.error === 'not-allowed'
        ) {
          this.speechRecFailed = true
        }
      }
      rec.onend = () => {
        // Auto-restart in Chrome/Edge if user paused mid-sentence while still recording
        if (this.isRecording && !this.speechRecFailed && this.recognition === rec) {
          accumulatedFinals = this.liveFinalTranscript
          this.liveInterimTranscript = ''
          try {
            rec.start()
          } catch {
            // ignore restart race
          }
        }
      }
      rec.start()
      this.recognition = rec
    } catch {
      this.speechRecFailed = true
      this.recognition = null
    }
  }

  public async stop(): Promise<RecordingResult> {
    const durationSec = Math.max(
      (Date.now() - this.startedAt) / 1000,
      this.elapsedMs / 1000
    )

    const blob = await new Promise<Blob | null>((resolve) => {
      const rec = this.mediaRecorder
      if (!rec || rec.state === 'inactive') {
        resolve(
          this.chunks.length > 0
            ? new Blob(this.chunks, { type: this.mimeType })
            : null
        )
        return
      }
      rec.onstop = () => {
        resolve(
          this.chunks.length > 0
            ? new Blob(this.chunks, { type: this.mimeType })
            : null
        )
      }
      try {
        rec.stop()
      } catch {
        resolve(null)
      }
    })

    const clientTranscript =
      `${this.liveFinalTranscript} ${this.liveInterimTranscript}`.trim()
    const speechRecFailed = this.speechRecFailed

    const sortedRms = [...this.rmsSamples].sort((a, b) => a - b)
    const avgRms =
      this.rmsSamples.length > 0
        ? this.rmsSamples.reduce((a, b) => a + b, 0) / this.rmsSamples.length
        : 0
    const noiseFloorRms =
      sortedRms.length > 4
        ? sortedRms[Math.floor(sortedRms.length * 0.25)]
        : avgRms
    const peakRms = this.peakRms

    await this.cleanup()

    // Discard accidental mic taps (< 1.5s) or dead silence
    if (durationSec < 1.5) {
      return {
        blob: null,
        mimeType: this.mimeType,
        durationSec,
        avgRms,
        peakRms,
        noiseFloorRms,
        clientTranscript: '',
        speechRecFailed,
        tooShortOrSilent: true,
        reason: 'too-short',
      }
    }

    const isSilent = peakRms < 0.008 && clientTranscript.length < 4
    if (isSilent) {
      return {
        blob: null,
        mimeType: this.mimeType,
        durationSec,
        avgRms,
        peakRms,
        noiseFloorRms,
        clientTranscript: '',
        speechRecFailed,
        tooShortOrSilent: true,
        reason: 'silent',
      }
    }

    return {
      blob,
      mimeType: this.mimeType,
      durationSec,
      avgRms,
      peakRms,
      noiseFloorRms,
      clientTranscript,
      speechRecFailed,
      tooShortOrSilent: false,
    }
  }

  public async cancel(): Promise<void> {
    await this.cleanup()
  }

  private async cleanup(): Promise<void> {
    this.isRecording = false

    if (this.worker) {
      try {
        this.worker.postMessage('stop')
        this.worker.terminate()
      } catch {
        // ignore
      }
      this.worker = null
    }

    if (this.fallbackTimer) {
      clearInterval(this.fallbackTimer)
      this.fallbackTimer = null
    }

    if (this.levelInterval) {
      clearInterval(this.levelInterval)
      this.levelInterval = null
    }

    if (this.recognition) {
      try {
        this.recognition.abort()
      } catch {
        // ignore
      }
      this.recognition = null
    }

    if (this.mediaRecorder) {
      if (this.mediaRecorder.state !== 'inactive') {
        try {
          this.mediaRecorder.stop()
        } catch {
          // ignore
        }
      }
      this.mediaRecorder = null
    }

    if (this.rawStream) {
      for (const track of this.rawStream.getTracks()) {
        try {
          track.stop()
        } catch {
          // ignore
        }
      }
      this.rawStream = null
    }

    if (this.audioContext) {
      try {
        await this.audioContext.close()
      } catch {
        // ignore
      }
      this.audioContext = null
    }

    this.analyser = null
    this.chunks = []
  }
}

export const audioRecorder = new AudioRecorderController()

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      const commaIdx = result.indexOf(',')
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result)
    }
    reader.onerror = () => reject(new Error('Failed to encode audio blob'))
    reader.readAsDataURL(blob)
  })
}
