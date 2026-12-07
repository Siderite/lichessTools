# Extended Interactive Lesson Tool — Context

## Overview

The **ExtendedInteractiveLessonTool** extends Lichess's Interactive Lesson (gamebook) mode. It adds multi-branch interactive play (play all accepted variations), final/current score display, an optional give-up button, sequential or spaced-repetition path flow with per-chapter progress tracking, and authoring helpers (explain deviations, on-demand hints) for writable studies. It also restyles the preview button and collapses the gamebook edit header.

## Dependencies

- `EmitRedraw`
- `EmitChapterChange` - commented out in `dependencies`; the `lichessTools.chapterChange`
  hooks are inert (see Known Issues).
- `RandomVariation`
- `DetectThirdParties`
- `InterceptEventHandlers`

## Events and hooks

`start` registers every redraw handler through `redrawHandler(handler, on)`, which always
`off`s first and only then `on`s when the gate passes, so a dropped option unsubscribes
cleanly.

- `lichessTools.redraw` - `analysisControls` (always), `alterUI` (extended interactive),
  `showScore` (show final / always show score), `findThreatArrow` (extended interactive).
- `lichessTools.chapterAdd` - `refreshChapterProgress` (extended interactive).
- `chat.resize` through `lt.uiApi.events` - `refreshChapterProgress` (extended interactive).
- `$('main.analyse').observer()` - `.feedback.good` -> `updateFeedbackText` (extended
  interactive), `.gamebook .comment` -> `updateGiveUpButton` (give up button).
- Wrapped Lichess members, each unwrapped then wrapped with its id: `study.setGamebookOverride`
  (`extendedInteractive`) in `hookSetGamebookOverride`, `analysis.actionMenu.toggle`
  (`extendedInteractiveLesson`) in `hookActionMenuToggle`,
  `study.instantiateGamebookPlay` (`extendedInteractiveLesson`) in
  `hookInstantiateGamebookPlay`, `analysis.study.onReload` (`extendedInteractiveLesson`)
  in `hookStudyOnReload`, `study.chapters.editForm.toggle`
  (`extendedInteractiveLessonFlow`) in `hookChapterEditToggle`, and the gamebook fields in
  `patchGamebook` (`extendedInteractiveLessons` wraps the four `lessonWrapFields` plus
  `onSpace`/`hint` and unwraps `lessonUnwrapFields`; `showScore` wraps and unwraps the
  `scoreUnwrapFields`).
- Inert: `lichessTools.chapterChange` -> `patchGamebook`, commented out of both the
  dependency list and the pubsub calls.

## Preferences

- **extendedInteractiveLesson**
  - name `extendedInteractiveLesson`, category `study`, type `multiple`
  - possibleValues `['extendedInteractive', 'showFinalScore', 'alwaysShowScore', 'returnToPreview', 'fastInteractive', 'giveUpButton', 'highlightPieceOnHint']`
  - defaultValue `'extendedInteractive,showFinalScore'`
- **extendedInteractiveLessonFlow**
  - name `extendedInteractiveLessonFlow`, category `study`, type `multiple`, advanced `true`
  - possibleValues `['sequential', 'spacedRepetition', 'ignoreBadGlyphs', 'negativeHint', 'spaceRetry']`
  - defaultValue `'ignoreBadGlyphs'`

## Behavior



### Path enumeration (`getCurrentPath`)

- Traverse permanent visible children to leaves.
- Skip leaves whose node list fails `isExcludedPath` (bad glyphs when ignoreBadGlyphs is on).
- Lines starting at a node commented `prc:0` are excluded always, with no preference to set.
- Sequential: first unfinished path.
- Spaced repetition: random among unfinished (not done by interval).
- Keep existing `currentPath` if still valid (exists, permanent, leaf, not excluded, not done).

### Done criteria (`isDonePath`)

- Sequential-style: `item.success === true`
- Spaced repetition: `now < item.time + item.interval * 86400000`
- Default starting interval: 1 day; min interval 1/144 day (~10 minutes)

### Finish path (`markPathFinished`)

- success if `badMoves == 0 && !askedForSolution && goodMoves >= floor(pathLength/4)`
- successRate = good / (good + bad)
- Spaced: multiply interval by factor from successRate (above 0.7 stretches up to 1.5x; below shrinks toward 0.5x)
- Refresh chapter list progress UI

### Reset

- Chapter list icon (conic-gradient progress) and chapter edit modal Reset button call `resetDone(chapterId)` (clears that chapter's path map).
- Auto prompt when no unfinished paths remain but the tree still has playable lines.

## Chapter Progress UI

- Class `lichesstools-extendedInteractiveLessonFlow` on chapter list.
- Each chapter button gets `icon.act` with CSS `--perc` for done/total.
- Title/tooltip lists up to 10 variations with status icons and optional interval text.
- Reset control on the chapter row (and in chapter edit form when flow prefs apply).

## Render handles

Class and id hooks the JS puts on the page (the CSS keys these names):

- `lichesstools-extendedInteractiveLessonFlow` on `div.study__chapters` - note the lowercase
  `lichesstools`, spelled that way in both JS and CSS.
- `lichessTools-extendedInteractiveLesson` on body when extended mode runs on a gamebook
  chapter; `lichessTools-collapsed` and `lichessTools-gamebookHeader` on `div.gamebook-edit`.
- Action menu: `lichessTools-separator`, `lichessTools-actionMenu`, and the `abset-<toggle>`
  ids built from `actionToggles` (`extendedInteractive`, `showScore`, `alwaysShowScore`,
  `returnToPreview`, `fastInteractive`).
- Score strip: `lichessTools-extendedInteractiveLesson-info` plus
  `lichessTools-rate-green|yellow|orange|red`; the score span uses `lichessTools-score` and
  `lichessTools-score<rating>`.
- Give-up button `lichessTools-giveUp`; hinted pieces `lichessTools-flash`; threat arrow
  group `lichessTools-threat`; reset control `lichessTools-reset` (chapter row icon and
  chapter edit modal button).
- Options strip `lichessTools-extendedInteractiveLesson-options`; feedback restyle
  `lichessTools-extendedInteractiveLesson-feedback`.
- Context-menu rows are keyed by `data-role`: `addDeviation`, `addHint`.
- Editor chrome `div.gamebook-edit div.<field> textarea` for `deviation` and `hint` - the
  same field name `editGamebookField` writes.

## Authoring Helpers

Context menu on interactive chapters (writable studies); both rows are data (`menuRows` in
`alterUI`) and share one `editGamebookField(field, textKey)` - prompt, write
`gamebook[field]`, `study.makeChange('setGamebook', ...)`, then refresh
`div.gamebook-edit div.<field> textarea` when the edited node is the open one.

- **Explain why other moves are wrong** (`addDeviation`) - sets `node.gamebook.deviation`
- **On-demand hint for the player** (`addHint`) - sets `node.gamebook.hint`

Hints live on the move **before** the player must move. Deviation text for a wrong move is taken from the first child of the parent when the played node has no comment (Lichess convention).

Collapsible header "Extended Interactive lesson" on `.gamebook-edit` reduces editor chrome while editing.

## UI / UX Extras

- Body class `lichessTools-extendedInteractiveLesson` when extended mode active on a gamebook chapter.
- Preview button restyled / titled.
- Give-up button in comment area (confirm dialog).
- Options strip under gamebook floor listing active prefs and variation count; link to user manual.
- Solution arrows for all accepted moves (not only one).
- Highlight piece to move on hint after a mistake (`highlightPieceOnHint`): when a mistake was made on the current position and the player clicks the hint button, the correct piece(s) are flashed with the `lichessTools-flash` CSS class.
- Threat-mode arrow tinting (`findThreatArrow`) when engine threat view is on.
- Action-menu quick toggles for the main preference flags on interactive chapters.

## Interaction With Other Tools

- **RandomVariation / Next move probability depth**: opponent `next()` uses the same probability model (branch count at configured ply, optional `prc:N` comments).
- **Transposition behavior**: if "play moves from transpositions" is set, next-move lists can include transposing continuations; flow path filtering still applies when sequential/spaced is on.
- **Ctrl-right random move**: separate tool, same probability engine; not required for interactive play.
- Explorer is forced off during play to avoid Lichess background traffic; restored when leaving play if it was on.

## Important Implementation Notes

- Only works in studies with `chapter.gamebook` set (Interactive Lesson type). Practice mode is skipped (`analysis.study.practice`).
- Multi-branch interactive play requires this extension for the audience; authors should note that in chapter comments.
- Asking for the solution is scored as a failure.
- Path progress is client-local storage, not server-side.
- `returnToPreview` can conflict with flow completion goals if the entry path is not the root.
- Fast interactive skips comments after they have been seen a few times in the current page session only (`seen` Map is not persisted).
- Bad-glyph filter uses glyph ids 2, 4, 6 on the learner's side of the path only.
- `isExcludedPath` = bad glyphs (option-gated) + `hasZeroPrcComment` on any node of the line.
- A `prc:0` comment on a branch start drops that line from variation counts and progress, always.
- Node versioning is essential: without it, temporary analysis nodes could be treated as valid lesson moves.
- Each Lichess quirk below is kept as a one-line note in the code; the full reason lives here:
  entering Preview keeps the Explorer endpoints running in the background (this tool turns
  `analysis.explorer` off while playing and restores it on leave; upstream
  https://github.com/lichess-org/lila/issues/16890), entering Preview with the engine on
  keeps the engine running (`analysis.ceval.reset()` plus `isDeeper(false)`), and going to
  analysis after a lesson finishes re-shows the bad moves, so the original
  `setGamebookOverride` runs for `o === 'analyse'`.
- The chapter tooltip builds its interval text with this file's `getTimeText`, not with
  `lt.getTimeText` - the core copy wraps the value in the `timeText` key (`%s ago`).

## Known Issues

- Chapter-change repatching is disabled: `EmitChapterChange` is commented out of
  `dependencies` and both `lichessTools.chapterChange` -> `patchGamebook` pubsub calls are
  gone from `start`. Whether the redraw was dropped on purpose or is a regression is open;
  the check is whether a chapter edit (`study.chapters.editForm.toggle`) still re-patches
  the gamebook without the hook.
- `getTimeText` duplicates the days/hours/minutes ladder in `scripts/lichessTools.js`, and
  the six time intl keys (`daysText`, `hoursText`, `minutesText` plus their `:one` forms) are
  keyed the same way in both files. Collapsing them into one core helper needs an owner and
  a way to skip the core's `timeText` wrapper.
- `analysisControls` still copies the separator + action-menu toggle block that
  `tools/moveListOptions/tool.js`, `tools/customEngineLevel/tool.js` and
  `tools/pgnEditor/tool.js` also write. The row list here is data (`actionToggles`), but one
  shared `addActionMenuToggle(container, key, label)` with a single `abset-` constant spans
  four files and is left to an owner.