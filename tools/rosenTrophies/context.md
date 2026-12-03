# Rosen Trophies Tool - Context

## Overview

The **RosenTrophiesTool** awards a subset of the [Rosen Score](https://github.com/fitztrev/rosen-score)
accomplishments (MIT) to the player whose profile is open, and hands them to the trophy cabinet through
`lt.tools.TrophyCabinetTool.addTrophy`. Issue: https://github.com/Siderite/lichessTools/issues/1922

## Preferences

- **name**: `rosenTrophies`
- **category**: `appearance`
- **type**: `single` (radio)
- **possibleValues**: `[false, true]`
- **defaultValue**: `false` - the scan downloads games, so it is opt-in
- **advanced**: `true`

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

## Scan (`scanUser`)

- Profile pages only: `/@/{user}...` with a `.box__top > .trophies` row.
- Results live in local storage under `LiChessTools.rosenTrophies`, per user: trophy counts with the
  newest game that earned each, `newest`/`oldest` game time scanned, `complete`, `scanned`, `visited`.
  At most 50 users are kept (least recently visited dropped); the value is zipped when large.
- What is stored is handed to the cabinet first, synchronously in `start`, so it is in before the
  cabinet reveals the row.
- At most every 10 minutes per profile it then fetches `/api/games/user/{user}` (ndjson, moves only):
  first the games since `newest` in ascending order, then with what is left of the 100 game budget
  further back with `until=oldest-1`. A short backward batch marks the history `complete`. A failed
  request changes nothing, so it is retried on a later visit.
- `showTrophies` only hands the cabinet the difference to what it already holds for this page
  (`addTrophy` with `count`), so the counts follow a scan that finds more.
- A chip links to `/{gameId}[/black]#{ply}` of the newest game that earned it; the tooltip is
  `Rosen trophy - {name}: {description}`. Trophy names and descriptions stay in English, as Rosen Score
  writes them.
