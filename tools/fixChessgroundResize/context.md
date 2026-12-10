# FixChessgroundResize Tool

## Purpose

Detects and reports chessboard resize events when the board size or position changes. Lichess's Chessground may not always report resize events properly; this tool monitors the board element directly via ResizeObserver and MutationObserver.

## How It Works

### Monitoring Setup

1. **ResizeObserver**: Observes the `.main-board cg-board` element for width/height changes
2. **MutationObserver**: Observes the board and all its ancestors for `style` and `class` attribute changes
3. **Identity observer**: Watches the `childList` of every ancestor; a childList change above the board
   re-checks the anchor, and the monitors are rebuilt when the monitored board got detached or moved
4. **Screen listener**: `resize` on the window re-checks the box, since a viewport change moves the
   board without writing any attribute on the chain

### Event Detection

When size or position changes are detected:
- Triggers a `resize` event on `.main-board cg-container` a previous value existed, indicating an actual change

A position event only pays a geometry read when the write could have moved the board: `class` counts, a
`style` write counts when it names a layout property (hyphenated longhands such as `margin-left` included),
and a `style` taken away always counts.

### Periodic Check

A 500ms interval runs while the page is still loading and while no board is monitored: the board can
be built after the page is ready, or the board area can be torn down and rebuilt with no observers left
to notice it. The interval stops as soon as a board is monitored; from then on the identity observer
carries the re-anchoring.

## Dependencies

None explicitly listed. Depends on `lt.debounce`, `lt.$`, `lt.global.window`.

## Preferences

- `fixChessgroundResize` — single type (false/true), default true, advanced/hidden

## Key Methods

- `monitorElement(element, callback, identity)` — sets up the observers and the screen listener for an element and its ancestors
- `fireResizeDirect(ev)` — detects changes and triggers resize event
- `fireResize()` — debounced version of fireResizeDirect
- `checkBoardPosition()` — periodic check to re-establish monitoring

## Event Triggered

- `resize` event on `.main-board cg-container` DOM element
