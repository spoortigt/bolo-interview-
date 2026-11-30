Bolo-Prep

A voice-first AI viva and interview coach for students who think in their mother tongue but freeze when explaining in English.

Answer the way you think (Hinglish, Kanglish, Tanglish or Indian English). Bolo-Prep checks your technical logic, then coaches you into clear, interview-ready English, out loud, until it sticks.

Built for the Scaler × Wispr Flow Hackathon.


## Key Features

- **Passwordless Email OTP Login**: Sign in via a 6-digit email OTP (with a built-in simulated inbox + 1-click autofill and Quick Demo Sign-In so no SMTP keys are required). Progress is scoped per email in `localStorage`.
- **Daily Fresh Domain Interview Sets (3, 5, or 10 Questions)**:
  - **Interview Prep**: 6 CS placement domains (**DSA**, **OS**, **DBMS**, **Computer Networks**, **OOP & Java/C++**, **System Design**) with **12 curated questions per domain (72 total)** and structured 4-point grading rubrics. Automatically generates a fresh daily set every calendar day (plus an on-demand **Fresh Set** button).
  - **My Viva Notes**: Upload a syllabus PDF, lab photo, or TXT file—or paste notes—and generate **3, 5, or 10** viva questions paired with rubric keywords via `parseMaterial`.
- **Built for Indian Accents & Code-Mixing**: Supports **Indian English**, **Hinglish**, **Kanglish**, and **Tanglish** (`"Sir, binary search alli array sorted irbeku"`). Grades technical semantic accuracy over pronunciation (accepting Indian phonetic variants like `isk-eduler → scheduler` and stripping vernacular glue words internally without penalty).
- **Works in Brave, Chrome, Edge & Firefox with ZERO API Keys**:
  - Built-in **Local Whisper AI** (`@huggingface/transformers` + `onnx-community/whisper-tiny` WebAssembly in a dedicated Web Worker) transcribes real microphone speech directly inside the browser—even in Brave where cloud SpeechRecognition is blocked.
  - Optional OpenAI integration (`OPENAI_API_KEY`) upgrades to live Whisper API, GPT-4o-mini rubric grading + daily question generation, and Neural TTS.
- **Hostel & Tab-Shift Safe Audio Pipeline**:
  - Singleton `AudioRecorderController` cleans up prior streams before starting a new capture to prevent concurrent glitches.
  - Web Audio **300Hz–3400Hz bandpass pre-filter** attenuates ceiling fan hum and canteen chatter (`audio/webm;codecs=opus`).
  - Inline **Web Worker (`setInterval`)** timer decoupled from `requestAnimationFrame` so switching tabs to peek at notes never freezes capture.
  - Discards accidental mic taps (< 1.5s) or silence cleanly unpenalized, and lets students play back their recorded voice.
- **Proper English Answer — Listen & Repeat Practice**: After analyzing any answer (even if spoken in Hinglish, Kanglish, or Tanglish), VivaVoice automatically speaks the complete, interview-ready **Proper English model answer** aloud with **Normal (`1.0×`)** and **Slow (`0.8×`)** playback plus an interactive **Repeat in English** mic that highlights matched English words and computes an English Practice Match % so students continuously improve their spoken English.
- **Tap-to-Fix Editable Transcript**: Underlines low-confidence words (`"Background noise detected. Tap any word to edit before scoring."`). Tapping any word opens an inline editor that recalculates rubric coverage and score immediately without re-recording.
- **Motivation & Persistence**: XP (`+10/point`, `+20/perfect`, `+25/completion`), 5 progression levels (`Beginner` → `Interview Ready`), daily streak counter, personal bests, and custom sets persisted in `localStorage`.

---

## Quick Start with Docker (One Command)

No `.env` file or secret keys are required:

```bash
docker compose up --build
```

Then open **http://localhost:3000** in your browser.

---

## Local Development

```bash
npm install
npm run dev
```

Open **http://localhost:3000**.

### Optional Environment Variables

Copy `.env.example` to `.env` only if you want to enable live OpenAI Whisper STT + GPT-4o-mini + Neural TTS:

```bash
cp .env.example .env
```

### Deploy to Cloudflare Workers (Optional)

```bash
npx wrangler login
NITRO_PRESET=cloudflare_module npm run build
npx wrangler deploy --config .output/server/wrangler.json
```

Store any optional OpenAI key securely as an encrypted Cloudflare Worker secret (never in git):

```bash
npx wrangler secret put OPENAI_API_KEY --name vivavoice
```

---

## Project Structure

- `src/lib/ai.functions.ts` — TanStack Start server functions (`getAiStatus`, `generateDailyQuestions`, `parseMaterial`, `transcribeAndScore`, `generateQuestionSpeech`)
- `src/lib/whisper.worker.ts` & `src/lib/localWhisper.ts` — Client-side WebAssembly Whisper STT worker for zero-key, Brave-compatible voice transcription
- `src/lib/audioRecorder.ts` — Singleton `AudioRecorderController` with 300–3400Hz Web Audio bandpass filter, `audio/webm;codecs=opus` capture, and Web Worker tab-shift safe timer
- `src/lib/evaluator.ts` — Indian English phonetic normalizer, Hinglish/Kanglish/Tanglish glue-word handler, filler/WPM calculator, and instant rubric scorer
- `src/lib/tts.ts` — Neural TTS playback with automatic Indian English (`en-IN`) Web Speech fallback
- `src/lib/storage.ts` — Per-email `localStorage` persistence for login, XP/levels, daily streaks, daily question caches, personal bests, and saved custom viva sets
- `src/data/curatedTopics.ts` — 72 curated Indian CS viva & campus placement questions across 6 domains
