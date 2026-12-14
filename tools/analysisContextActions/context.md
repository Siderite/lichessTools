# Analysis Context Actions Tool — Context

## Overview

The **AnalysisContextActionsTool** adds extra options to the analysis/study tree view (move list) context menu. These additional menu items provide various utilities for working with PGN branches, evaluations, transpositions, and variation ordering.

## Dependencies

- `EmitRedraw` — needed for redraw events
- `CustomEngineLevel` — required for evaluation features (custom engine depth must be set)
- `ExportPGN` — used to export/copy branch as PGN
- `DetectThirdParties` — dependency
- `Dialog` — used for position info dialog display
- `Stockfish` — local engine wrapper (`lt.stockfish`) used by the engine rows of the position info dialog
- `ChessOps` — chessops module (`LiChessTools.chessopsModule`), used for SAN conversion, mobility and metric inputs

## Preferences

### Primary Preference
- **name**: `analysisContextActions`
- **category**: `analysis`
- **type**: `multiple` (checkboxes)
- **possibleValues**: `[copyPgn, moveEval, lineEval, showTranspos, removeSuperfluous, showOnEmpty, reorderVariations, positionInfo]`
- **defaultValue**: `copyPgn,moveEval,removeSuperfluous,showOnEmpty,reorderVariations`

### Secondary Preference (Advanced)
- **name**: `analysisContextActionsCoverage`
- **category**: `analysis`
- **type**: `single` (radio)
- **possibleValues**: `[0, 1, 2, 3, 4, 5]`
- **defaultValue**: `0` (disabled)
- **advanced**: `true`

### Tertiary Preference (Advanced)
- **name**: `analysisContextActionsEngineDepth`
- **category**: `analysis`
- **type**: `number`
- **defaultValue**: `12`
- **advanced**: `true`
- Search depth used by the engine rows of the Position Info dialog; `0` disables every engine row (page cloud eval / Explorer fallbacks still shown where available).

## Menu Items Added

- Every item is written by one `menuRow` builder in `analysisContextMenu`: a spec carries the `data-role`
  (the id handlers read back from the DOM), the gate (the preference plus any study/ceval condition), the
  `lt.icon` value, the label/title intl keys and the click handler. An item whose gate is false is not
  added, and an item already in the menu is not added twice. The duplicate test reads
  `menu.has('a[data-role="..."]').length`, because cashman's `.has()` returns the matching items and
  a cash object is always truthy - a bare truthiness test would skip every item.

### Copy Branch as PGN (`copyPgn`)
- Adds a menu item "Copy branch as PGN" to the analysis context menu.
- When clicked, exports the current branch path as PGN and copies it to clipboard via `lt.exportPgn`.
- When the computer evaluations are hidden (`analysis.showEvaluation()` returns false), the copy
  passes `noComp: true`, so computer lines and `[%eval ...]` tokens are left out.
- **Modifier keys alter behavior** (Shift/Ctrl/Alt-click):
  - **Shift**: copy from position (FEN only) — suffix `_f`
  - **Ctrl**: separate lines — suffix `_s`
  - **Alt**: copy to current position — suffix `_t`
  - Combinations: `fs`, `ft`, `st`, `fst`
- The menu item text dynamically changes based on modifier keys held during context menu invocation (via `keydown keyup` listener on body).

### Engine Evaluation for Last Moves (`moveEval`)
- Adds a menu item "Evaluate terminating moves" to the analysis context menu.
- **Only available in writable studies** and when cloud eval is allowed.
- Requires custom engine depth to be set; otherwise shows an announcement warning.
- When clicked, starts batch evaluation of all branch terminating (last) moves:
  - Uses local custom engine analysis via `analysis.ceval`.
  - Traverses the tree to find un-evaluated nodes at branch ends.
  - For each node, asserts path set, user jumps to it, redraws board.
  - When engine reaches sufficient depth (≥ customEngineDepth), adds an evaluation comment to the node: `"eval: +X.X"` or `"eval: #N"` for mate.
  - Decimal count based on `cevalDecimals` preference (2 or 1).
  - Shows progress status in a liveStatus div: "Evaluation commenting started: X/Y".
- Can be toggled off by clicking the same menu item again.

### Engine Evaluation for Previous Moves (`lineEval`)
- Adds a menu item "Evaluate previous moves" to the analysis context menu.
- **Only available when cloud eval is allowed** (not restricted to writable studies).
- Requires custom engine depth; otherwise shows warning announcement.
- When clicked, starts batch evaluation of all previous moves along a selected path:
  - The path is taken from `analysis.contextMenuPath` at invocation time.
  - Traverses the tree to find un-evaluated nodes along that path.
  - Same evaluation comment mechanism as moveEval (adds `"eval:"` text).
- Can be toggled off by clicking again.

### Shared evaluation state (both modes)

- One setter carries the pair: `setEvaluation(mode, value, path)` with `mode` = `line` or `terminations`;
  `setTerminationsEvaluation` and `setLineEvaluation` stay as one-line wrappers because the menu handlers
  and `doEvaluation` call them by name.
- Only one mode runs at a time: starting one stops the other (cloud eval is switched off first, then the
  other mode is stopped and the call returns). `stopEvaluations()` stops both and is what the handlers and
  `doEvaluation` call when a run has to end.
- While a run is active, both modes put `lichessTools-evaluationStarted` on `body`; `tool.css` keys on it
  (it marks the two evaluation menu items with an `X` icon, shows the liveStatus div and adds the training
  margin). The class is removed on stop.
- Stopping a run also resets `evaluatedNodesTotal`, empties the `lichessTools-liveStatus label` text and
  clears `_analysedNode`.
- `hasCustomEngineDepth()` guards both menu entries: it returns true when `customEngineLevel` is set, and
  otherwise announces `setCustomEngineDepth` and returns false.
- `doEvaluation` re-jumps the node it is analysing, and a partial evaluate/stop/restart can leave Lichess
  ceval idle on the previous node; the tool therefore pushes `analysis.node.autoDeeper` up to
  `customEngineLevel` and asks `ceval.goDeeper()` (or `isDeeper(true)`) so the run resumes on its own
  instead of waiting for the user to press `+`. This mirrors the `goDeeper` fallback in
  `CustomEngineLevelTool` - the mirror was not re-verified against that tool.

### Highlight All Transpositions (`showTranspos`)
- Adds a menu item "Highlight all transpositions" to the analysis context menu.
- When clicked, traverses the tree and identifies all positions that appear multiple times (transpositions).
- If `transpositionBehavior.excludeSameLine` is enabled, filters out transpositions within the same line (one came before the other in path order).
- Adds class `lichessTools-transpositionAll` to each transposition node's move list element.
- Clicking again toggles off the highlighting (removes the class).

### Remove Superfluous Entries (`removeSuperfluous`)
- Toggles the context menu class `lichessTools-removeSuperfluous`.
- When enabled: removes bubble speech icon glyphs and glyph-icon items from the context menu.
- If `copyPgn` is also enabled, additionally removes clipboard icon copy PGN item (to avoid redundancy).

### Show Context Menu When No Moves (`showOnEmpty`)
- Hack to show the context menu even when a node has no available moves.
- Adds class `lichessTools-showOnEmpty` to `div.tview2`.
- Sets attribute `p="*"` on `div.tview2` (Lichess checks this against empty, so adding something prevents it from being considered empty).
- Wraps `analysis.jump` function: if path is `"*"`, returns false (prevents the hack from actually jumping anywhere).
- When disabled: removes class and attribute.

### Reorder Variations (`reorderVariations`)
- Adds "Bump up" and "Bump down" menu items when right-clicking on a variation node in a study.
- **Only available in studies** (and writable studies for bumpUp).
- When there are multiple children (>1) at the parent node:
  - **Bump up**: promotes the selected variation to higher position in the child order. Promotes from index to index-1, then cascades down to all preceding indices. Also handles forceVariation flags (unsets on bumped path, sets on forceVariation paths).
  - **Bump down**: promotes a subsequent variation (index+1) upward, pushing the current one down. Promotes from index-2 through index and index+1.
- Both operations restore the original analysis path after completion via `analysis.userJump`.

### Position Info (`positionInfo`)
- Adds a menu item "Position info" to the analysis context menu.
- **Cheat-risk rows are hidden in a live game / when mainline analysis is off** — the flag is
  `hidePositionMetrics = lt.isGamePlaying() || $.cached('body').is('.playing') || gameOngoing ||`
  `(showMainlineAnalysis === false && !analysis?.cevalEnabled())`
  with `showMainlineAnalysis = analysis?.settings?.showMainlineAnalysis` and
  `gameOngoing = analysis.data.game` exists, `id != 'synthetic'` and `status.id <= 20` (the Lichess "still running" status range).
  `lt.isGamePlaying()` is the repo helper (`analysis.ongoing || analysis.study?.practice`) — it is what fires on the analysis board of an ongoing game,
  where the Lichess body does **not** carry `.playing`; the `body.playing` and `status.id` tests are belt-and-braces for game pages and for imported games.
  While hidden (`allowPositionMetrics = false`), the dialog keeps only the tree stats (Ply, Moves so far, Following main/total/branches, Coverage), the Opening and the Game phase rows;
  from Legal moves onwards (tension, pawn structure, Euwe-Kramer, weak squares, coordination, K-MAPS, sharpness, position difficulty, brilliancy, interestingness) no row and no spinner placeholder
  is created, the Stockfish search is skipped (`engineOn = engineDepth > 0 && allowPositionMetrics`) and no metric runs — async values go through `setRowLazy(pair, ()=> …)`.
- When clicked, shows a `Dialog` (class `lichessTools-positionInfo`, header = move number + SAN + glyphs, or `positionInfoText` for the root) with one row per metric; rows are rendered as explicit `(label, value)` DOM pairs inside `div.dialog-content` (`<div><span>label</span><span>value</span></div>`).
- The rows come from one table that is walked once: each entry is `{ key, gate, value }` or `{ key, gate, load }` (plus an optional `css` class for the value cell, used by the pawn-structure row that `tool.css` sizes). `gate` false means no row and no placeholder is created; `value` rows are written straight away and `load` rows get the spinner placeholder that `setRowLazy` fills when the promise resolves. Adding a metric means adding one entry.
- Every metric is wrapped in its own `try/catch` (`lt.global.console.warn` on failure); a row whose value is unavailable (null/undefined/empty/NaN) is skipped, never printed as `undefined`.
- `dialog.showModal()` is called before the first potentially slow `await`; slow rows get a spinner placeholder (`lt.spinnerHtml`) that is filled in place as each result arrives (`fillRow` empties the value span, or removes the row when the value turned out unavailable).
- **Tree stats group** (values identical to the previous `positionInfoOutputText` template):
  - **Ply** (`positionInfoPly`): half-move number of the node.
  - **Moves so far** (`positionInfoMovesSoFar`): `path.length/2`.
  - **Following main moves** / **Following total moves** / **Following branches**: recursive child counts.
  - **Coverage** (`positionInfoCoverage`): only when `positionInfoCoverageDepth` > 0 and inside a study with Explorer enabled; shown as `73%` via `computeTreeCoverage` (study chapter coverage of the Explorer move set — it is 0 when the chapter does not follow the Explorer lines).
  - **Opening** (`positionInfoOpening`): the opening name of the node — `node.opening?.name` of the selected node, otherwise the nearest ancestor along `analysis.tree.getNodeList(path)` that has one (the `'*'` start-position sentinel is ignored). Rendered as a `target=_blank` link (`/opening/<name>` href taken from the Explorer title anchor `section.explorer-box div.data div.title a`, the same idiom `tools/showOpening` uses) only when the name comes from the node itself and the page actually carries that opening link; otherwise plain text.
- **Position basics group** (synchronous, cheap):
  - **Game phase** (`positionInfoGamePhase` → `positionInfoPhaseOpening`/`positionInfoPhaseMiddleGame`/`positionInfoPhaseEndGame`, from `ChessMetrics.getGamePhase(fen,lt)`).
  - **Legal moves** (`positionInfoLegalMoves`): mobility via `MoveGen.positionFromFen(fen,co)` + `MoveGen.legalMoves`.
  - **Tension** (`positionInfoTension`): unsigned pawns, `ChessMetrics.tension(node,lt)` (memoized by `node.fen`).
- **Structure metrics group** (spinner rows):
  - **Pawn structure** (`positionInfoPawnStructure`): the technical pawn-structure key from `ChessMetrics.getStructure(board)` (`PawnStructure.getStructure`, White-POV key, always shown when a board could be parsed),
    and when `tools/showPawnStructure`'s `getStructureName(structure, true)` finds a named structure it is rendered on a **second line**: line 1 = the technical key, line 2 = the name as a `target=_blank`
    link with the `url` from `pawnStructures.json` (`LiChessTools.Tools.ShowPawnStructure` reached through `lt.tools.ShowPawnStructureTool`). The two parts are separated by a `\n` and the value cell is
    `white-space: pre-wrap`, so they break; when the named structure has no url the name is plain text on line 2. With that tool not running, the key alone is still shown on one line.
  - **Euwe-Kramer formation** (`positionInfoEuweKramerFormation`): `code + ' ' + name` from `ChessMetrics.getEuweKramer(board)` (`EuweKramer.classify`), rendered as a `target=_blank` link to `ShowPawnStructureTool.getEuweKramerUrl(code)` when that tool is available.
  - **Weak squares** (`positionInfoWeakSquares`): `W 3 / B 1` from `ChessMetrics.getWeakSquares(board, true/false)`.
  - **Color balance** (`positionInfoColorBalance`): `W +0.75 / B -0.41`, a signed score in [-1, 1] per side from `ColorBalance.evaluate(board)` (+1 = all of the side's material on light squares, -1 = all on dark, 0 = no pawns and no bishops). Each color gets a mass: the side's own pawns and bishops on it, each counting 1 (square color from the chessops square index: light when `(file + rank)` is odd, a1 dark); score = (light mass - dark mass) / (light mass + dark mass). Enemy bishops on the color the side has fewer pawns on (its weak complex) are subtracted from that color's mass - in full when the side has no bishop there to contest it, at half weight when it does, floored at 0.
  - **King safety (W / B)** (`positionInfoKingSafety`): `W 15% d, r1 s3 o0 h3 / B 41% d, r6 s0 o3 h5` per side from `PawnStructure.kingSafety(board, 'white'|'black', Material.phaseRemaining(fen))` - the phase-damped danger percentage, then rank from the king's own edge, friendly pawns directly in front of it, files with no pawn at all among the king's file and its neighbours, and the squares around it that no friendly pawn could ever cover. The row is blank when either king is missing. `kingSafety` also answers their own number as `dangerXpgn` for the XPGN emitter. The row is inserted after the coordination row and before K-MAPS.
  - **Coordination** (`positionInfoCoordination`): `W 44 / B 25` per-side quality from `CoordinationCalculator.computeConnectivityScoreCapped(fen)` — each side is `round(min(50,(5 - avgConnectCost)*nonPawnPieces))`, so 0 (isolated pieces / no non-pawns) to 50 (fully coordinated), unsigned; the `CoordinationCalculator` instance is cached on `this`. These are the same per-side terms `getCoordination` combines, so the chart-style signed difference `extraChart` plots is approximately `(white - black)*2` (both terms are rounded here).
  - **K-MAPS (White)** (`positionInfoKmapsWhite`): `K+32 M+10 A-5 P+12 S-8`, each `round(v*100)` signed, from `(await new ChessKmapsEvaluator(fen,co).evaluate())`. Shown from White's point of view — no board-orientation flip (unlike `tools/showKmaps`).
- **Engine rows group** — the Stockfish search is skipped when `analysisContextActionsEngineDepth` is `0`, but these rows still render from the page cloud eval / Explorer when that is available; with the pref set, one Stockfish search on the node FEN (`engineSearch`, multiPV 4, hard deadline of 150 × 200 ms, handlers always unregistered with `sf.off`) feeds all of them, with `lt.getNodeCeval(node)` / `node.ceval` as fallback:
  - **Sharpness** (`positionInfoSharpness`): `ChessMetrics.wdlToSharpness` — Explorer game counts (`analysis.explorer.cache[fen]`, permilles scaled to 1000) preferred, else the engine `wdl` of the best line; the source is labelled with `positionInfoSharpnessExplorer` / `positionInfoSharpnessEngine`.
  - **Position difficulty** (`positionInfoPositionDifficulty`): `5.3 (c 0.62 d 8.5)` = difficulty (complexity, effective depth) from `PositionDifficultyEvaluator.evaluate(series)`, where `series` is `Map<depth, Map<uci, centipawn>>` built from the single search; requires ≥2 qualifying depths.
  - **Last move brilliancy** (`positionInfoLastMoveBrilliancy`): one entry per brilliancy category whose fit is above 0, **one category per line** inside the value span (`join('\n')`, rendered by the `white-space: pre-wrap` rule on `div.dialog-content > div span:last-child`), sorted by score descending — the top line is prefixed `!! ` when `isBrilliant`. Category fits come from `computeUberBrilliance().byType[name].fit` (already a 0..100 score) and the category names from `analyser.types[name].label`. Based on the move INTO the node (`fen` = parent FEN, `evalBefore`/`evalAfter` normalized to `{cp}` or `{mate}` — `_pov` throws otherwise, `multiPv` from `prevNode.ceval.pvs`, else from a second engine search on the parent FEN when missing).
  - **Last move interestingness** (`positionInfoLastMoveInteresting`): the same one-category-per-line list for the "interesting" detection, using `byType[name].ifit` (the relaxed-interval fit), top line prefixed `!! ` when the move is brilliant and `!? ` when it is only interesting; when neither tier holds the value ends with `not higher: <vetoes>` from `computeUberBrilliance().interestingVetoes` (only `hardVetoes()` rules the interesting tier out - an opening book move or a pre-existing mate in one rule brilliancy out alone, see `brilliancyVetoes()`).
- Deliberately not shown (they were redundant with the Lichess UI or with each other): the FEN, the half-move counter, material and piece activity (both already inside K-MAPS), the engine evaluation, the best move/line and the alternative lines. The engine search is still needed internally for sharpness (`wdl` fallback), position difficulty and brilliancy (`evalAfter`/`multiPv` fallbacks).
- All signed metrics (K-MAPS) are displayed from White's point of view with an explicit sign, independent of the board orientation; per-side metrics (weak squares, coordination) show `W … / B …` pairs of unsigned counts/quality scores.

## Tree Coverage Computation (`computeTreeCoverage`)

- Recursively computes how much of the position's possible moves are covered by the PGN tree vs. what Explorer shows.
- For each node at given depth:
  - Fetches Explorer cache for the node's FEN (may need to traverse/setPath if not cached).
  - Counts total games from Explorer moves matching the player's side and not already in PGN children.
  - For each PGN child, computes coverage ratio = games/total × childCoverage (recursive with depth-1).
  - Returns weighted coverage value (0.0 to 1.0).
- Restores original analysis path after computation.

## Live Status Display

When evaluation features are active (`moveEval` or `lineEval`):
- Creates a div `lichessTools-liveStatus analyse__controls` after the analysis controls section.
- Shows progress label: "Evaluation commenting started: X/Y" (remaining nodes / total nodes).

## Engine Level Check Interval

- Runs every **1000ms** via `checkEngineLevel`:
  - Checks if custom engine depth is set and ceval is running (not idle, not showing cloud).
  - If evaluation started and current node matches the analysed node: when engine reaches sufficient depth, adds eval comment and continues to next node.
  - Stops evaluation if ceval disabled/threatMode active or node changed.

## Ceval Wrapping

- When `moveEval` in study OR `lineEval` is enabled: wraps `analysis.ceval.available` function with `after` hook that returns `$this.analysable` when evaluation started (overrides the original availability check).
- On disable: unwraps `analysis.ceval.available`.

## Event Handling

- Listens to `lichessTools.redraw` pubsub → triggers `analysisContextMenu` (adds/removes menu items).
- Listens to `contextmenu` on `.tview2` → triggers `analysisContextMenu`.
- Listens to `keydown keyup` on body → triggers `alterModifierText` (changes copyPgn menu text based on modifiers).
- When disabled: clears all listeners and intervals, stops evaluations.

## Known Issues

- The `removeSuperfluous` cleanup removes the bubble-speech and clipboard menu items with two selectors
  each: the modern `a:has(.icon-bubbleSpeech)` / `a:has(.icon-clipboard)` one and the older
  `a[data-icon="<icon>"]` / `a.glyph-icon` one. The `data-icon` half only matches while Lichess still draws
  those items as font icons; it was kept from the earlier code ("remove when font icons are removed from
  Lichess") and nobody has checked the current Lichess DOM, so no one knows whether that half is already
  dead. Deleting it would make the cleanup silently stop working if Lichess goes back to attribute icons.

## Upgrade History

- `reorderVariations` added in version 2.4.5