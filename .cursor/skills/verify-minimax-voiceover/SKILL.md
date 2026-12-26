---
name: verify-minimax-voiceover
description: Launch MY Voiceover (noowxela/minimax-voiceover, Vite + React + /api/tts proxy to MiniMax Speech) on an isolated port and drive it like a user in headless Chrome to prove a change works. Use after editing src/, api/ or vite.config.ts, before claiming a voiceover change is done, or when asked to verify script editing, speakers, mock generation, the full track or the API proxy.
---

# Verify minimax-voiceover

MY Voiceover is a single-page Vite + React + TypeScript tool: Settings (model, mock mode, BYOK key), Speakers, Script lines, and a sticky footer with cost estimate, gap and `生成全部 Generate all`. `/api/tts` is a Vercel function (`api/tts.ts`); locally it is served by the Vite dev middleware in `vite.config.ts`. **`vite preview` does not serve `/api/tts`**, so verification runs the dev server.

**Mock mode** (on by default) makes the server return a generated MP3 tone, so the whole flow works without a MiniMax key. Verification uses mock mode as the stand-in for the real MiniMax API. The launch clears `MINIMAX_API_KEY` in the server environment so a non-mock request cannot spend a real key.

All commands run from the repo root. The driver is `.cursor/skills/verify-minimax-voiceover/scripts/verify-web.cjs` (Node 22+, only the repo's own `npm ci`; browser commands need Chrome, override with `CHROME=/path/to/chrome`). Run it with no arguments to list commands. Settings are in `verify.config.json` next to `SKILL.md`.

```bash
V=.cursor/skills/verify-minimax-voiceover/scripts/verify-web.cjs
```

Read `features/README.md` first, then the feature file for the behaviour you are proving.

## Launch

```bash
$V launch --port 4613 --evidence /tmp/verify-minimax-voiceover-evidence
```

- Runs `npm run build` first (typecheck + build, so a type error fails launch), then starts `vite` dev server on `127.0.0.1:<port>` detached with `MINIMAX_API_KEY` emptied. Ready means `GET /` returns 200. Also check the API: `$V http GET /api/tts` returns `{"serverKey":false}`.
- Options: `--port` (default 4613), `--evidence` (default `/tmp/verify-minimax-voiceover-evidence`), `--no-build`.
- State goes to `${VERIFY_STATE:-/tmp/verify-minimax-voiceover-state.json}`. For a parallel run give each run its own `VERIFY_STATE`, port and evidence dir.
- `launch` refuses a port that already answers HTTP and a second launch while the state file's instance is alive.
- The dev server serves source directly, so edits show up after a reload; relaunch only if the server died.

## Doctor

```bash
$V doctor
$V http GET /api/tts
```

Read-only. Prints JSON, exits non-zero when the instance is not worth driving: server pid alive, `GET /` is 200, the port is owned by our server (`ss`), HEAD at launch vs now. Then confirm `GET /api/tts` answers `{"serverKey":false}`; `serverKey:true` means a real key is loaded and non-mock calls could spend it.

## Drive

```bash
$V browser goto /                                  # waits for h1
$V browser click 'button.primary'                  # 生成全部 Generate all
$V browser fill 'textarea >> nth' ...              # see line handles below
$V browser fill 'input[aria-label="speaker name"]' 'Ali'
$V browser text [SELECTOR]
$V browser aria [SELECTOR]
$V browser eval "[...document.querySelectorAll('audio')].map(a=>a.duration)"
$V browser screenshot NAME                         # -> <evidence>/NAME.png
$V browser downloads                               # files the page downloaded (<run dir>/downloads)
$V browser console
$V http POST /api/tts '{"mock":true,"text":"hi","voiceId":"English_magnetic_voiced_man","model":"speech-2.8-turbo"}'
```

Stable handles: mock checkbox is the only `input[type=checkbox]` (label "演示模式 Mock mode …"); key field `input[placeholder^="sk-"]`; speaker names `input[aria-label="speaker name"]`; remove speaker `button[aria-label="remove speaker"]`; line text `textarea[placeholder="输入台词 Type the line…"]` (one per line, in order); per-line generate button text `生成此句 Generate` / `重新生成 Regenerate`; move/delete `button[aria-label="move up"|"move down"|"delete line"]`; `＋ 添加台词 Add line`; `＋ 添加角色 Add speaker`; generate all `button.primary`; full track block `.combined` with `audio` and `a[download="voiceover.mp3"]`; mock badges `.pill` reading `mock`.

To fill line *n* (0-based), use `$V browser eval` to confirm order, then a selector `.line:nth-of-type(n+1) textarea` if present, or focus via `$V browser eval "document.querySelectorAll('textarea')[n].focus()"` followed by typing; simplest is to check the DOM with `$V browser aria` first.

## Evidence

```bash
$V evidence generate-all-after.txt "$($V browser text)"
```

- Evidence goes to the `--evidence` directory (default `/tmp/verify-minimax-voiceover-evidence`), outside the run dir, so cleanup keeps it. `cleanup` copies recorded console errors there as `console-errors.jsonl`.
- Proof standard: click the real buttons, capture before + after screenshots and visible text, and confirm the side effect: each generated line gets an `<audio>` with a finite duration and a `mock` badge, and the full track duration is about the sum of the line durations plus gaps.
- **Stand-in:** mock audio is a tone, not speech. It proves the request → audio → playback → combine → download path, not voice quality, real voice ids, auth or billing. Real MiniMax calls stay unverified until run with a key; say so when reporting. Never paste a real key into the UI during verification.

## Cleanup

```bash
$V cleanup
```

Stops only the Chrome and dev-server processes recorded by this run's `launch` (plus children), deletes the run dir under `/tmp` (including downloads), removes the state file, and reports leftovers. It never deletes the evidence directory and lists what remains. Never kill processes by name.

## Helpers

- `.cursor/skills/verify-minimax-voiceover/scripts/verify-web.cjs` — executable Node script, the only helper. Commands: `launch`, `doctor`, `browser <goto|eval|click|click-at|fill|select|press|text|aria|screenshot|upload|downloads|console|viewport>`, `http`, `evidence`, `cleanup`, `status`.
- `.cursor/skills/verify-minimax-voiceover/verify.config.json` — port, build, dev-server command, ready selector, emptied `MINIMAX_API_KEY`.
