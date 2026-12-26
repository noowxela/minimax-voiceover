# Speakers and voices

The Speakers section defines the voices in the dialogue: name, MiniMax voice (grouped by Malay / English / Chinese, or a custom voice id), speed and emotion. Lines pick a speaker.

## Sub-features

- `speaker-add` adds a speaker.
- `speaker-rename` renames a speaker; line speaker selects show the new name.
- `speaker-voice` changes the voice, including `自定义 Custom voice ID…`.
- `speaker-speed` changes speed (0.5–2).
- `speaker-emotion` changes emotion.
- `speaker-remove` removes a speaker; disabled when only one remains.

## How to get to it (user POV)

- Scroll to `角色 Speakers`.

## Driving it with verify-web

Preconditions:

- The instance is healthy; fresh profile with 3 speakers.

- **Add.** Click `＋ 添加角色 Add speaker`. A 4th speaker row appears.
- **Rename.** Run `$V browser fill 'input[aria-label="speaker name"]' 'Ali'` (first speaker). Line speaker selects list `Ali`.
- **Remove.** Run `$V browser click 'button[aria-label="remove speaker"]'`. The row disappears; lines that used it fall back to another speaker.
- **Proof.** `$V browser aria` before and after, plus screenshots.

## Gotchas

- All speaker name inputs share the aria-label `speaker name`; the selector matches the first. Use `$V browser eval` with an index to target others.
- Removing a speaker that a line uses changes that line's voice.
