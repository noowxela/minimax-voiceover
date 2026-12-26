# MY Voiceover verification map

This directory is the maintained source for verifying the user-facing behaviour of MY Voiceover. Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch an isolated instance with `.cursor/skills/verify-minimax-voiceover/scripts/verify-web.cjs launch` (Vite dev server with the `/api/tts` middleware, default port 4613).
- Run `verify-web.cjs doctor` and require `"ok": true`; `verify-web.cjs http GET /api/tts` returns `{"serverKey":false}`.
- Fresh browser profile: the default script has 3 speakers (Aisyah, Daniel, 小美) and 3 lines (Malay, English, Mandarin), mock mode on.
- Never drive an instance that this verification run did not start.

## Driving conventions

- Start every recipe with `$V browser goto /` unless its preconditions say otherwise.
- Prefer aria-labels, placeholders and the handles listed in each file.
- `V` means `.cursor/skills/verify-minimax-voiceover/scripts/verify-web.cjs`.
- Script, speakers and mock setting persist in `localStorage`; a fresh Chrome profile (new launch) resets them.
- Do not remove proof artifacts during cleanup.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes a screenshot with the "MY Voiceover" heading or the relevant section visible, plus visible text.
- Audio proof includes `<audio>` durations read with `browser eval`.
- Record the feature ID and entry point used with every artifact.
- Report an unreachable path with the attempted command and the unmet precondition. Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behaviour. It then uses exactly four H2 sections in this order: `Sub-features`, `How to get to it (user POV)`, `Driving it with verify-web`, `Gotchas`.

## Features

- [Generate voiceover (mock mode)](./generate-voiceover.md) covers generating one line, generating all lines, the full track, and the MP3 download.
- [Edit the script](./script-editing.md) covers adding, editing, reordering and deleting lines, and assigning a speaker to a line.
- [Speakers and voices](./speakers.md) covers adding and removing speakers, choosing a voice, speed and emotion.
- [Settings and API proxy](./settings-and-api.md) covers model choice, mock mode, the BYOK key field, the cost estimate, and `/api/tts` responses.
