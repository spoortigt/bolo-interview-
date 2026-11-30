/**
 * Client-only Local Whisper STT engine
 * Runs real OpenAI Whisper (whisper-tiny ONNX/WASM) inside a dedicated Web Worker
 * using direct 16kHz mono PCM captured from the microphone (no flaky WebM decodeAudioData).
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
    return new Float32Array(rendered.getChannelData(0))
  } finally {
    await decodeCtx.close().catch(() => {})
  }
}

export async function transcribeAudioLocally(
  input: { pcm16k?: Float32Array | null; blob?: Blob | null },
  languageMode: string,
  onProgress?: (update: WhisperProgressUpdate) => void
): Promise<string> {
  onProgress?.({
    stage: 'transcribing',
    message: 'Preparing 16kHz audio for local Whisper AI...',
  })

  let audioFloat32: Float32Array
  if (input.pcm16k && input.pcm16k.length > 0) {
    audioFloat32 = new Float32Array(input.pcm16k)
  } else if (input.blob) {
    audioFloat32 = await decodeBlobTo16kMono(input.blob)
  } else {
    throw new Error('No microphone audio samples were captured')
  }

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
        const cleaned = (msg.text ?? '')
          .replace(/\[[^\]]*\]/g, '')
          .replace(/\((?:silence|music|noise|background noise|inaudible|blank audio)\)/gi, '')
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
