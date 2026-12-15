# LiChess Tools — Context for `scripts/`

Folder-level context file. It covers every file in `scripts/` **except `lichessTools.js` itself**, which is the singleton described in the root [`context.md`](../context.md). Verified against the current source tree (extension version `2.5.9` in all four manifests, 36 files in this folder, refreshed 2026-10-30).

## Loading order (`manifest.json` / `manifest.json.chrome` / `manifest.json.edge` / `manifest.json.ff`)

All four manifests ship the same script set. `manifest.json`, `manifest.json.chrome` and `manifest.json.edge` are `manifest_version: 3`; `manifest.json.ff` is `manifest_version: 2` (uses `browser_action` + `browser_specific_settings`). All report `"version": "2.5.9"`.

| Content-script block | `run_at` | `world` | contents |
|---|---|---|---|
| 1 | `document_start` | `MAIN` | 36 files, in this order: `cash.min.js`, `cash.extra.js`, `lichessTools.js`, `lichessTools-location.js`, `lichessTools-translator.js`, `lichessTools-rateLimit.js`, `lichessTools-network.js`, `lichessTools-storage.js`, `lichessTools-comm.js`, `lichessTools-cache.js`, `lichessTools-api.js`, `lichessTools-toolBase.js`, `lichessTools-indexedDbStorage.js`, `lichessTools-apiSemaphore.js`, `lichessTools-maxSizedMap.js`, then the 20 `scripts/chessMetrics/lichessTools-chessMetrics-*.js` files in dependency order: `Material`, `Scoring`, `MoveGen`, `FenDistance`, `PawnStructure`, `ChessMetrics`, `EuweKramer`, `BrilliantMoveAnalyzer`, `ChessKmapsEvaluator`, `ChessActivityEvaluator`, `CoordinationCalculator`, `ChessPositionValuator`, `PositionDifficultyEvaluator`, `BlunderActivity`, `XpgnTranslator`, `PositionFacts`, `TacticMotifs`, `LineDiff`, `NullMoveThreat`, `PieceRole` |
| 2 | `document_start` | `MAIN` | `dragDropTouch.js`, `zip.js`, `URLpolyfill.js`, then the whole `tools/` script set, ending with `lichessTools-init.js` (184 js entries in the block) |
| 3 | `document_end` | `MAIN` | `lichessTools-start.js` |
| 4 | `document_start` | *no `world` key → isolated world* | `lichessTools-comm-proxy.js` |

Outside the content scripts:
- `background.service_worker` = `scripts/service_worker.js`; its first line is `if (globalThis.importScripts) importScripts('obs-websocket.js');`, which is the only use of `obs-websocket.js`.
- `popup.html` loads `scripts/popup.js` (the browser-action popup page).
- `web_accessible_resources` lists only `tools/` artefacts (`chessops.bundle.mjs`, `d3.bundle.mjs`, `nouislider.bundle.mjs`, `fontIcons/lichessTools.woff2`, the two `chessPursuit` `.dat` files) — nothing from `scripts/` or `data/`.

Order matters because each file only appends itself to one global namespace as it executes:
- `lichessTools-toolBase.js:121` and `lichessTools.js:2028` assign `window.LiChessTools = LiChessTools`.
- `lichessTools-toolBase.js:116` seeds `LiChessTools.Tools = { ToolBase, PageToolBase }`; each `tools/*/tool.js` adds its class to that object.
- `lichessTools-init.js:1` builds the singleton: `window.lichessTools = new LiChessTools(window, cash)` (`cash` is the global exported by `cash.min.js`), then issues 179 `loadTool(...)` calls (177 active; `InterceptTimeouts` and `FixChessvision` are commented out), and finishes with `lichessTools.init()`.
- `lichessTools-start.js` runs at `document_end`: it waits until `window.site?.info` exists (polling every 100 ms) and then calls `lichessTools.start(window.site)` after a further 100 ms delay.
- Infrastructure tools still load first inside `init.js` (`PageInitData`, `EmitCeval`, `EmitRedraw`, `InterceptEventHandlers`, `FixAbortController`, ...), then feature tools, then command tools, and `Preferences`, `KeyShortcuts` / `KeyboardHelp` last.

## Cash — the DOM layer (`cash.min.js`, `cash.extra.js`)

- `cash.min.js` — vendored [CASH](https://github.com/fabiospampinato/cash) (MIT), minified. Exposes the global `cash`, which `lichessTools-init.js` hands to the singleton as `lt.$`; every tool uses `$` for querying, creating and binding DOM nodes.
- `cash.extra.js` — an IIFE `(function(cash){ ... })(cash)` adding the LiChessTools-specific helpers on top of stock CASH:
  - `cash.cached(selector, duration = 10000)` — memoizes a query in `cash.__cache` as `{value, time, duration}`, re-running only when the entry is stale; logs `Getting ... from $ cache` when `window.lichessTools.debug > 2`.
  - `cash.single(selector, context)` — first match, cash-wrapped.
  - `cash.createToggle(id, text, title, name)` — builds Lichess `cmn-toggle-wrap` / `cmn-toggle` checkbox markup (dialog and preferences flows).
  - `cash.fn.*` instance helpers: `toggleDisplay(value, important)` (restores `initDisplay`, honours `!important`), `attrSafe`, `textSafe`, `removeAttrSafe` (write only when the value differs), `selectText(start, length)` and `insertText(value, focus)` (textarea caret/selection maths for the dialog and CLI inputs), `toggleClassSafe(className, value)` (throws on `undefined` value, accepts a per-element function, defers via `requestAnimationFrame` above 100 elements), `appendSpan(text)`, `observer()` (MutationObserver wrapper), `replaceText(replacement, onlyIfExisting)`, `makeCombo(options)` (dropdown combo behind the custom-board-image dialog — installs listeners with no teardown pass), `eachAsync(func)` (`Promise.all` of per-element async passes).

## `ToolBase` and `PageToolBase` (`lichessTools-toolBase.js`)

- `ToolBase` — the base every tool extends: `get name()` (constructor name minus the trailing `Tool`), `logOption(label, value)` (violet console log used in `start()` traces), and empty `async init()` / `async start()` hooks.

- `ToolBase.setInitClass(className, timeout)` records `_initClassName` and `_initClassTimeout` for
  the core: after the tools load, `init()` counts the tool `init()`s that ended (`endedCount`
  against `totalCount`) and polls for a body every 10 ms, then puts each recorded class on the body
  once. A `timeout` makes the core remove the class that many ms later; without one the tool's own
  `start()` is expected to drop it. The pass is skipped when `enableLichessTools === false`.
- `PageToolBase extends ToolBase` — tools that own an entire page instead of an element on a Lichess page:
  - fields: `pageUrl` (owned path; Lichess answers unknown paths with a 404 shell that gets taken over), `pageAliases` (entries `{url, test?, convert?}` — an entry without `url` matches any page, letting a tool release a hash it used to hijack), `pageCss` (Lichess stylesheets loaded together through `lt.loadCss`), `pageContainer` (default `'#main-wrap main'`), `pageClass` (class put on the container and the key its css uses — the tool key, so the tool may rename its page freely), `pageSpinner`, `pageTitle` (translation key of the tab title, kept empty of Lichess's
    404 title until the render states it) and `pageTitleGuard` (the observer that empties
    that title until `preparePage` releases it).
  - methods: `isPage(url = pageUrl)` (exact `lt.location.pathname` match; a tool page has no subpaths or parameters), `gotoPage(hash)`, `redirectPageAliases()` (`true` means the browser was sent away and the caller must stop), `pageTitleText()` (the key through the translator, English until the dictionaries load),
    `guardPageTitle()` (called by the singleton for every tool at the top of `init()`, at
    `document_start`: empties the title Lichess puts in while the document loads, leaving the
    tab blank until the render states its own, and letting that title through), `clearPageTitleGuard()`
    (released by `preparePage`), `loadPageCss`, `preparePage(spinner = true)` (alias redirect → css load → empties `pageContainer`, tags it `lichessTools-<pageClass>`, appends `lt.spinnerHtml`; returns `null` when the tool does not own the page), `initPageEvents(container)` (`lt.uiApi.initializeDom` then spinner removal; called at the end of a render).
  - Page tools in the current tree: `tools/lichessLadders` (`pageUrl = '/page/lichessLadders'`, `pageClass = 'lichessLadders'`) and `tools/preferences` (`pageUrl = '/page/ltPreferences'`, `pageClass = 'preferences'`). `tools/pgnEditor` and `tools/calculationTrainer` now extend plain `ToolBase` — the PGN Editor went back to popup mode on 30 Oct and `calculationTrainer` declares no `pageUrl`/`pageClass`.
- The file also performs the namespace seeding described above (`LiChessTools.Tools`, `window.LiChessTools`).

## Sub-systems

Each file is an IIFE that ends by hanging its class off the shared namespace (e.g. `LiChessTools.Api = Api;`), so `lt.api`, `lt.comm`, `lt.cache`, `lt.storage`, `lt.net`, `lt.translator`, `lt.location` are the instances built in the `LiChessTools` constructor.

| System | File | Attaches | Purpose |
|--------|------|----------|---------|
| **Api** | `lichessTools-api.js` (1070 lines) | `LiChessTools.Api` | Lichess API wrappers grouped as `blog`, `study`, `puzzle`, `user`, `game`, `explorerInfo`, `team`, `streamer`, `evaluation`, `notification`, `flair`, `timeline`, `relation`, `tournament`, `chessagine`, `lichessladders`, `wikiBooks`, `chessinsights` (plus a `data` scratch object `{lastActivity, follows[]}`). Two class-level helpers, reached through `lt.api` because group methods bind `this` to the group object, carry the repeated shapes: `walkPaged(getPage, startPage, count)` is the paginator walk `study.getTopicStudies`, `relation.getFriends` and `relation.getFollowers` each hand a `getPage(page)` closure to, and `queryString(options, lead = '?')` builds the `k=v` tail (the user-status route passes `lead = '&'`). `team.latestForumPosts(teamId)` parses the `table.topics` tbody rows of a team forum page into `{href,title,replies,time}` per topic and returns newest first. `user.isStreamer(userId)` and `user.isCoach(userId)` ask whether a card page is there with a head read and `ignoreStatuses: [404]`, so an empty body is the yes and a null is the only absence; a thrown read is left to the caller because a failed ask is not an absent card. `user.getUserPublicData(userId)` is the single account read - the only route that carries the `count` of finished games the account holds, so a total of games can only come from there. `getLiveStreamers` is one read of the whole live list, so a card that asks about one streamer pays that shared answer and it is held for a minute only. `game.search(userId1, userId2, page)` answers the one question a crosstable cannot - which game to open for the rendered cross - so it is paid only when a crosstable says games exist, and a session cache is enough while the fragment itself is held much longer. `relation.followingUser(userId, mini)` has no json route, so the mini page answers it one small page per name; a read that names no edge returns null and stays out of the cache so the next open can ask again, and a caller that already holds the page passes it in and pays nothing. `relation.subscribe(userId, on)` is one route both ways because the handler carries `set: Boolean ?= true`, so the off half is the same call with the flag; a subscription is not a follow edge, which is why the panel keeps the two writes apart. `init()` memoizes the slow ones with `Cache.memoizeAsyncFunction` (session for user/game/timeline/team lists, local for puzzle pages, game data, crosstable, chessagine, chess-insights videos, Ladders ids) and adds `addRetries(..., 3)` for `lichessladders`, `chessagine` and `chessinsights`. |
| **Comm** | `lichessTools-comm.js` | `LiChessTools.Comm` | Tab-to-extension bridge. `send(data, sendResponse, timeout)` mints a `crypto.randomUUID()` uid, keeps the resolver in `sendResponses`, dispatches a `LichessTools.receive`-paired `CustomEvent` named `LichessTools.send` whose detail is JSON-stringified so it survives Firefox page boundary, default timeout 10 s. The listener registered in `init()` parses the reply and invokes the resolver. Wrappers: `getData(filename, retries = 3)` (prefixes `data/`, caches in `_files`), `fetchText(url, options)` (`_texts` cache), `getDataUrl`, `getChromeUrl`, `deleteImage(id, hash, service)`, `getHeadData`, `openWindow`; `getDataUrl` is additionally memoized for a day. |
| **Comm proxy** | `lichessTools-comm-proxy.js` | none (listeners only) | Isolated-world listener for `LichessTools.send`: forwards to the service worker with `chrome.runtime.sendMessage` (3 s timeout) and only if that reply is missing or `{err}` does it fall back to `handleLocally` (`getFile`, `fetchText`, `getVersion`, `getChromeUrl` — all resolved with `chrome.runtime.getURL`/`fetch`). Then re-dispatches `LichessTools.receive` as `{result, uid}` for array replies or `{...response, uid}` otherwise. |
| **Cache** | `lichessTools-cache.js` | `LiChessTools.Cache` | Map-backed store persisted under `LichessTools.GeneralCache`, split by `persist: 'session' | 'local'`. `save()` installs a `beforeunload` hook and a 10 s interval; on `QuotaExceededError` it retries with `zip: true` after trying the 2 MB threshold. `memoizeAsyncFunction(obj, funcName, options)` wraps a method with key lookup and lock/release; `static memoize(fn, options)` memoizes by args (`size` option keeps a `MaxSizedMap`); `lock`, `isLocked`, `release`, `waitRelease(key, resolution = 50)` sit on top of `APISemaphore`. |
| **Storage** | `lichessTools-storage.js` | `LiChessTools.Storage` | `getStore(options)` selects `sessionStorage`, `localStorage` or a `LiChessTools.IndexedDbStorage` (when `options.db`). `get` inflates values starting with `LTPK` via `LiChessTools.unzip`, then JSON-parses unless `raw`; `set` removes on `undefined`, stringifies, and zips when `options.zip === true` or `text.length >= options.zip`; quota overflow is logged then rethrown. `listen(key, func, options)` reacts to the `storage` event, filters by key and `sri`, and returns an unsubscribe closure; `fire(key, value, options)` writes `{sri, nonce, value}` so other tabs notice. Session storage may not be listened to or fired. |
| **Network** | `lichessTools-network.js` | `LiChessTools.Network` | `fetch(url, options)` accepts a `URL` or `{url, args}` with `{placeholder}` substitution, adds `X-UA: LiChessTools/<version>` unless `noUserAgent`, honours `ignoreStatuses`, and resolves a `RateLimit` strategy per request through `rateLimitFor(url, options)` (`options.rateLimit` names it or hands an instance, otherwise the URL host decides and a page path takes the Lichess one): the strategy's `wait()` states the ms to sleep before the request and its `note()` records the throttle, which for Lichess is still the `serverOverload` announcement and a `slowMode` of one second per request for 60 s (`lt.net.slowMode` is a getter over the Lichess instance, so the harvest and analysis tools keep reading it). `json(url, options)` sets `Accept: application/json` (or `x-ndjson` with `options.ndjson`, parsed by `lt.ndjsonParse`) and `x-requested-with: XMLHttpRequest` unless `noRequestedWithHeader`. `postForm(url, data, options)` sends form-urlencoded. `logNetwork`/`storeLog` keep the bandwidth log in `LiChessTools2.fetch` (spools 2 000 entries once the array passes 20 000). |
| **RateLimit** | `lichessTools-rateLimit.js` | `LiChessTools.RateLimit` | The throttle-policy shape every strategy instance satisfies: `name`, `hosts`, `throttleStatuses`, `delay`, `async wait(url, options)` → ms the caller should sleep before the request, `note(url, status, response)`, `reset()`. `RateLimit.strategies` maps a name to a factory and the Network caches one instance per name, so a strategy owns its own state and one host's hiccup cannot slow another down. `lichess` claims `lichess.org`/`lichess.dev` and keeps the announce-plus-minute slowdown; `chessivity` claims `chessivity.com`, treats 429 and 503 as throttling, honours `Retry-After` as seconds or an HTTP date, defaults to 60 s and 5 s, caps at 5 min and announces nothing on the page; `base` is the quiet fallback an unknown host (chessdb.cn, Ladders, Wikibooks, chessagine) gets. `lt.api.rateLimit(name)` hands the cached instance to a group that wants to hold one. |
| **IndexedDbStorage** | `lichessTools-indexedDbStorage.js` | `LiChessTools.IndexedDbStorage` | IndexedDB backend keyed `dbName/storeName/itemName` (`getDbInfo` validates the shape and states `version: undefined`, the value `dbConnect` writes for `upgradeDbWithIndex` to read). `getItem`, `setItem`, `removeItem`, `clearStore`, `getAllItems`, `setItems`, `removeAllBy(key, fieldName, 'upperBound', threshold)` (creates the index through `upgradeDbWithIndex` the first time, the only supported method); every store open goes through `openStore(db, dbInfo, mode)` (`readonly` for `getItem`/`getAllItems`, `readwrite` for the writes); `dbConnect` (version check + `onupgradeneeded`, `dbInfo.upgrade?.()` hook, warns on `onversionchange`/`onblocked`), `actionPromise(res, closeAtEnd)` (promise wrapper that closes the db and warns on quota), `readCursor(request, db)` (the cursor walk behind `getAllItems`); `queueDb(dbInfo, work)` chains each db's tail on `emptyQueue` because only one connection lifecycle per `dbName` may be live at a time: concurrent opens on the same database block each other, and an upgrade blocks every other connection, so writes, reads and index upgrades must not interleave into blocked errors. |
| **APISemaphore** | `lichessTools-apiSemaphore.js` | `LiChessTools.APISemaphore` | Expiry locks in `localStorage`: `get(key)` → `{expiresAt, remainingTime}` or `null`; `tryCreateLock(key, ms)` guards against re-entry with `_inTryCreateLock`; `createLock(key, ms)`; `execute(fn, key, ms)` waits out an existing lock via `lt.timeout`, then retries after 100 ms. Instantiated by `Cache.init()`. |
| **MaxSizedMap** | `lichessTools-maxSizedMap.js` | `LiChessTools.MaxSizedMap` | `Map` subclass whose last constructor argument is `maxSize` (throws when absent); `set()` triggers `_halveSize()` (Fisher-Yates shuffle, then delete `floor((maxSize+1)/2)` keys) once `size >= maxSize`. Used by `Cache` (`size` option), by `lichessTools.js` for `fenToBoard` (10 000) and by `explorerEval` / `extraChart`. |
| **Translator** | `lichessTools-translator.js` | `LiChessTools.Translator` | `lt.intl` table with `en-US` (also variant names such as `kingOfTheHill`, `crazyhouse`) and `ro-RO` written inline, `defaultLanguage: 'en-US'`, and the `lichessTools: lt` back-reference. Runtime layers `'<lang>-crowdin'` are appended by `tools/crowdin` from `data/crowdin.json`, so 23 locales are actually live at runtime. API: `get lang` (falls back to `en-US` when neither `lang` nor `lang-crowdin` exists), `get isTranslated`, `get siteI18n` (debug diff of missing keys), `noarg(key)`, `plural(key, count, ...args)`, `pluralSame`, `list(str, args)`, `format(str, args)`, `vdom(key, ...args)` (returns DOM for translation keys that are markup). |
| **Location** | `lichessTools-location.js` | `LiChessTools.Location` | Wraps `lt.global.location`: getters `href`/`origin`/`hash`/`hostname`/`pathname`, ~34 page detectors (`isDevPage`, `isTvPage(strict)`, `isFriendsPage` vs `isFollowersPage` on `#followers`, `isFavoriteOpponentsPage`, `isBlockedPlayersPage`, `isForumListPage`, `isTeamPageOf`/`isTeamForumPageOf`/`isTeamPageFormOf`/`isAllTeamsListPage`, `isInboxPage`, `isProfileEdit`, `isProfilePageOf`, `isBlogViewPage`, `isBlogEdit`, `isBotsPage`, `isPuzzlePage`, `isPuzzleDashboardPage`, `isLearningPage`, `isAnalysisBoard`, `isStudyList`, `isTimelinePage`, `isBestTvPage`, ...), extractors (`getTvChannel`, `getUrlUser`, `getBlogId`, `getBlogPostInfo`, `getGamesSearchInfo`, `getUrlGameId` — validated against an `a.bookmark[href^="/bookmark/..."]`, `getPuzzleDashboardDays`, `getTeamInfo`) and actions `set(value)` (assigns `href`) / `reload()`. |
| **Service Worker** | `service_worker.js` | n/a (MV3 background) | `chrome.runtime.onMessage` dispatcher (`handleRequest`, replies `{result, uid}` for arrays or `{...response, uid}` otherwise, errors as `{err}`), handlers keyed by message type: `disconnect`, `sceneChange`, `getScenes` (OBS via `obs-websocket.js`), `pasteBuffer` (one upload per backend in `uploadProviders` for imgur/imgbb/lichess, walked through `hostingChain` from `globalThis.hostingService`, default `imgur`, the default rotates only once the whole chain is exhausted and the thrown error lists every backend), `deleteImage`, `getFile`, `fetchText`, `getVersion`, `getChromeUrl`, `getDataUrl` (blob → data URL, `useProxy` prefixes `https://proxy.site/proxy/`), `getHeadData` (returns url/status/headers incl. content-type, etag, cache-control, server), `openWindow` (800×600 popup centred against `chrome.windows.getCurrent`). |

## Chess-metrics library (the `lichessTools-chessMetrics-*.js` files, now under `scripts/chessMetrics/`)

All are chess-logic helpers independent of the DOM; they take chessops boards/setups (`tools/chessops` sets
`LiChessTools.chessopsModule`, and each class reads it through a `get co()` returning `LiChessTools.chessopsModule
|| null`, so they degrade to `null`/no-op when chessops is disabled). Loaded in dependency order in manifest block
1. In the table below each file is named by its suffix: `Material.js` means `scripts/chessMetrics/lichessTools-chessMetrics-Material.js`.

The table covers the consumed modules. Five more live in the same folder, registered in manifest block 1 but not
hooked into any tool yet (the chess-coach port): `PositionFacts.js`, `TacticMotifs.js`, `LineDiff.js`,
`NullMoveThreat.js`, `PieceRole.js`; they are exercised only by `test/motifsAndLineDiff.check.js` and
`test/threatAndRole.check.js`. Also on that folder's disk but absent from manifest block 1 (never loaded):
`AggressivenessEvaluator.js`.

| File | Exposes | What it provides | Consumed by |
|---|---|---|---|
| `Material.js` | `LiChessTools.Material` | Value tables (`VALUE` piece units pawn=1, `ATTACKER_VALUE` with king 2.5 so a king capture is cheap, `VALUE_CP` centipawns b=310, `ROLE_LETTER`, `LETTER_TO_ROLE`) plus `letterOf(piece)`, `count(board)`, `value(board,color,table)`, `difference(fen,roles)` (string-FEN surplus per role and the net balance of both sides, `null` when the board field is not eight full ranks) and `simpleMaterial(fen,isTotal,side)` (string-FEN fast path). | `chatForumBlogs`, `extraChart`, `showKmaps`, `puzzleOptions`, and everything routing through `ChessMetrics` |
| `Scoring.js` | `LiChessTools.Scoring` | `normalize(score,min,max)` → [-1,1], `sigmoid(x)`, `centipawnsToWinPercentage(cp)` with the Lichess curve k = 0.00368208 (chart/sound tools deliberately use k = 0.004), `winDeltaToAccuracy(expected,played)` (exact fitted constants, +1 uncertainty bonus, clamped 0..100, non-losing moves exactly 100), `wdlToSharpness(w,d,l)`, `ramp(x,zero,full)`, `tapered(mg,eg,phase)`. | `extraChart`, mostly through `ChessMetrics` |
| `MoveGen.js` | `LiChessTools.MoveGen` | the single attack/move generator: `square(x,y)`, `boardFromFen(fen,co)` / `positionFromFen(fen,co)` (each retries once through `fixFen`), `fixFen(fen)` (documented normalization: rank-1/8 pawns promoted to queens, exactly one non-adjacent king per side, castling rights kept only while king and corner rook are home, en-passant kept only when reachable, counters clamped; `null` for boards it cannot read), `attacks(board,sq)`, `controlMap(board,color)`, `legalMoves`. | analysisContextActions, calculationTrainer, explorerChessagine, explorerEval, explorerGambits, genLineCommand, oneClickMove, pieceValueCommand, showOpponentMoves, skipMoveCommand |
| `FenDistance.js` | `LiChessTools.FenDistance` | approximate ply distance between two positions (issue #1393): 64×64 knight-distance table `KN` built once per load (`Uint8Array(4096)`), per-side piece lists as typed arrays, one Hungarian assignment per side minimizing plies first then pawn file shifts (each implying a capture, packed as `moves * SHIFT_BASE + shifts`), sanity checks on castling rights; `positionDistance(posA,posB,opts)` / `fenDistance(fenA,fenB,opts)` → plies or `Infinity`. **No consumer yet** — landed 30 Oct and only exercised by `test/fenDistance.check.js`. | none (staged) |
| `PawnStructure.js` | `LiChessTools.PawnStructure` | pawn skeleton (`getPawnSkeleton`: best pawn per file, `led` files, `islands`, queen/king-side counts), `getStructure` key, `keySimilarity` (memoized) + `keySimilarityDirect`, `getOpposingStructure`, `getWeakSquares`, `getPawns`, `getPawnBreaks`, plus the king-safety helpers used by K-MAPS (`getPawnShield`, `getOpenFilesNearKing`, `getEnemyThreats`, `getKingHoles`, `canEverBeAttackedByPawn`) and predicates (`isOpenFile`, `isPassed`, `isDoubled`, `isBackward`). | analysisContextActions, pgnEditor, searchMovesCommand, showPawnStructure |
| `ChessMetrics.js` | `LiChessTools.ChessMetrics` | the hub used by most tools: `pieceMaterial`, `ROLE_LETTERS`, `LETTER_TO_ROLE`, `chessops` getter, `_square`/`_pieceChar`/`_boardFen`, `occupiedSquares(board)` → `{x,y,ch}`, `getCentipawnOnlyValue`, `centipawnsToWinPercentage`, `winDeltaToAccuracy`, `wdlToSharpness`, `isSanMate(san)`, `isSanCheck(san)`, `isStartFen(fen)`, `mirrorFen(fen)`, `simpleMaterial`, `onBoard`, `pieceTension`, memoized `tension`/`getAllCapturingMoves`/`materialWon`/`maxMaterialWon`, `getGamePhase`, `getStructure`, `range`, `getWeakSquares`, `getPawns`, `getPawnBreaks`, `getEuweKramer`. | additionalGlyphs, analysisContextActions, betterBestArrow, calculationTrainer, cevalLineOptions, enhancedPgnImport, explorerEval, explorerPractice, exportPgn, extraChart, genLineCommand, linkToAnalysis, mirrorBoard, moveAssistant, pgnEditor, pieceValueCommand, puzzleIndex, readGameCommand, searchMovesCommand, showOpening, showPawnStructure, stickyAnalysis |
| `EuweKramer.js` | `LiChessTools.EuweKramer` | pawn-formation taxonomy from *The Middlegame* (Euwe & Kramer) — `TAXONOMY` A.1…F.8 with name and category (Symmetrical / Positional advantage / Extra central pawns / Closed / Open / Half-open formations) and `classify` (structural, pawns only; mobile-vs-latent and some E/F boundaries approximated and flagged best-effort). | showPawnStructure, analysisContextActions (via `ChessMetrics.getEuweKramer`) |
| `BrilliantMoveAnalyzer.js` | `LiChessTools.BrilliantMoveAnalyzer` | scores one move over 17 principles (`bestMove`, `notAlreadyWinning`, `soundAfter`, `sacrifice`, `heavySacrifice`, `compensation`, `regainsMaterial`, `lastingSacrifice`, `surprise`, `quietMove`, `onlyMove`, `independence`, `matingAttack`, `attackerValue`, `checkOffer`, `comeback`, `savesDraw`), each returning `{value: 0..1 | null, raw}`; `principles()`/`details()` batch them, `computeBrilliance(weights, interval, required)` is the weighted average checked against an interval, the per-type helpers are `computeBrillianceSacrifice/Mating/Combination/Positional/Quiet()` (each delegates to `_computeType(name)`), and `computeUberBrilliance()` returns `{score: 0..100, isBrilliant: score >= 70, type, label, interestingScore/isInteresting with relaxed intervals, byType, disqualified}`. Constructor takes `{fen, san, evalBefore, evalAfter, multiPv, evalTwoBefore, book}`. | analysisContextActions, explorerEval, extraChart |
| `ChessKmapsEvaluator.js` | `LiChessTools.ChessKmapsEvaluator` | the K-MAPS heuristic with the whole `WEIGHTS` table exposed (kingSafety: pawnShield 2 / openFiles -1.5 / threats -1 / holes -0.5, range [-15,15]; material: bishopPair 0.3 / rookPenalty -0.2, range [-10,10]; activity, pawns and space with their own weights and ranges). The activity axis is built by `evaluateMobility`/`evaluateOpenFiles`/`evaluateOutposts`/`evaluateCentralControl`/`evaluateDiagonals`/`evaluateThreats`, each returning a per-side pair that `evaluatePieceActivity` sums; `getAttackMoves(sq, piece, control)` is the shared pawn-or-piece move source used by central control, threats, space and `canBeCaptured`. Parses the FEN through `MoveGen.boardFromFen`, memoizes pseudo-legal moves through `Cache.memoize` keyed `piece.role + sq`. | showKmaps, analysisContextActions |
| `ChessActivityEvaluator.js` | `LiChessTools.ChessActivityEvaluator` | per-piece activity: base mobility (pawn 3, knight 8, bishop 13, rook 14, queen 27, king 8), constants `SECONDARY = 0.2`, `CONTROLLED_BY_OPPONENT = 0.1`, `FREE = 1`; `generateMoves(sq)` (attacks minus friendly, plus the quiet pawn push), `computeControlMap()`, `evaluatePieceActivity(sq, controlMap)`, `evaluateAll()`. | moveAssistant |
| `CoordinationCalculator.js` | `LiChessTools.CoordinationCalculator` | how well friendly pieces defend each other: `MOVE_CAP = 3` (beyond that the cost is `ISOLATED_PENALTY = 5`), `COORD_MAX = 50` (the clamp one side's value gets in `getCoordination`); `movementTargets`, `bfsDistances`, `detectMutualOrReachableDefense`, `computeConnectivityScoreCapped(fen)`, `computeSideScoreCapped(board, pieces, control, color)`, `getCoordination(fen)` -> white-minus-black, doubled; board parse memoized through `Cache.memoize`. | analysisContextActions, extraChart |
| `ChessPositionValuator.js` | `LiChessTools.ChessPositionValuator` | positional valuation ported from Raccoon (Michael Edegware, GPL v3) onto chessops: middlegame/endgame piece values (pawn 128/213 … queen 2538/1380), 64-entry piece-square tables per piece (middlegame + endgame), `MOBILITY_BONUS[phase][piece][count]`, Stockfish-style material imbalance (`QO`/`QT`), isolated/backward/double/unopposed/lever pawn bonuses, outpost tables, `evaluate(fen)`. | extraChart |
| `PositionDifficultyEvaluator.js` | `LiChessTools.PositionDifficultyEvaluator` | the paper *Quantifying Depth and Complexity of Thinking and Knowledge* (Tamal T. Biswas & Kenneth W. Regan, ICGA Journal 31(1) 2015) as followed by the Chess Engine Lab post *Calculating the Difficulty of a Position using Stockfish*: `mu(a,b) = (a-b)/(a²+b²)`, `normMu`, `kendallTau(x,y)`, `delta(v,best,a=1)` (integral of `dx/(1+a|x|)`), `deltaList`, `nu`, `swing`, `evaluate`. Input is the engine score of each best move at each depth, mate scores already converted by `ChessMetrics.getCentipawnOnlyValue`. | analysisContextActions, cevalLineOptions |

### Additions of this pass (XPGN parity work, verified by `test/xpgnMetrics.check.js`)

- `Material.js`: `boardCounts(fen)` (the board field as a `W`/`B` letter count map, `null`
  for a malformed one), `xpgnCounts(fen,color)` (piece counts in the XPGN array order
  [queens,rooks,bishops,knights,pawns]), `xpgnBalance(fen)` (material on `XPGN_VALUE_CP`,
  whose minors are 330/320 rather than our 310/300), `compositionDistance(fen)` (Manhattan
  distance of the two piece-count vectors, their total, and their total/16 normalisation),
  `phaseRemaining(fen)` (the continuous 0..1 non-pawn material ratio, which is the dial
  `ChessMetrics.getGamePhase` only answers categorically) and `discrepancy(fen,cpWhitePov)`
  (the centipawn gap of an engine score over that material, plus its saturating form).
- `Scoring.js`: `MATE_CP` as the one mate constant, `mateCp(moves)` for our convention
  (hundred centipawns per move, what `getCentipawnOnlyValue` emits) and `xpgnMateCp(moves)`
  for theirs (python-chess `Mate(n).score(mate_score=10000)` keeps the UCI move distance),
  `regretActivity(winPct)` (the `1-exp(-regret/10)` curve) and `normalizedGap(cp)`
  (`1-exp(-|cp|/400)`, the saturating magnitude used for colouring and hotspots).
- `PawnStructure.js`: `getNearPieces(board,kingIdx,isWhite)` (the king's 5x5 neighbourhood
  counted per enemy type, kings excluded, in XPGN's array order) and `kingSafety(board,color,phase)`
  returning `{rank,shield,open,near,holes,threats,attackWeight,enemyPiecesNear,march,exposure,
  dangerXpgn,danger}`. `dangerXpgn` is their phase-damped number; `danger` adds our exposure
  term (uncovered holes, pawn-less files, and a king that has marched past its fourth rank), so
  a marooned king in a queen ending reads dangerous with nothing within two squares. A missing
  king answers `null` rather than the silent zero of `evaluateKingSafety`.
- `BlunderActivity.js` (`LiChessTools.BlunderActivity`): `classify(winPctRegret,params)`,
  `activity(winPctRegret)` and `analyze(entries,params)` over `[{side:'w'|'b',winPctRegret}]`
  in ply order, returning one entry per ply with the sliding `blunderAnalysis` block their
  reader names (classification, overall and per-side activity means over the last
  `windowPlies` moves, and the window's own counts). XPGN's `blunder_analysis.py` imports
  thresholds its config never defines, so the cut-offs are `DEFAULTS` (5/10/20 win points,
  the spacing `extraChart` marks at) and accuracy comes from `Scoring.winDeltaToAccuracy`.
- `XpgnTranslator.js` (`LiChessTools.XpgnTranslator`): the v2 payload builder - `gameFacts(fen)`
  (turn / check / gameOver / checkmate from chessops, so `check` is a boolean rather than a
  SAN sniff), `scoreOf(info,whiteToMove)` and `stmCp(info)` (our side-to-move info line in
  their scale and point of view), `terminalScore(whiteToMove,checkmate)` (their finished
  position branch, which takes no engine call), `kingFacts(fen,color)` (their four king
  fields projected out of `kingSafety`), `uciOf(move)` (their uci string from a chessops
  Move), `firstUci(info)` (the head of an engine pv, array or spaced string), then
  `ply(fen,engine,move)`, `game(headers,plies)`, `collection(source,games,engineName)`
  and `serialize(collection)`. Key names, insertion order and the mate scale follow their
  emitter; the payload is written without spaces like their `json.dump`.
- `ChessMetrics.js`: `isCheck(node)` / `isMate(node)` answer from the position when a FEN is on
  the node (chessops `isCheck` / `isCheckmate`) and fall back to the SAN sniff otherwise; the sniff
  alone misses a mating check, whose SAN ends `#` and not `+`, and answers false for variant SANs.
  `moverSign(prevNode)` and `getNodeWinPctLoss(node, prevNode)` give the documented per-move regret
  in win-percent points (mover's point of view, floored at 0) read from `node.ceval || node.eval`,
  the number `tools/additionalGlyphs` marks a miss on and `tools/extraChart` classifies at 20/10/5.
- `PositionDifficultyEvaluator.js`: `evaluate(series)` also returns `shallowGap`
  `{depthFrom,depthTo,bestCpFrom,bestCpTo,rawCp,dampedCp}` - XPGN's proxy for how unsettled the
  evaluation was, from the depth series it already reads at no extra engine cost: `rawCp` is the
  change of the best line between the shallowest and deepest depth searched, floored at 0, and
  `dampedCp` the move-wise version weighed by the paper's `nu` rather than a raw difference. The
  emitter's restricted-search twin is its `shallowRegretCp` field.

## Driving `BrilliantMoveAnalyzer` from a test harness (verified 14 Nov 2026)

Verified while writing `test/brilliancyNd3compare.check.js` and `test/brilliancyNxd2compare.check.js`,
which cross-check ours against the external detector in `C:/Users/Costi/Downloads/Lichess/lichess-brilliant-move`.

- The namespace has to be seeded by hand before the analyzer loads: `global.LiChessTools = {}`, import
  `tools/chessops/chessops.bundle.mjs` (`co`), set `LiChessTools.chessopsModule = co`, set
  `LiChessTools.MoveGen.co = co` after loading `MoveGen`, stub `LiChessTools.Cache = { memoize }`,
  then load in order `Scoring`, `Material`, `MoveGen`, `maxSizedMap`, analyzer last. Every harness
  repeats those lines; forgetting `MoveGen.co` or `Cache` throws deep inside the principle calls.
- Constructor input is `{ fen, san, evalBefore, evalAfter, evalTwoBefore, multiPv, book }`. Evals are
  Lichess-style and from white's point of view, and they must be objects: `{ cp: -448 }` or `{ mate: 5 }`.
  `this._pov` throws `... must be { cp } or { mate }` for a bare number, which is the usual first failure
  when a harness feeds `evalCp` straight through.
- `evalTwoBefore` names the position `options.twoBeforePlies` (default 2) plies before the move, so with
  a ply-indexed array (`ply 0` = first white move) it is `plies[ply - 3].evalCp`; only the parity of that
  distance is used, so an off-by-one ply flips the sign of everything it feeds.
- `computeUberBrilliance()` returns `{ score, threshold, isBrilliant, type, label, inInterval, byType,
  disqualified, interestingScore, isInteresting, interestingLabel, interestingType, inInterestingInterval,
  interestingVetoes }`;
  `byType[name]` is `{ score, fit, ifit, inInterval, inInterestingInterval, applicable, missing, priority,
  values }`, where `fit` is the score mapped through `_fit` (baseline 0, `interval[0]` -> `uberThreshold`,
  `interval[1]` -> 100); `score` is the best `fit` rounded to 0.1 and zeroed by any disqualifier, while
  `interestingScore` is only zeroed by a hard veto.
- Read the axes with `principles()` (name -> value, `null` means "not applicable") and `details()`
  (name -> `{ value, raw }`); the `raw` blocks hold the numbers worth asserting: `bestMove.raw.winPctLoss`
  in win-points, `notAlreadyWinning.raw.winPctBefore`, `soundAfter.raw.winPctAfter`, `surprise.raw.regret`
  and `surprise.raw.onAttacked`, `attackerValue.raw.cheapestAttacker`, `quietMove.raw.capture`.
- Instance-only accessors (no static fallback after the collapse): `_mat()`, `_offers()`, `_target()`,
  `_recovery()`, `_computeType(name)`, `necessaryPrinciples(type)`. `_mat()` is
  `{ before, now, oppGain, afterExchange, sacrifice }` in pawn units from the mover's view with
  `afterExchange = now - oppGain` and `sacrifice = before - afterExchange`; `_offers()` lists the
  opponent's captures resolved through quiescence as `{ to, victim, attacker, net, withCheck }` (index
  into `_target().squares` is the same square), `_target()` is the best of them `{ victim, worth, squares }`.
- The signs that bite: a move that captures makes `now` jump up, so `sacrifice` goes negative and
  `sacrifice()` clamps to 0; `independence` is 0 when a victim exists and the net is not a real
  sac (`evenTrade = !!victim && this._mat().sacrifice <= 0`); `quietMove` is 0 on captures and
  checks. `_essentialZero(weights, lo, values)` (inside `_fit`) forces a type's fit to 0 outright
  when one of its essential principles is a hard 0, and `sacrifice` is essential in every brilliant
  type (`necessaryPrinciples('sacrifice')` returns it), so gaining captures collapse to 0 across all
  types - that is what makes a rook-taking move score 0 while an exchange sacrifice scores high.
- `BrilliantMoveAnalyzer.TYPES[name]` is data (`{ weights, interval, label, requires, priority }`), no
  methods on it. The essential test is the static `BrilliantMoveAnalyzer._essentialPrinciples(weights,
  interval)` and it returns an ARRAY of principle names whose normalized weight exceeds
  `1 - interval[0]`, not flags. Knobs live in `DEFAULTS` (`qsDepth 8`, `qsNodes 2000`, `bestMoveFullLoss
  1`, `bestMoveZeroLoss 6`, `winningFull 80`, `winningZero 97`, `worseZero 35`, `worseFull 48`,
  `sacrificeZero 1`, `sacrificeFull 2`, `surpriseFull 4`, `onlyMoveFullGap 20`, `mateFull 6`, `mateZero
  14`, `comebackBelow 45`, `drawLostZero 40`, `drawLostFull 15`, `drawLow 35`, `drawHigh 65`,
  `uberThreshold 70`, `twoBeforePlies 2`) and are merged per instance through `options.types`.
- chessops facts that the bundle does not match notes on: a `Position` has no `.fen()`; build a root with
  `co.Chess.fromSetup(co.fen.parseFen(fen).unwrap()).unwrap()` (`co.Chess.initial` is not exported by this
  bundle), copy with `pos.clone()` and mutate by `pos.play(m)`, and translate squares with
  `co.makeSquare(index)` where `a1 = 0` and `index = file + 8 * rank` (so `d3` = 19, `e4` = 28).
- To run the external detector beside it: `chess_lib.js` in that folder is 6 lines with minified chess.js
  on line 3, so set `global.window = global` before `new Function(libSrc)()`, then copy
  `global.ChessLib = global.window.ChessLib` before loading `brilliant_detector.js`, whose
  `window.BrilliantDetector = ...` then lands on the node global. That chess.js gives verbose moves no
  `uci` field, so build `mr.from + mr.to + (mr.promotion || '')` - feeding `mr.uci` into their exported
  `isMoveBrilliant(fen, uci, cpBefore, cpAfter, variant, { generous })` throws on `moveUci.substring`.
  Their `analyzeGame(pgn)` reads only `{ [%eval 0.15] }` comments, so a PGN written in Lichess's own
  `{ (0.19 -> -4.48) Blunder. ... }` annotation form yields no evals and returns `[]` for the whole game;
  the eval-bearing form comes from `/game/export/{id}?evals=1`. Replay their literate SANs with
  `board.move(san, { sloppy: true })`, and note their `parseEvalToCp` turns `#n` into about `+-100000` cp.
- Scratch probes belong in `test/_tmp_*.check.js` (gitignored, delete once done); shipped checks are
  `test/<name>.check.js` run as `node test/<name>.check.js` and end with `done()`, which exits with the
  failure count.

## Brilliancy shapes and the interesting-only tier (verified 14 Nov 2026)

Grown over the analyzer described above; measured against the two cross-checked games
(`test/brilliancyNd3compare.check.js`, `test/brilliancyNxd2compare.check.js`) and
pinned by `test/brilliancyInterestingShapes.check.js`.

- Six axes joined `PRINCIPLES`, all reportable through `details()`: `initiatedExchange`
  (prey the move itself puts at stake; `null` when nothing is takeable or when the move
  gains material - then `raw.gained`; `0` with `raw.preExistingPrey` when the prey was
  hanging already), `stalemateTrap` (`raw.trapReplies`, `raw.acceptedOn`, `raw.avoided`),
  `underPromotion` (`raw.mateOnly`, `raw.avoidsStalemate`, `raw.queenMated`), `tempo`
  (capture material the reply wins, before minus after, `raw.delta`), `controlSquare`
  (squares attacked before and after, `raw.delta`), `voluntaryChoice` (an alternative
  leaves nothing takeable, `raw.safeAlternatives`).
- Support accessors next to them: `_exchange()` = `{ net, stake, created, preExisting,
  accepted }` with no engine line, `_alternatives()` = the queen-promotion outcome or
  `null`, `_threats(pos, color)` = `{ sq, victim, attacker, cheapest }` (`_threatened()`
  now maps it to squares), `_threatNet()`, `_control()`, `_preExistingMate()`.
- Promotions are priced as `VALUE[promotion] - 1` in `_qs()` and `_mat()` instead of a
  hard 8, so a knight promotion is no longer read as a seven-pawn sacrifice.
- `TYPES` grew `trap` and `underpromo` (brilliant, `interval [0.9, 1]`, priority 0 so
  they never shadow a labelled type) and four `interestingOnly: true` types (`offer`,
  `gambit`, `trapish`, `promo`, `interval [0.875, 1]`). The uber pass forces `fit: 0`
  and `inInterval: false` for flagged types, so the brilliant half never reads them.
- Every interesting-only type keeps a shape principle essential in the interesting
  pass, i.e. `_essentialPrinciples(weights, [interval[0] * 0.8, 1])` is non-empty and
  names that principle. Without it `offer` and `gambit` fire on about a third of the
  plies of a normal game (measured 14/65 and 27/81 before tightening); the essentials
  bring that to 5/65 and 2/81.
- `disqualifiers()` changed too: the promotion veto now spares a decisive underpromotion,
  and a mate in one that already existed plus dead drawn material (`isInsufficientMaterial`)
  joined the vetoes. The list is now split: `hardVetoes()` rules both tiers out.
  `brilliancyVetoes()` (opening book, a mate that already existed) rules brilliancy out alone, so
  theory moves and moves in a decided game can still be interesting; the uber result reports the
  hard kind in `interestingVetoes`.
- Seven principles declare `{ brilliantOnly: true }` at their own `_r(...)` return (`bestMove`,
  `soundAfter`, `compensation`, `regainsMaterial`, `lastingSacrifice`, `onlyMove`, `comeback`): they
  read the engine line for the mover, so the interesting average leaves their weights out;
  `principleFlags()` exposes the map.
- The brilliant tier reads the engine line, so its verdict is only as good as the eval pair fed
  in: PGN `[%eval]` comments can lag the analysis record, and the same move flips tier. Measured
  on 15...Nxc3 (0-based ply 29) with the analysis cp -422 before the move against the PGN -242
  after: `compensation` reads 0.1 and `notAlreadyWinning` 0.85 (win% 82.5), so `sacrifice` fits
  59.5 and the ply is interesting only (interestingScore 81.7); with the shallower PGN pair
  (-239/-242) compensation read 1 and the fit 78.4, i.e. brilliant. 11...Na4 and 17...Be6 stay
  brilliant either way (their eval improved, win% before 68.2/70.5), so the whole game goes from
  3 brilliant / 2 interesting to 2 / 3. A `multiPv` line of a single move leaves
  `regainsMaterial`/`lastingSacrifice` null: `_pv()` wants a principal line longer than one move.

- Measured verdicts: the Nd3 ply (a level exchange that creates the prey) is interesting
  through `offer` and no brilliant type fits (uber score 0, interestingScore 93.8); Nxd2
  stays out of both tiers because the move gains (`initiatedExchange` null, `raw.gained`
  1) and the queen their badge is built on was takeable before the move
  (`_exchange().preExisting`). Whole-game counts moved to 1 brilliant / 5 interesting in
  the Nd3 game and 0 / 2 in the Nxd2 game; their detector still claims 2 and 1.
- Measured recall: a composed board whose knight promotion mates while the queen
  promotion only checks becomes brilliant through `underpromo` (uber 70.6), and composed
  stalemate traps put `trap` in interval (score 0.952); a trap whose prey was hanging
  before the move stays interesting-only (`trapish`, and `initiatedExchange` reports 0).
- Cost: the six axes add 0.04 ms per position on top of 4.65 ms measured over 146 plies
  repeated 5 times, so the explorerEval `brilliancyBudget` of 50 ms is unaffected.


## Entry points, polyfills and vendored files

- `lichessTools-init.js` — instantiates the singleton (`new LiChessTools(window, cash)`), then `loadTool()` 179 times (177 active, `InterceptTimeouts` and `FixChessvision` commented out), then `lichessTools.init()`. The order is the dependency order: emitters and fixes first (`PageInitData`, `Crowdin`, `FontIcons`, `EmitCeval`, `EmitRedraw`, `EmitContentLoaded`, `SoundOptions`, `MuteOwnMoves`, `AddNotifications`, `Dialog`, `DailyQuote`, `Feedback`, `EmitEsmLoaded`, `InterceptEventHandlers`, `FixAbortController`, `FixSnabdom`, `FixChessgroundResize`, `FixWakeLock`, `EmitChapterChange`, `EmitCommentChange`, `EmitPuzzleChange`, ...), library tools (`ChessOps`, `D3`, `NoUiSlider`, `Stockfish`), then feature tools, then command tools, finally `Preferences`, `KeyShortcuts`, `KeyboardHelp`.
- `lichessTools-start.js` — `document_end` entry: polls until `window.site?.info` exists, then `lichessTools.start(window.site)` 100 ms later. This is where tools get the Lichess page objects.
- `dragDropTouch.js` — exposes `LiChessTools.enableMobileDragAndDrop`, a wrapper around Microsoft's DragDropTouch singleton (`_ISPRESSHOLDMODE = false`, `_PRESSHOLDAWAIT = 400`, `_PRESSHOLDMARGIN = 25`, `_PRESSHOLDTHRESHOLD = 0`, `_CTXMENU = 900`). Only caller: `tools/resizeExplorer`.
- `zip.js` — `LiChessTools.zip(text)` / `LiChessTools.unzip(text)`; an LZ-string-style codec (Pieroxy, WTFPL) used by `Storage` for values above the zip threshold, marked by the `LTPK` prefix.
- `URLpolyfill.js` — polyfills `URL.canParse` and `URL.parse` on browsers that lack them.
- `obs-websocket.js` — minified obs-websocket client (JSON protocol class); used only by `service_worker.js` through `importScripts`.
- `popup.js` — the browser-action popup page script (`popup.html` line 89): sets `#mainTitle` `title` to the manifest description and its text to manifest name + version; on `window.chrome`, registers `chrome.runtime.requestUpdateCheck` and, when an update is available, marks `div.link a.update` with class `needsIt` and intercepts its click to open `chrome://extensions`; points `div.link a.rate` at the Firefox add-on page when `window.browser` is set, otherwise the Chrome Web Store URL.

## Cross-cutting notes

- `scripts/lichessTools.js` (66 KB, 2 029 lines) is deliberately **not** documented here — see the root [`context.md`](../context.md).
- Namespace seeding happens in `lichessTools-toolBase.js`, which is why it must load before any `tools/*.js`; it defines `LiChessTools.Tools = { ToolBase, PageToolBase }` and assigns `window.LiChessTools`.
- `Comm.getData('x.json')` prefixes `data/`, so these files are read through the `getFile` handler — either the isolated-world `handleLocally` in `lichessTools-comm-proxy.js` (`fetch(chrome.runtime.getURL('data/x.json'))`) or the same handler in the service worker. Results are memoized in `Comm._files`. See `data/context.md` for the contents of that folder.
- `APISemaphore` and `IndexedDbStorage` have no tool-level consumers: `Cache.init()` builds an `APISemaphore` and `Storage.getStore` builds an `IndexedDbStorage`. `FenDistance` currently has no consumer at all — it is staged for the position-info metrics work (issue #1393) and exercised only by `test/fenDistance.check.js`.
- Scratch harnesses for these scripts live in `test/` (`fenDistance.check.js`, `zipcheck.check.mjs`, `localDatabase.check.js`, `turnApi.check.mjs`, `_tmp_manifestcheck.js`, ...), run with `node test/<file>`; `test/` is gitignored, and `build.bat` skips both `test/` and any file named `context.md` when zipping the store packages.
- Bug-hunt packets and reports under `.cline/bughunt/` quote these files with line-numbered source; treat them as historical evidence, not current state.

> Back to the [root `context.md`](../context.md) for the project overview, and to [`data/context.md`](../data/context.md) for the datasets these scripts read.
