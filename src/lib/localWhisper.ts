/**
 * Client-only Local Whisper STT engine
 * Runs real OpenAI Whisper (whisper-tiny ONNX/WASM) inside a dedicated Web Worker
 * so voice transcription works accurately in Brave, Chrome, Edge, and Firefox
 * with ZERO API keys and ZERO Google cloud SpeechRecognition blocks.
 */

export interface WhisperProgressUpdate {
  stage: 'downloading' | 'transcribing'
  percent?: number
  message: string
}

let workerInstance: Worker | null = null
let requestCounter = 0

function getWhisperWorker(): Worker {
  if (typeof window === 'undefined') {
    throw new Error('Local Whisper can only run in the browser')
  }
  if (!workerInstance) {
    workerInstance = new Worker(new URL('./whisper.worker.ts', import.meta.url), {
      type: 'module',
    })
  }
  return workerInstance
}

/**
 * Decodes any recorded browser audio Blob (audio/webm;codecs=opus, ogg, mp4)
 * into a 16kHz mono Float32Array suitable for Whisper.
 */
async function decodeBlobTo16kMono(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer()
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext

  const decodeCtx = new AudioCtx()
  try {
    const decoded = await decodeCtx.decodeAudioData(arrayBuffer.slice(0))
    const targetSampleRate = 16000
    const frameCount = Math.max(1, Math.ceil(decoded.duration * targetSampleRate))

    const offlineCtx = new OfflineAudioContext(1, frameCount, targetSampleRate)
    const source = offlineCtx.createBufferSource()
    source.buffer = decoded
    source.connect(offlineCtx.destination)
    source.start(0)

    const rendered = await offlineCtx.startRendering()
    const channelData = rendered.getChannelData(0)

    // Gently normalize quiet laptop/phone mic recordings so Whisper catches soft speech clearly
    let peak = 0
    for (let i = 0; i < channelData.length; i++) {
      const abs = Math.abs(channelData[i])
      if (abs > peak) peak = abs
    }

    const out = new Float32Array(channelData.length)
    const gain = peak > 0.005 && peak < 0.7 ? Math.min(4, 0.85 / peak) : 1
    for (let i = 0; i < channelData.length; i++) {
      out[i] = Math.max(-1, Math.min(1, channelData[i] * gain))
    }

    return out
  } finally {
    await decodeCtx.close().catch(() => {})
  }
}

export async function transcribeAudioLocally(
  blob: Blob,
  languageMode: string,
  onProgress?: (update: WhisperProgressUpdate) => void
): Promise<string> {
  onProgress?.({
    stage: 'transcribing',
    message: 'Preparing 16kHz audio for local Whisper AI...',
  })

  const audioFloat32 = await decodeBlobTo16kMono(blob)
  const worker = getWhisperWorker()
  const id = ++requestCounter

  return new Promise<string>((resolve, reject) => {
    const handleMessage = (event: MessageEvent) => {
      const msg = event.data as {
        type: string
        id?: number
        status?: string
        progress?: number
        file?: string
        message?: string
        text?: string
        error?: string
      }

      if (msg.type === 'progress' && (msg.id === undefined || msg.id === id)) {
        const pct =
          typeof msg.progress === 'number' ? Math.round(msg.progress) : undefined
        onProgress?.({
          stage: 'downloading',
          percent: pct,
          message:
            pct !== undefined
              ? `Loading local Whisper AI (one-time download): ${pct}%`
              : 'Loading local Whisper AI model...',
        })
        return
      }

      if (msg.type === 'status' && msg.id === id) {
        onProgress?.({
          stage: 'transcribing',
          message: msg.message || 'Transcribing your recorded voice...',
        })
        return
      }

      if (msg.type === 'result' && msg.id === id) {
        worker.removeEventListener('message', handleMessage)
        worker.removeEventListener('error', handleError)
        // Clean common Whisper bracket artifacts like [BLANK_AUDIO] or (silence)
        const cleaned = (msg.text ?? '')
          .replace(/\[[^\]]*\]/g, '')
          .replace(/\((?:silence|music|noise|background noise|inaudible)\)/gi, '')
          .replace(/\s+/g, ' ')
          .trim()
        resolve(cleaned)
        return
      }

      if (msg.type === 'error' && msg.id === id) {
        worker.removeEventListener('message', handleMessage)
        worker.removeEventListener('error', handleError)
        reject(new Error(msg.error || 'Local Whisper failed'))
      }
    }

    const handleError = (err: ErrorEvent) => {
      worker.removeEventListener('message', handleMessage)
      worker.removeEventListener('error', handleError)
      reject(new Error(err.message || 'Whisper worker error'))
    }

    worker.addEventListener('message', handleMessage)
    worker.addEventListener('error', handleError)

    worker.postMessage(
      {
        type: 'transcribe',
        id,
        audio: audioFloat32,
        languageMode,
      },
      [audioFloat32.buffer]
    )
  })
}
