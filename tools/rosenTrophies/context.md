# Rosen Trophies Tool - Context

## Overview

The **RosenTrophiesTool** awards a subset of the [Rosen Score](https://github.com/fitztrev/rosen-score)
accomplishments (MIT) to the logged in player, on their own profile page, and hands them to the trophy
cabinet through `lt.tools.TrophyCabinetTool.addTrophy`. Issue: https://github.com/Siderite/lichessTools/issues/1922

## Preferences

- **name**: `rosenTrophies`
- **category**: `appearance`
- **type**: `single` (radio)
- **possibleValues**: `[false, true]`
- **defaultValue**: `false` - the scan downloads games, so it is opt-in
- **advanced**: `true`
- **author**: `AztecCodes`

The tool does nothing when the trophy cabinet itself is off.

## Dependencies

`['ChessOps','TrophyCabinet']`: `lt.chessops()` replays the games, and the cabinet must have started so
`options.enabled` is settled. The manifests list the tool right after `tools/trophyCabinet/tool.js`.

## Trophies

Only accomplishments that can be told from the SAN moves, `status` and `winner` of a standard game
(no clocks, no cross-game state): Oh No My Queen, Stalemate Tricks, Rosen Trap, Castle Fork, Connect 5,
Connect 6, Quadrupled Pawns, 6 Pawns on the Same File, Checkmate with a Pawn, Checkmate with King,
Smothered Mate, En Passant Checkmate, g5#, Double-Check Checkmate, Block a Check with Checkmate, O-O#,
O-O-O#, Promote to Bishop/Knight Checkmate, Bishop + Knight Checkmate, Checkmate in 2/3/4 Moves,
Castle after Move 40, Promote a Pawn within 8 Moves, No Captures before Move 30, Clutch Pawn,
Win with Insufficient Material, Flag Opponent Who Had Mate in 1.

Left out: the clock based ones (Checkmate with 0.1 seconds, Avoid-the-Flag), Adoption matches (need
state across games), the alphabet openings, Lefong, Royal Family Fork, 10+ consecutive captures, the 12
pawn move opening, Mona Lisa, the knight/bishop combo mates other than B+N and the other piece
structures (pawn cube/diamond/X, connect 8, knight cube/rectangle).

`analyzeGame(co, game, color)` replays `game.moves` with chessops, keeps a record per ply (role, target,
capture, en passant, castle, promotion, check, mate) and checks the pawn structures after every ply. It
returns `{ id, ply }` for each trophy the colour earned; one game counts once per trophy. The rules follow
Rosen Score's code; the one deliberate difference is that Stalemate Tricks requires the stalemated side
to be the one behind in material, which is what the description says.

`isGameEligible` mirrors Rosen Score: standard variant from the initial position, finished, and both
players have accounts that are not bots - unless the profile is itself a bot.

## Scan

- Your own profile only: `lt.location.getPersonPage()` must be the bare profile (`route == 'profile'`)
  of `lt.getUserId()`. Other players' profiles get nothing.
- Nothing is fetched on its own. `start` adds a "Find Rosen trophies" button to `.box__top`; a click
  starts a scan (`scanClick`), and a click while it runs stops it after the current batch.
- The button shows the progress, `{games scanned} / {games of the account}` (the total comes from
  `lt.api.user.getUsers`), then a message for 5 seconds when the scan was refused or failed.
- One scan at a time across all tabs: `withScanLock` asks the Web Locks API for
  `LiChessTools.rosenTrophies.scan` with `ifAvailable`, so a click in a second tab while another scans
  says "Already scanning in another tab". The lock goes away with its tab. Inside one tab `this.scan`
  survives a `start` run again by a preference change, so the new button shows that scan and stops it
  instead of starting another; turning the option off stops it. Without `navigator.locks` only the tab
  is guarded.
- `scanUser` goes through the whole history, 100 games per request through
  `lt.api.game.getUserGamesJson` (ndjson, moves only): first the games since `newest` in ascending order
  until a short batch, then back from `oldest` (`until=oldest-1`) until a short batch marks the history
  `complete`. Each batch is saved and handed to the cabinet as it comes, so a stopped scan or a closed
  tab loses nothing and the next scan resumes there. A failed request ends the scan with the error
  message and keeps what was saved.
- Results live in local storage under `LiChessTools.rosenTrophies`, per user: trophy counts with the
  newest game that earned each, `newest`/`oldest` game time scanned, `games`, `complete`, `scanned`. The
  store is read again inside the lock, as another tab may have scanned since the page loaded. At most 10
  users are kept (least recently scanned dropped); the value is zipped when large.
- What is stored is handed to the cabinet synchronously in `start`, before it reveals the row.
- `showTrophies` only hands the cabinet the difference to what it already holds for this page
  (`addTrophy` with `count`), so the counts follow a scan that finds more.
- A chip links to `/{gameId}[/black]#{ply}` of the newest game that earned it; the tooltip is
  `Rosen trophy - {name}: {description}`. Trophy names and descriptions stay in English, as Rosen Score
  writes them.
