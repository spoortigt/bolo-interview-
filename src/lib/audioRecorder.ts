/**
 * Singleton AudioRecorderController
 * - Enforces a single active capture pipeline so concurrent recordings never corrupt audio.
 * - Routes mic input through a 300Hz-3400Hz Web Audio bandpass filter to suppress hostel fan noise & chatter.
 * - Captures raw PCM Float32 samples directly via Web Audio (pumped via silent sink -> destination) and resamples
 *   to 16kHz mono in pure JS, eliminating Chromium/Brave WebM decodeAudioData failures.
 * - Also records audio/webm;codecs=opus via MediaRecorder for optional cloud Whisper upload.
 * - Uses an inline Web Worker with setInterval for tab-shift safe timing (decoupled from requestAnimationFrame).
 */

export interface RecordingCallbacks {
  onTick: (elapsedMs: number) => void
  onLevels: (bars: number[], rms: number) => void
  onLiveCaption?: (text: string) => void
  onError?: (message: string) => void
}

export interface RecordingResult {
  blob: Blob | null
  wavBlob: Blob | null
  pcm16k: Float32Array | null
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

function mergeAndResampleTo16k(
  buffers: Float32Array[],
  inputSampleRate: number
): Float32Array {
  const totalLen = buffers.reduce((sum, b) => sum + b.length, 0)
  if (totalLen === 0) return new Float32Array(0)

  const merged = new Float32Array(totalLen)
  let offset = 0
  for (const buf of buffers) {
    merged.set(buf, offset)
    offset += buf.length
  }

  const targetRate = 16000
  let resampled: Float32Array
  if (inputSampleRate === targetRate) {
    resampled = merged
  } else {
    const ratio = inputSampleRate / targetRate
    const outLen = Math.max(1, Math.round(merged.length / ratio))
    resampled = new Float32Array(outLen)
    for (let i = 0; i < outLen; i++) {
      const srcIdx = i * ratio
      const idx0 = Math.floor(srcIdx)
      const idx1 = Math.min(idx0 + 1, merged.length - 1)
      const frac = srcIdx - idx0
      resampled[i] = merged[idx0] * (1 - frac) + merged[idx1] * frac
    }
  }

  // Gently normalize quiet microphone captures so Whisper hears soft hostel speech clearly
  let peak = 0
  for (let i = 0; i < resampled.length; i++) {
    const abs = Math.abs(resampled[i])
    if (abs > peak) peak = abs
  }
  if (peak > 0.004 && peak < 0.75) {
    const gain = Math.min(4.5, 0.85 / peak)
    for (let i = 0; i < resampled.length; i++) {
      resampled[i] = Math.max(-1, Math.min(1, resampled[i] * gain))
    }
  }

  return resampled
}

function encodeWavFromPcm16k(samples: Float32Array, sampleRate = 16000): Blob {
  const numBytes = samples.length * 2
  const buffer = new ArrayBuffer(44 + numBytes)
  const view = new DataView(buffer)

  const writeStr = (pos: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(pos + i, str.charCodeAt(i))
    }
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + numBytes, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true) // PCM chunk size
  view.setUint16(20, 1, true) // PCM format
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, numBytes, true)

  let pos = 44
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(pos, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true)
    pos += 2
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

class AudioRecorderController {
  private mediaRecorder: MediaRecorder | null = null
  private rawStream: MediaStream | null = null
  private audioContext: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private processorNode: ScriptProcessorNode | null = null
  private worker: Worker | null = null
  private fallbackTimer: ReturnType<typeof setInterval> | null = null
  private levelInterval: ReturnType<typeof setInterval> | null = null
  private recognition: BrowserSpeechRecognition | null = null

  private chunks: Blob[] = []
  private pcmChunks: Float32Array[] = []
  private captureSampleRate = 48000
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
        'Microphone API unavailable in this browser. Open VivaVoice over HTTPS (or localhost) or use the Type / Simulate Answer drawer below.'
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
    this.pcmChunks = []
    this.rmsSamples = []
    this.peakRms = 0
    this.elapsedMs = 0
    this.liveFinalTranscript = ''
    this.liveInterimTranscript = ''
    this.speechRecFailed = false

    // Build Web Audio 300Hz-3400Hz bandpass pre-filter + direct PCM capture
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
      this.captureSampleRate = ctx.sampleRate || 48000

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

      // Direct PCM collector pumped via zero-gain sink so Chromium/Brave always runs the audio graph
      const processor = ctx.createScriptProcessor(4096, 1, 1)
      processor.onaudioprocess = (event: AudioProcessingEvent) => {
        if (!this.isRecording) return
        const input = event.inputBuffer.getChannelData(0)
        const copy = new Float32Array(input.length)
        copy.set(input)
        this.pcmChunks.push(copy)

        // Also compute real RMS directly from PCM buffer so silence detection is exact
        let sumSq = 0
        for (let i = 0; i < copy.length; i++) {
          sumSq += copy[i] * copy[i]
        }
        const rms = Math.sqrt(sumSq / copy.length)
        this.rmsSamples.push(rms)
        if (rms > this.peakRms) this.peakRms = rms
      }
      this.processorNode = processor

      const silentSink = ctx.createGain()
      silentSink.gain.value = 0

      source.connect(highpass)
      highpass.connect(lowpass)
      lowpass.connect(gain)
      gain.connect(analyser)
      gain.connect(processor)
      processor.connect(silentSink)
      silentSink.connect(ctx.destination)
    } catch {
      // Continue with MediaRecorder even if Web Audio setup fails
    }

    // Record raw mic stream via MediaRecorder (audio/webm;codecs=opus) for cloud Whisper upload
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

    if (typeof MediaRecorder !== 'undefined') {
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream)

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          this.chunks.push(event.data)
        }
      }

      recorder.onerror = () => {
        callbacks.onError?.('Audio capture encountered an error. Please try again.')
      }

      this.mediaRecorder = recorder
      recorder.start(500)
    }

    this.startedAt = Date.now()
    this.isRecording = true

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

    // Live waveform sampling via setInterval (decoupled from browser animation frames)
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
      if (rms > this.peakRms) this.peakRms = rms

      const bars: number[] = []
      const barCount = 24
      const stride = Math.max(1, Math.floor((freqData.length * 0.65) / barCount))
      for (let b = 0; b < barCount; b++) {
        let bucket = 0
        for (let j = 0; j < stride; j++) {
          bucket += freqData[b * stride + j] ?? 0
        }
        const avg = bucket / stride / 255
        bars.push(Math.min(1, Math.max(0.08, avg * 1.55)))
      }
      callbacks.onLevels(bars, rms)
    }, 80)

    // Best-effort parallel browser SpeechRecognition (works on Chrome/Edge; Brave falls back to Local Whisper)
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
        if (
          event.error === 'network' ||
          event.error === 'service-not-allowed' ||
          event.error === 'not-allowed'
        ) {
          this.speechRecFailed = true
        }
      }
      rec.onend = () => {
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

    const pcm16k =
      this.pcmChunks.length > 0
        ? mergeAndResampleTo16k(this.pcmChunks, this.captureSampleRate)
        : null
    const wavBlob =
      pcm16k && pcm16k.length > 0 ? encodeWavFromPcm16k(pcm16k, 16000) : null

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

    // Discard accidental mic taps (< 1.5s) or completely dead mic silence
    if (durationSec < 1.5) {
      return {
        blob: null,
        wavBlob: null,
        pcm16k: null,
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

    const isSilent = peakRms < 0.004 && clientTranscript.length < 4
    if (isSilent) {
      return {
        blob: null,
        wavBlob,
        pcm16k: null,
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
      wavBlob,
      pcm16k,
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

    if (this.processorNode) {
      try {
        this.processorNode.onaudioprocess = null
        this.processorNode.disconnect()
      } catch {
        // ignore
      }
      this.processorNode = null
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
    this.pcmChunks = []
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
