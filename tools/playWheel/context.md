# Play Wheel Tool

## Purpose

Allows scrolling through moves during a live game using the mouse wheel. Scrolling up jumps to the next move, scrolling down jumps to the previous move. Works on round (rated games) and puzzle pages.

## Preference

- **name**: `playWheel`
- **category**: `play`
- **type**: `single` (boolean toggle)
- **possibleValues**: `[false, true]`
- **defaultValue**: false
- **advanced**: true

## Behavior

When enabled on a round, puzzle, storm or racer page (`main.round`, `main.puzzle`,
`main > div.storm`, `main > div.racer`):
1. Wraps `Element.prototype.releasePointerCapture` with a pass-through that ignores calls
   carrying no pointer id and otherwise forwards to the native method it replaced. The
   wrapper does not prevent pointer capture: `Element.prototype.setPointerCapture` is
   untouched, so a chessground board still installs whatever capture it wants. Other tools
   call the setter directly (dialog resizing, mobile scrubbing) and the wrapper through
   `releasePointerCapture` (dialog resizing, mobile scrubbing, chess pursuit)
2. Adds a `wheel` event listener on `<body>` with `{ passive: false }`

The `wheel` handler:
- Only triggers when body is `.playing` and the target is a chessground board (`cg-board`) or closest to one
- Accumulates `deltaY` (scaled by deltaMode: 40 for lines, 1 for pixels) into `scrollTotal`
- When `|scrollTotal| >= 20`, triggers the jump-next/jump-prev button on `.round__app .buttons`:
  - Scroll up (`deltaY > 0`) → jump next move (icon `lt.icon.JumpNext`)
  - Scroll down (`deltaY < 0`) → jump prev move (icon `lt.icon.JumpPrev`)
- Resets `scrollTotal` to 0 after triggering
- `start()` zeroes `scrollTotal` as well, so a partial accumulation never crosses a page or a game
- Prevents the original wheel event (`ev.preventDefault()`)

`start()` tears the previous entry down before it looks at the page: it removes the wheel
listener and puts the captured native `releasePointerCapture` back whenever it has a
capture saved, then returns on a non-round page. Turning the preference off or leaving a
round page therefore leaves nothing installed, and each install captures the native fresh,
so the wrapper never stacks.

## Effect

Mouse wheel scrolling on the chessboard during a game automatically advances/reverses through moves.