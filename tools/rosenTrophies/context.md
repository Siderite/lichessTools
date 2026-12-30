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

`['ChessOps','TrophyCabinet','Dialog','EmitContentLoaded']`: `lt.chessops()` replays the games, and the cabinet must have started so
`options.enabled` is settled. The manifests list the tool right after `tools/trophyCabinet/tool.js`.
The chess-metrics read of a chessops board comes from `LiChessTools.PositionFacts`, one of the core
scripts loaded before any tool, so it needs no dependency of its own.

## Trophies

Every Rosen Score accomplishment that the moves, `status` and `winner` of one standard game can tell,
in the order the site lists them: Oh No My Queen, Stalemate Tricks, Rosen Trap, Castle Fork, Connect 5
and 6, Quadrupled Pawns, 6 Pawns on the Same File, the pawn figures (Pawn Cube, Center Pawn Cube, Pawn
X, Pawn Diamond, Solid Pawn Diamond, Double Pawn Diamond), eight pawns on a rank 4 to 7, the knight
figures (Knight Cube, Knight Rectangle), Checkmate with a Pawn, Checkmate with King, Smothered Mate,
Smothered Pork Checkmate, En Passant Checkmate, g5#, Double-Check Checkmate, Block a Check with
Checkmate, O-O#, O-O-O#, Promote to Bishop/Knight Checkmate, the endgame armies (Bishop + Knight,
Single Bishop, Single Knight, 2-Bishop, 2-Knight, 4-Knight, 4-Knight Cube, 6-Knight Rectangle), Mona
Lisa Checkmate, Checkmate in 2/3/4 Moves, Royal Family Fork, Castle after Move 40, Promote a Pawn
within 8 Moves, No Captures before Move 30, Lefong, ten captures in a row, the 12 Pawn Move Opening
Win, Clutch Pawn, Win with Insufficient Material, Flag Opponent Who Had Mate in 1, and the eight
alphabet openings (Egg, Double Egg, Bad Egg, BeachCafe, Beef, Cabbage, Chad, Headache).

The two clock figures, Checkmate with 0.1 seconds and Avoid-the-Flag Checkmate, need what the scan
leaves out to stay cheap, so they answer only while `clockTrophies` is on. With it on, only games
that could still earn one - a checkmate the analysed colour won - are kept as candidates, and after
the batch their exact ids go to `lt.api.game.getPgns` in batches of `clockBatch`. The PGN answers
with its `TimeControl` header and one `[%clk ...]` comment per ply; a game whose clock gains is
refused, as Rosen Score refuses it, and so is one whose comments cannot be read. The awards go
through the same door as every other copy, so their chips and their counts fold as the others do.

Rosen Score codes five rules its page shows no trophy for; the tool keeps them under the same ids so
they read as extras, not as accomplishments: pawnTrapezoid, singleBishopMate, singleKnightMate,
knightCornerMate and consecutiveCapturesAnySquare.

Left out: Adoption, which counts consecutive wins over one opponent across games and would rank the
players against each other rather than tell a figure off one board.

`analyzeGame(co, game, color)` replays `game.moves` with chessops, keeps a record per ply (role, from,
target, capture, en passant, castle, promotion, check, mate) and checks the shapes after the ply that
could have finished them: a pawn figure only after one of the analysed colour's pawns, a knight figure
only after a knight or a promotion to one. Rosen Score reads its figures on the 64 character a8..h1
string of a board, so `positionString` hands the same string to the compiled `getPawnFigures` and
`getKnightFigures` tests, and `matchFigures` refuses a match that would only look like a figure across
a rank edge. The sequence rules read the move records instead: `lefongTrap` the bishop exchange,
`captureRunIds` ten captures in a row on any squares and twelve on one square, `openingIds` the words
the pawn files spell and the pawn moves that open a game. Lichess writes the pieces of both colours
capital in `game.moves`, so a ply chessops cannot read ends that game and only what came before it
counts. It returns `{ id, ply }` for each trophy the colour earned; one game counts once per trophy.
The rules follow Rosen Score's code; where its code and its name disagree the code wins, so a white's
rank is read from the top of the board string and a black's from the bottom, which makes its 4th rank
a different rank for the two sides, and Royal Family Fork asks for four pieces attacked rather than
for the two rooks its name suggests. The one deliberate difference stays the one the tool already made:
Stalemate Tricks requires the stalemated side to be the one behind in material, which is what the
description says. Both material diffs and the per-file pawn counts come from `LiChessTools.PositionFacts`
through `balance` and `pawnFiles`, on the chessops board, so the tool keeps no piece values of its own.

`isGameEligible` mirrors Rosen Score: standard variant from the initial position, finished, and both
players have accounts that are not bots - unless the profile is itself a bot.

## Scan

- Your own profile only: `lt.location.getPersonPage()` must be the bare profile (`route == 'profile'`)
  of `lt.getUserId()`. Other players' profiles get nothing, and no action is drawn there.
- Nothing is fetched on its own. `start` adds an icon to the row of trophies
  (`button.lichessTools-rosenScanIcon`, a reload that turns into a cancel while a scan runs) with the
  same click and tooltip as the menu action. It only shows while a scan runs or when one is due
  (`isScanDue`): the history was never read to its end, or the count on the profile's games tab is
  higher than the one the last finished scan covered (`entry.total`). `start` also adds one link to the More dropdown of the profile's button
  rack, in the `.dropdown-window` of the profile's `.menu-container` - the desktop rack tags its
  parts with `btn-rack` classes, the mobile menu only shows a `dropdown visible` - so the window is
  what both layouts have, and the action goes into it as `<a class="text lichessTools-rosenScan">`
  with the trophy icon and the label `rosenScanText`. A click starts a scan (`scanClick`), and a
  click while it runs stops it after the current batch. The label stays put; the tooltip says what
  a click would do now: the scan offer, a stop, a refused lock, a failed scan, or how many games the
  last scan read.
- The progress is not written on the action but into the row of trophies: `updateScanProgress` keeps
  `rosenScanProgressText` in a `span.lichessTools-rosenProgress` under the profile's `.trophies` -
  the same row the cabinet folds into a pill - and takes it away when no scan runs, so an idle
  row carries no line. It says `{games read so far} / {games the account can be searched through}`;
  the denominator is `count.all` of the single account route `/api/user/{user}`, read through
  `lt.api.user.getUserPublicData` (the batch route the Api also offers answers with the ratings only
  and carries no count). It shows `?` while that count is unknown.
  `tools/rosenTrophies/tool.css` hands the line back to the folded row, which the cabinet otherwise
  hides beside the pill.
- One scan at a time across all tabs: `withScanLock` asks the Web Locks API for
  `LiChessTools.rosenTrophies.scan` with `ifAvailable`, so a click in a second tab while another tab
  scans says "Already scanning in another tab". The lock goes away with its tab. Inside one tab
  `this.scan` survives a `start` run again by a preference change, so the new action shows that scan
  and stops it instead of starting another; turning the option off stops it. Without `navigator.locks`
  only this tab is guarded.
- `scanUser` goes through the whole history, 100 games per request through `lt.api.game.getUserGamesJson`
  (ndjson, moves only): first the games since `newest` in ascending order until a short batch, then
  back from `oldest` (`until=oldest-1`) until a short batch marks the history `complete`. Each batch
  is saved and handed to the cabinet as it comes, so a stopped scan or a closed tab loses nothing and
  the next scan resumes there. A failed request ends the scan with the error message and keeps what was
  saved.
- Results live in local storage under `LiChessTools.rosenTrophies`, per user: trophy counts with the
  newest game that earned each, `newest`/`oldest` game time scanned, `games`, `complete`, `scanned`.
  The store is read again inside the lock, as another tab may have scanned since the page loaded.
  At most 10 users are kept (least recently scanned dropped); the value is zipped when large.
- What is stored is handed to the cabinet synchronously in `start`, before it reveals the row.

## The cabinet door

`cabinetTrophy` is the one door: it hands one `addTrophy` per kind carrying `count`, and the cabinet
adds the copies of a kind it already holds onto that chip, so ten games that earned Connect 5 stand
as one chip written "10 x Connect 5" rather than ten chips. The `key` it hands over is the trophy id,
so the chip stays one while its link follows the newest earning game, and `group` puts the Rosen
trophies in a section of their own.

`keepTrophy` is the store's door: it bumps the count, moves the newest earning game when this game is
newer, and hands one copy through `handTrophy` the moment the game that earned it is read. A copy the
scan has just found goes in the moment it is found, so chips and pill counts follow the scan: they
grow while the games are still being read. The backward batch is read newest first, so its copies fold
onto the chip of the newest earning game.

`showTrophies` hands the cabinet only the difference to what the page has already shown (`shown`),
which the findings counted themselves into, so a stored total is never handed twice on one page.

A chip links to `/{gameId}[/black]#{ply}` of the newest game that earned it; the tooltip is
`Rosen trophy - {name}: {description}`. Trophy names and descriptions stay in English, as Rosen Score
writes them.

## The games of a trophy

`keepTrophy` also keeps every earning game in `trophies[id].games`, as `[gameId, ply, createdAt,
isBlack, opponent]`. A click on a chip with several copies opens them in a dialog (`openTrophyGames`),
newest first, each linking to its move; a single copy goes straight to its game. Nothing is fetched.

A store written before the games were kept has no `listed` flag. It keeps working - its list shows the
newest game and says a scan is needed - and the next scan starts over from an empty entry, because a
game is read only once. The trophies already in the cabinet are taken back first, so none count twice.

`markGames` puts a trophy icon on each `article.game-row` of your own `/@/{user}` pages, search
included, whose game is in the store. The icon links to the move and its tooltip names the trophies.

`showGameTrophies` names the trophies of the shown game, with their descriptions, in the first section
of `div.game__meta`. A click goes to the move in place on the analysis board (`jumpToMain`); on a page
without one it follows the link. Only games already scanned are known, so a game just played shows
nothing until the next scan.
