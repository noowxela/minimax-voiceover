# Edit the script

The Script section holds the dialogue lines. Each line has a speaker, text, move up/down and delete buttons; `＋ 添加台词 Add line` appends a line. The script is saved in this browser.

## Sub-features

- `script-add` adds a line.
- `script-edit` changes a line's text and character count.
- `script-speaker` assigns a speaker to a line.
- `script-move` reorders lines.
- `script-delete` deletes a line.
- `script-persist` keeps the script after reload.

## How to get to it (user POV)

- Scroll to `脚本 Script`.

## Driving it with verify-web

Preconditions:

- The instance is healthy; fresh profile with 3 lines.

- **Add.** Run `$V browser click` on `＋ 添加台词 Add line` (locate with `$V browser aria`). A 4th textarea appears.
- **Edit.** Focus the new textarea and type. Its character count updates and the cost estimate changes.
- **Move.** Run `$V browser click 'button[aria-label="move up"]'` on line 2. Lines swap.
- **Delete.** Run `$V browser click 'button[aria-label="delete line"]'` on a line. It disappears.
- **Persist.** Reload (`$V browser eval "location.reload()"`), wait, `$V browser aria`. The edited lines are still there.
- **Proof.** Screenshot before and after each mutation.

## Gotchas

- The first line's `move up` and the last line's `move down` are disabled.
- Textareas need real typing for React state; `browser fill` inserts text and fires `input`, which works for textareas.
- Generated audio for an edited line becomes stale; regenerate before judging the full track.
