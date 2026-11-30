/// <reference lib="webworker" />
import { env, pipeline } from '@huggingface/transformers'

env.allowLocalModels = false
env.useBrowserCache = true

type TranscriberFn = (
  audio: Float32Array,
  options?: Record<string, unknown>
) => Promise<{ text?: string } | Array<{ text?: string }>>

let transcriberPromise: Promise<TranscriberFn> | null = null

async function getTranscriber(
  onProgress: (info: { status?: string; progress?: number; file?: string }) => void
): Promise<TranscriberFn> {
  if (!transcriberPromise) {
    transcriberPromise = (async () => {
      try {
        const pipe = await pipeline(
          'automatic-speech-recognition',
          'onnx-community/whisper-tiny',
          {
            dtype: {
              encoder_model: 'fp32',
              decoder_model_merged: 'q4',
            },
            device: 'wasm',
            progress_callback: (data: {
              status?: string
              progress?: number
              file?: string
            }) => {
              onProgress(data)
            },
          }
        )
        return pipe as unknown as TranscriberFn
      } catch {
        // Fallback to Xenova/whisper-tiny if onnx-community variant fails
        const pipe = await pipeline(
          'automatic-speech-recognition',
          'Xenova/whisper-tiny',
          {
            device: 'wasm',
            progress_callback: (data: {
              status?: string
              progress?: number
              file?: string
            }) => {
              onProgress(data)
            },
          }
        )
        return pipe as unknown as TranscriberFn
      }
    })()
  }

  try {
    return await transcriberPromise
  } catch (err) {
    transcriberPromise = null
    throw err
  }
}

self.onmessage = async (event: MessageEvent) => {
  const msg = event.data as
    | { type: 'preload' }
    | {
        type: 'transcribe'
        id: number
        audio: Float32Array
        languageMode?: string
      }

  if (msg.type === 'preload') {
    try {
      await getTranscriber((info) => {
        self.postMessage({ type: 'progress', ...info })
      })
      self.postMessage({ type: 'ready' })
    } catch (err) {
      self.postMessage({
        type: 'preload-error',
        error: err instanceof Error ? err.message : 'Failed to load Whisper model',
      })
    }
    return
  }

  if (msg.type === 'transcribe') {
    try {
      const transcriber = await getTranscriber((info) => {
        self.postMessage({ type: 'progress', id: msg.id, ...info })
      })

      self.postMessage({
        type: 'status',
        id: msg.id,
        message: 'Transcribing your recorded voice...',
      })

      const output = await transcriber(msg.audio, {
        task: 'transcribe',
        language: 'english',
        chunk_length_s: 30,
        stride_length_s: 5,
        return_timestamps: false,
      })

      const text = Array.isArray(output)
        ? output.map((o) => o.text ?? '').join(' ').trim()
        : (output?.text ?? '').trim()

      self.postMessage({
        type: 'result',
        id: msg.id,
        text,
      })
    } catch (err) {
      self.postMessage({
        type: 'error',
        id: msg.id,
        error:
          err instanceof Error
            ? err.message
            : 'Local Whisper transcription failed',
      })
    }
  }
}
