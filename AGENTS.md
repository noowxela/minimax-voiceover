# minimax-voiceover agent notes

Vite + React + TypeScript voiceover tool with one Vercel function, `api/tts.ts`, that proxies MiniMax Speech. `npm run dev` serves `/api/tts` through a Vite middleware; `vite preview` does not. Mock mode returns a generated tone and needs no key.

Never commit, print or paste a MiniMax API key. Keys live in `.env.local`, Vercel env vars, or the browser BYOK field.

Before claiming a change is done, prove it with `.cursor/skills/verify-minimax-voiceover/SKILL.md` (dev server on port 4613, mock mode, evidence in `/tmp/verify-minimax-voiceover-evidence/`, cleanup). Mock mode does not prove real MiniMax behaviour; say so when reporting.

| Rule | Enforced by |
| --- | --- |
| Never commit `.env*` (except `.env.example`) or API keys / tokens | `npm run check:repo` (`scripts/check-repo.mjs`), run in CI |
| Types check and the production build succeeds | `npm run build` (`tsc --noEmit && vite build`), run in CI |
| The API key is never logged or echoed in responses | `api/tts.ts` comment and code review (not machine-checked) |
| Do not turn off mock mode or set a server key on a public deployment without auth or rate limits | README warning (judgment call) |
