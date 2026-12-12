# TODO

## Next (priority order)
1. **AI video generation with MiniMax H3** — generate a talking-scene / product clip from a prompt or image; pair with the dialogue audio (per-line scene prompts, 768P ~ $0.08/s, H3-Lite from ~$0.025/s — verify on the official pricing page before building).
2. **Video upload + merge audio** — upload the user's short video, mux the generated track over it (ffmpeg.wasm in browser, or a server job), trim/loop to match length, export MP4.
3. **Accounts** — Firebase Auth (Google / email) so scripts and speaker presets persist across devices.
4. **Billing / credits** — Stripe or a Malaysian gateway (e.g. Billplz / FPX); prepaid credits mapped to character usage with margin over MiniMax cost. Rate-limit the server key before exposing publicly.

## Other ideas
- Project history: save scripts + generated audio (Firebase Storage / Firestore).
- Script import: paste `Name: line` text or upload .srt/.txt and auto-create speakers.
- Subtitles export (.srt) — MiniMax supports `subtitle_enable` (sentence/word timestamps).
- Voice cloning / custom voice IDs management UI (Get Voice API: `POST /v1/get_voice`), voice preview samples.
- Pronunciation dictionary editor for Malaysian brand names, `pronunciation_dict.tone`.
- Manglish / code-switching helper: auto-split mixed BM/EN/中文 lines into per-language segments with the right `language_boost`.
- Templates for SME use cases: cafe promo, pasar malam stall, real-estate listing, CNY / Raya / Deepavali greetings, TikTok/Reels hooks.
- Streaming TTS for long scripts (>3,000 chars) and background music mixing / ducking.
- Real cost tracking from `usage_characters` (verify how CJK characters are counted).
- Usage analytics, error toasts, mobile polish, PWA.
