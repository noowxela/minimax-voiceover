# Generate voiceover (mock mode)

The user generates audio for one script line or for all lines, plays each line, and gets a combined full track with adjustable gaps that can be downloaded as MP3. In mock mode the audio is a sample tone marked `mock`.

## Sub-features

- `gen-line` generates one line with `生成此句 Generate`; the button becomes `重新生成 Regenerate` and an audio player with a `mock` badge appears.
- `gen-all` generates every non-empty line with `生成全部 Generate all (n/m)`; the counter reaches m/m.
- `gen-full-track` shows `完整音轨 Full track` with a player, size in KB and `⬇ 下载 MP3 Download`.
- `gen-download` downloads `voiceover.mp3`.
- `gen-stale` marks a line's audio stale after its text or voice changes.

## How to get to it (user POV)

- Open the app; the default script is ready.
- Press `生成此句 Generate` under a line, or `生成全部 Generate all` in the bottom bar.

## Driving it with verify-web

Preconditions:

- The instance is healthy, `GET /api/tts` returns `serverKey:false`, mock mode is on.

- **Before.** Run `$V browser goto /` and `$V browser screenshot generate-01-before`. Generate all reads `(0/3)`.
- **Generate all.** Run `$V browser click 'button.primary'`, wait about 6 s. The button reads `生成全部 Generate all (3/3)`; each line shows an audio player and a `mock` badge; `完整音轨 Full track mock` appears with `voiceover.mp3` download and a KB size. Run `$V browser screenshot generate-02-after`.
- **Audio side effect.** Run `$V browser eval "[...document.querySelectorAll('audio')].map(a=>({dur:a.duration}))"`. Four players (3 lines + full track) have finite durations; the full track is roughly the sum of the lines plus 2 × gap (default 400 ms).
- **Download.** Run `$V browser click 'a[download="voiceover.mp3"]'` then `$V browser downloads`. `voiceover.mp3` is listed with a non-zero size.
- **One line.** Reload, then click the first `生成此句 Generate` (find it with `$V browser aria`). Only that line gets a player.

## Gotchas

- Generation is sequential; wait for `(3/3)` instead of a fixed short sleep.
- Mock audio duration grows with text length, so durations differ per line.
- Headless Chrome is muted (`--mute-audio`); playback is proved by durations and controls, not sound.
- Real MiniMax output is not covered by mock mode.
