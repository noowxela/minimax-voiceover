# Settings and API proxy

Settings choose the model (`speech-2.8-turbo` or `speech-2.8-hd`), turn mock mode on or off, and accept a BYOK MiniMax key stored only in this browser. The bottom bar shows a cost estimate. `/api/tts` proxies to MiniMax, or returns a tone in mock mode.

## Sub-features

- `settings-model` switches model and updates the price per million characters.
- `settings-mock` toggles mock mode; with mock off and no key, generation is disabled or fails with a clear error.
- `settings-key` accepts a key (BYOK) and can show/hide it.
- `settings-cost` shows the estimated cost from character count.
- `api-get` `GET /api/tts` reports whether the server has a key.
- `api-mock` `POST /api/tts` with `mock:true` returns base64 MP3 with `mock:true`.
- `api-nokey` `POST /api/tts` with `mock:false` and no key returns 401 with an explanatory error.

## How to get to it (user POV)

- `设置 Settings` at the top of the page.
- The API is called by the page; it can also be called directly.

## Driving it with verify-web

Preconditions:

- The instance is healthy; `GET /api/tts` returns `serverKey:false`.

- **API mock.** Run `$V http POST /api/tts '{"mock":true,"text":"hello","voiceId":"English_magnetic_voiced_man","model":"speech-2.8-turbo"}'`. `HTTP 200`, body has `"mock":true` and base64 audio.
- **API no key.** Run `$V http POST /api/tts '{"mock":false,"text":"hello","voiceId":"English_magnetic_voiced_man","model":"speech-2.8-turbo"}'`. `HTTP 401` with "No MiniMax API key…".
- **Model.** Click `speech-2.8-hd`; the estimate uses $100/M.
- **Mock off.** Uncheck mock mode with no key; `生成全部 Generate all` is disabled.

## Gotchas

- `vite preview` does not serve `/api/tts`; use this skill's dev-server launch.
- Never enter a real key during verification.
- `http POST` sends JSON; keep the body quoted as one argument.
