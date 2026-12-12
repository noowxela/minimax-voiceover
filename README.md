# MY Voiceover · 马来西亚多语配音 (MVP)

Multi-speaker Malay / English / Mandarin voiceover tool on top of the **MiniMax Speech** API (international platform).
Vite + React + TypeScript, plus one Vercel serverless function (`/api/tts`) that proxies to MiniMax.

## Features
- Script editor: lines → speaker → MiniMax voice (grouped by Malay / English / Chinese). `language_boost` is set from the voice language.
- Models: `speech-2.8-turbo` (default), `speech-2.8-hd`. Per-speaker speed (0.5–2) and emotion.
- Per-line audio + combined full track (adjustable gap), in-browser preview, MP3 download.
- Cost *estimate* from character count (turbo $60/M, hd $100/M).
- **Mock mode** (no key needed): server returns a short generated MP3 tone, so the whole flow works offline.
- BYOK: paste your key in the UI (stored in localStorage, sent only to `/api/tts` as `x-minimax-key`), or set `MINIMAX_API_KEY` on the server.

## Run
```bash
npm install
npm run dev        # http://localhost:5173 — /api/tts is served by a small Vite middleware
npm run build      # typecheck + production build
```
Deploy: import the repo on Vercel (framework: Vite). Optionally set `MINIMAX_API_KEY` (and `MINIMAX_API_BASE`).
> If you set a server key on a public deployment, anyone can spend it. Prefer BYOK, or add auth/rate limits first.

## API used
`POST https://api.minimax.io/v1/t2a_v2`, `Authorization: Bearer <key>`, JSON body
`{ model, text, stream:false, output_format:"hex", language_boost, voice_setting:{voice_id,speed,vol,pitch,emotion?}, audio_setting:{sample_rate:32000,bitrate:128000,format:"mp3",channel:1} }`
→ `data.audio` is hex-encoded MP3; `base_resp.status_code` 0 = success. See https://platform.minimax.io/docs/api-reference/speech-t2a-http.
Voice IDs: https://platform.minimax.io/docs/faq/system-voice-id.

## Status
Verified: build, mock mode end to end in headless Chrome, proxy request/response handling against a local fake MiniMax server.
**Not verified against the real MiniMax API** (no key yet): auth, real voice IDs accepted for your account, emotion values, usage_characters counting for Chinese, byte-concatenated MP3 playback of real segments.
See TODO.md for next steps.
