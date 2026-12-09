# CtrlArrowsRandomVariation Tool

## Purpose

Maps keyboard shortcuts: Ctrl+RightArrow plays random variation from current node's children, Ctrl+LeftArrow backtracks to previous position (if one was recorded via random variation).

## How It Works

### Random Variation Forward

Ctrl+RightArrow → `playRandomVariation()`:
- Gets random child via `lt.getRandomVariation(node)`
- Records current path/position in prevPositions array
- User jumps to child's path or (path + child.id)
- Triggers analysisRedraw()

### Backtrack

Ctrl+LeftArrow → `backOneMove()`:
- If the last record's path equals the current path without its last move, pops that record and
  jumps to it with `analysis.userJumpIfCan`
- Otherwise, if the node at that parent path holds the recorded position (the position reached
  again through a transposition), pops the record and jumps to the recorded path
- Otherwise clears prevPositions and jumps to the parent path with `analysis.userJumpIfCan`

## Dependencies

- RandomVariation (for lt.getRandomVariation function)
- EmitChapterChange (for the `lichessTools.chapterChange` event that clears prevPositions)

## Preferences

- `ctrlArrows` — single type (false/true), default true, advanced/true, category: analysis

## Key Methods

- `playRandomVariation()` → plays random variation from node children
- `backOneMove()` → backtracks to previous recorded position or general previous path
- `async start()` → unbinds existing ctrl+right/left handlers, binds new ones if enabled
- `clearPrevPositions()` clears the prevPositions record; `start()` calls it and (when the
  preference is on) subscribes it to the `lichessTools.chapterChange` event, so records from
  a previous chapter or page re-entry never steer a later Ctrl+left
