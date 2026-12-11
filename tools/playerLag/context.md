# Player Lag Tool

## Purpose

Shows player lag indicators (ping/latency) on user links in the playing round page. Options: bars (4-level signal bars), chart (lag+latency history canvas). Requires logged-in user. Fetches opponent lag via lt.api.user.getUserStatus (API /api/users/status?ids= with withSignal) through the 5s cache. Two further opt-ins keep the lag indicator and lichess's own online status dot visible in Zen mode, where the player row is otherwise hidden.

## Functionality

- **playerLag preference**: single type with values `none`, `bars`, `chart`. Default: `none`. offValue: `none`. needsLogin: true.
- **playerLagInZen preference**: single type with values `false`, `true`. Default: `false`. needsLogin: true. author: Mitchellpkt.
- **playerOnlineInZen preference**: single type with values `false`, `true`. Default: `false`. author: Mitchellpkt.
- **opponentLagFrequency**: 5000ms — cache expiry for opponent lag data (API calls are heavy on server).

- **onLag(lag)**: Sets _lag value, refreshPlayers().
- **onLatency(latency)**: Sets _latency value.
- **isZenPlayerLink(ev)**: True when body is `.zen` and `$(ev.target).closest('.round__app .ruser a.user-link')` matches; the two guards below share it.
- **onZenLinkClick(ev)**: Capture-phase handler for `click` and `auxclick` on the document. Returns unless isZenPlayerLink(ev), then calls preventDefault. The kept bars and chart live inside the link to the player's profile, so without it a click or middle click would open the opponent's profile. Keys that activate a focused link dispatch `click`, so Enter is covered by the same guard; right-click → open in new tab is deliberately left alone.
- **onZenLinkHover(ev)**: Capture-phase handler for `mouseover` and `mouseenter` on the document. Returns unless isZenPlayerLink(ev), then calls stopPropagation. Lichess sets up its user info box on a `.ulpt` link when a body `mouseover` first targets it, then opens it on the link's `mouseenter`; the kept indicator sits inside that link, so stopping both events covers the first hover and every later one. The ping/latency tooltip is a `title` attribute and the chart zoom is CSS `:hover`, so both still work.
- **getLag(username)**: Fetches opponent lag via lt.api.user.getUserStatus([username], withSignal=true):
  - Cache lookup if item exists and Date.now()-item.time <= opponentLagFrequency → returns cached value
  - Otherwise: returns null when the status response has no entry (deleted or hidden user, no such id), and that null is not cached
  - Otherwise: reads data[0].signal as the lagRating index, and maps it to the lag values [750,500,300,150,75] (index 0 = worst signal = 750ms, index 4 = best = 75ms)
  - Creates cache entry {time:Date.now(),value:lag}, sets in _lagCache Map, and returns lag
  - A present entry whose `signal` is missing or outside 0..4 maps to `undefined`, which is cached and reaches the renderers - the null guard above does not catch it

- **refreshPlayers()**: Only if document not hidden and body is `.playing`:
  - For each user-link in `round__app .ruser-top a.user-link` or `ruser-bottom`: reads hrefUserId through `lt.userIdFromLink(e)` (the shared link-to-id reader in `LiChessTools`: `/\/([^\/\?]*?)$/.exec(href)?.[1]` lowercased, so the optional chain skips an href whose last slash segment carries a `?` instead of throwing)
  - If isPlayer (hrefUserId equals userId, both lowercased): uses _lag; else: awaits getLag(hrefUserId), skipped when opponentLagFrequency is unset or the parent already holds a `good`/`bad` element
  - Returns early for the row when lag === null (strict compare, so a lag of 0 still renders the no-lag look)
  - Calls refreshLagChart when options.chart, then refreshLagBars when options.bars

- **refreshLagBars(container, lag, latency)**: Creates `<signal><i></i><i></i><i></i><i></i></signal>` with class `lichessTools-playerLag` inside the link when it has no descendant `signal`, else reuses that one. Hides the sibling `signal` elements (lichess's own bars) with cash `hide()`; cash caches the original display in `___cd` and `show()` would restore it, but nothing calls it yet, so a hidden native bar stays hidden until the page reloads. Calculates lagRating: 0 for falsy lag (no lag - all four bars lit, the intended best look), 4 under 150ms, 3 under 300ms, 2 under 500ms, 1 at 500ms or more. Drops q0..q4 then adds q{lagRating}, and sets title "LiChess Tools - ping %1ms/latency %2ms" with rounded values.
- **refreshLagChart(container, lag, latency)**: Creates `<canvas class="lichessTools-playerLag"` if not exists; stores chart {lag[],latency[]} on canvas[0]. Title same as bars. Converts lag via Math.round(Math.log(lag+1)/7*50), latency same formula. Pushes to chart arrays (truncates >100). Draws chart via drawChart().

- **drawChart(canvas, chart)**: Sets canvas width=chart.lag.length, height=50. ctx fills #A0A0A030 rectangle. Green (#008000) stroke for lag line (y = 50 - chart.lag[i]). Red (#A02020) stroke for latency line.

## Events

- On `lag` socket event → onLag
- On `mlat` socket event → onLatency
- Subscribes to move latency via lt.uiApi.socket.subscribeToMoveLatency()
- On every start() pass (options re-apply): events.off('lag')/events.off('mlat') first, then re-`on` only when bars or chart is set; the tool's own `.lichessTools-playerLag` nodes under the user links are removed, while native `signal` siblings it had hidden are not shown again
- The document `click`/`auxclick` (onZenLinkClick) and `mouseover`/`mouseenter` (onZenLinkHover) listeners are removed on every start() pass and re-added only while `playerLagInZen` is on, with the same handler reference so the removal matches. They exist because the kept lag indicator sits inside the profile link; with only `playerOnlineInZen` that link is not displayed at all, so no handler is registered

## Zen Mode

Zen hides the whole player row (lichess's `%zen` extends `display: none` over `.ruser`); `playerLagInZen` and `playerOnlineInZen` decide what the tool keeps visible there. Neither writes `playerLag`, so that setting still governs which indicator, if any, exists to keep.

`start()` toggles `lichessTools-playerLagInZen` and `lichessTools-playerOnlineInZen` on the body, both before the not-logged-in return, so the online toggle works signed out. The stylesheet's Zen block, keyed off `body.zenable.zen` plus those classes:

- Re-shows `.ruser` only when it holds something kept: always under the online class, and under the lag class only when the row has a `.lichessTools-playerLag` descendant (`:has`), so a row with nothing to keep stays hidden.
- Hides everything else in the row — title, flair, rating, rating change, engine warning and lichess's own `signal` — and hides the status dot or the link entirely when the matching toggle is off. The status icon is matched by its `.line` class alone, so a change of tag in lichess's markup cannot hide it; the child combinator keeps that to the row's own icon.
- Restates a patron's status icon as a non-patron's: lila draws `.line.patron` as wings in the patron's colour, so under the online Zen class the kept icon gets the plain dot as a literal `\E06D` (offline) or `\E06B` (online) glyph, the generic `--c-good` (online) or `--c-font` colour, the non-patron opacity and `transform: none` so RTL does not mirror it; outside Zen, or with the toggle off, the wings stay as lichess draws them. The glyphs are written out rather than taken from `--icon-Disc`/`--icon-DiscOutline`, so the dot does not depend on styles/icons.css.
- Collapses the link to `font-size: 0`, which removes the player's name (a bare text node, not an element) so it leaves no gap. Each kept indicator restates its size in rem (bars `0.96rem`, canvas `1.2rem`) to keep its normal size. The script blocks the link's navigation and user info box (onZenLinkClick, onZenLinkHover), so the tooltip and chart hover zoom keep working.
- With the name gone the kept items sit together at the left of the row, `[status][lag]`, `[status]` or `[lag]` — the same compacting lichess's flex row does.

With both toggles off no class is added, no handler is registered and the row markup and styles are untouched, so Zen looks as it does without the extension.

## Preferences

- **name**: `playerLag`
- **category**: play
- **type**: single
- **possibleValues**: ['none', 'bars', 'chart']
- **defaultValue**: 'none'
- **offValue**: 'none'
- **needsLogin**: true

- **name**: `playerLagInZen`
- **category**: play
- **type**: single
- **possibleValues**: [false, true]
- **defaultValue**: false
- **needsLogin**: true
- **author**: Mitchellpkt

- **name**: `playerOnlineInZen`
- **category**: play
- **type**: single
- **possibleValues**: [false, true]
- **defaultValue**: false
- **author**: Mitchellpkt

## Dependencies

None.
