# Trophy Cabinet Tool - Context

## Overview

The **TrophyCabinetTool** folds the awards row of a profile page into a single
summary ("50 x" plus a gold cup icon) and opens the whole award collection as a
`lt.dialog` modal, where identical awards collapse into one chip written "N x
<trophy>". A trophy another tool handed in collapses only when its link matches too, so one that
stands for games at two different places shows as two chips. The pill shows at any viewport width -
wide screens included - and the
cabinet box sizes itself for four chips on a line, falling back to 90vw x 90vh when the
viewport cannot give that width. Twelve chips therefore sit 4 x 3 on a desktop and 2 x 6
on a phone. The fold only pays off on a row worth it: more than five awards, counting the ones
the row holds and the custom ones together, draws the pill, and a single custom trophy draws one
whatever the count, so a row holding no award of its own still opens the cabinet. Five awards
or fewer leave the row exactly as Lichess wrote it. Such a trophy brings its own icon (a
character or an image), its label, and an optional tooltip and link.

## Preferences

- **name**: `trophyCabinet`
- **category**: `appearance`
- **type**: `single` (radio)
- **possibleValues**: `[false, true]`
- **defaultValue**: `true` (enabled by default)
- **advanced**: `true` (hidden unless the Advanced Preferences toggle is on)

## Behavior

### Hold The Row (`init`, `setInitClass`)

Nothing of the row may paint before its count is written, so the blank is not tied to the row
rendering: the class goes on the body before Lichess has drawn anything. `init` runs at
`document_start` and returns straight away on `!lt.currentOptions?.getValue('trophyCabinet')`, so
a tool that is off asks for nothing. When it is on, it calls
`this.setInitClass('lichessTools-trophyCabinetHold')` - the `ToolBase` setter that only records the
class name - and the core `init()` waits for a body on a 10 ms interval, putting every tool's
recorded class on it in one pass. Passing a timeout as the second argument would let the core
remove the class on its own schedule; none is passed here, so `start` owns the reveal: it calls
`setTrophySummary` first, then asks `summaryWorthwhile` whether any row on the page is worth
folding. A row that is due a pill gets the class off 500 ms later, which is the window tools
whose own `start` runs after this one get to hand in their trophies through `addTrophy` before
the row shows; a row that is not gets the class off straight away, so a light profile is never
left blank. Each later `addTrophy` refreshes the number beside the pill, so the count follows
the cabinet. The blank only stays when `start` never runs, which is when the page object never
arrived.

### Set Trophy Summary (`setTrophySummary`)

Runs for every `.box__top > .trophies` row inside `body`.

1. Counts the awards with `packed.find('.trophy,.shield-trophy')`, which covers
   plain awards, the shields and the awards the site already wrapped in a
   `div.stacked`. The number adds the copies of the trophies another tool handed
   over through `addTrophy`, so the pill counts what the cabinet shows.
   The row Lichess renders for a heavy winner is four unclassed perf anchors, each
   wrapping the classed span, then one `div.stacked` holding the marathon awards,
   then the shield, coach and streamer badges. Those elements are the count: the
   trophies the user API lists, plus the profile badges the API leaves out.
2. When the tool is off, or the row is not worth folding - `summaryWorth(awards,custom)`, true
   once `custom` is over zero or `awards + custom` beats `summaryMinCount` (5) - the
   `data-lt-trophies` attribute is dropped from the row and any summary element is removed, so
   the profile renders as Lichess wrote it. A profile of five awards or fewer keeps its awards
   showing; a single custom trophy draws the pill on any row, including one holding no award.
3. Otherwise the row gets `data-lt-trophies=count`, and a
   `span.lichessTools-trophySummary` is created once inside the row, holding an
   `img.lichessTools-trophyCup` whose `src` comes from `this.defaultIconUrl` - the
   tool property that resolves `lt.assetUrl('images/trophy/Gold-Cup.png')` once and
   keeps the hashed Lichess asset url, so prod and testing both read the right file.
   That property is also the stand-in icon a trophy without one of its own gets.
4. The summary keeps `data-lt-trophies=count` (the css writes the number out of it) and
   `title` = `trans.noarg('trophyCabinetTitle')`, a translated "LiChess Tools - Trophy
   cabinet" tooltip.
5. A click on the summary calls `openTrophyCabinet(packed)`; the element is created once,
   so the handler is attached once.
6. `this._applyingTrophySummary` guards the recursion the added element would otherwise
   cause through the observer, and the row attribute keeps that rewrite out of the
   callback.

### Get Cabinet Groups (`getCabinetGroups`)

Returns the award kinds in page order, each with the number of copies.

- The key is the award's `class`, its `img src` when the icon is an image and
  its `aria-label`/`title`; an award seen again only bumps `count`.
- The first DOM node of a kind is kept, so the chip can reuse the site element
  and its icon font.

### Add Trophy (`addTrophy`)

`addTrophy(trophy,lichessTrophy)` is the door every trophy goes through, and it answers the
disabled case itself: with the option off it takes nothing and returns, so a caller never has
to ask. Another tool reaches it as `lt.tools.TrophyCabinetTool?.addTrophy(...)`, declaring
`dependencies = ['TrophyCabinet']` so the tool has started and `options.enabled` is settled.

- With the flag the icon is an award the site drew: `trophy.node` (or the element itself) is
  kept on the entry, so the chip clones that art and the icon font it comes with. The label
  falls back to the award's own `aria-label`/`title`.
- Without the flag the caller brings `{ icon, iconUrl, text, title, linkUrl }`: `icon` is a
  character and `iconUrl` an image (the image wins when both are given), and neither being set
  gives the gold cup from `defaultIconUrl`. `text` is the label that wraps around the icon on the
  ring, `title` the tooltip (the text when unset) and `linkUrl` where clicking the chip goes - the
  chip is then built as an anchor with `target=_blank`, so the cabinet stays open; with no link a
  click does nothing.
- A custom trophy seen again only adds the copies it carries to `count`, keyed by
  `icon|iconUrl|text|linkUrl`. The link is in the key because a chip answers a single link: the same
  icon and label handed in with another link becomes a chip of its own, so a count never sits on a
  chip that cannot reach the games it counts. A trophy with no link and one with a link are
  therefore two chips. The Lichess kinds keep one chip per kind, since `getCabinetGroups` keys them
  on the art the site drew and their chips take no link of their own.
- A caller may also bring `key`, which replaces that key so a kind stays one chip while its link
  moves, `group`, the name of the section it goes under, and `onClick`, which runs on a click of
  the chip and may prevent the link. `removeTrophyGroup(group)` takes a group back.
- `getCabinetSections` splits the cabinet: the Lichess awards, then one section per `group`, and
  the trophies without one under "Other trophies". The headings only show with several sections.
- Entries go to `customTrophies`, which lives across opens because a tool adds its trophies
  once, or to `lichessTrophies`, which `openTrophyCabinet` rebuilds from the row on every
  click. `getCabinetTrophies` hands both over in that order and `getCustomTrophyCount` adds
  up the custom copies for the pill.
- A custom add redraws the pill through `setTrophySummary` on the spot, so a row that holds no
  award of its own draws one the moment a trophy arrives - the observer alone would wait for a
  row change that never comes.
- A custom add also schedules `refreshCabinetDialog` at the end of the tick when a cabinet
  dialog is open on the page, so an already-shown chip set follows the trophies another tool
  hands in - without it the pill updates but the chips do not.

### Open Trophy Cabinet (`openTrophyCabinet`)

1. Removes a cabinet dialog left open by an earlier click, then feeds the row's awards
   through `addTrophy(group,true)` so both sources share one door, and stops when no trophy
   is left to show.
2. Builds the dialog with `lt.dialog({ header, help, noDrag: true })`, re-wraps it in cash and
   gives it `lichessTools-trophyCabinet`, which every css rule keys on. The tool declares
   `dependencies = ['Dialog']`, so the modal factory and the `dismissDialog` teardown it sets on
   the element are in place before this tool starts - the mirror of the
   `dependencies = ['TrophyCabinet']` that `addTrophy` callers declare.
3. An inline `width: 90vw` probe is set, then `dialog.showModal()` opens the real modal - the
   page behind it stops taking interaction and the sheet's `::backdrop` dims it. The probe is
   the widest the viewport allows, so the chips are flowed into the room the box can reach.
4. `button.close-button` closes the modal with `close('cancel')` and removes the element straight
   away. The Dialog factory sets an equivalent close-and-remove as `dismissDialog` on the element,
   but each cabinet tool (this one, `boardImage`, `videoSearch`) writes its own wiring, so a change
   to how a cancelled dialog closes has to be made in all three.
5. `fillCabinetDialog($dialog,content,trophies)` fills the chip set and hands the grid back in
   one breath: `buildTrophyChips` appends one chip per trophy of `getCabinetTrophies()` - the
   row's awards first, then the ones another tool added - and `getCabinetSizing` reads the
   laid-out box back in px (one chip, one line of the content, the dialog border and the header)
   to work out how many chips fit on a line at the probe room: never more than four, never more
   than the trophies. The counts and the sizes go onto the dialog as `--lt-cols`, `--lt-rows`,
   `--lt-step`, `--lt-line`, `--lt-gapx`, `--lt-gapy`, `--lt-framex`, `--lt-framey` and
   `--lt-header` through `style.setProperty`, which takes a string only - cash hands the raw
   value on, so a number can be dropped by the engine and leave the css on its fallbacks.
6. The probe width is then dropped, so the sheet's own width - now built from the grid it was
   handed - hugs the chips instead of filling the window.

### Refresh Cabinet Dialog (`refreshCabinetDialog`, `scheduleCabinetRefresh`)

When another tool hands a custom trophy to an already open cabinet, the pill count moves
straight away through `setTrophySummary`, but the chip set inside the shown dialog has to
follow too - without a refresh the pill says one thing and the dialog still shows the old
kinds. `addTrophy` calls `scheduleCabinetRefresh` in the same breath it calls `setTrophySummary`:
a flag collapses the burst into one deferred pass, so a scan that hands in a hundred findings
rebuilds the cabinet once rather than a hundred times. The deferred pass finds the open
`dialog.lichessTools-trophyCabinet`, clears its `.lichessTools-trophyChip` children, and calls
`fillCabinetDialog` again so the grid is re-measured for the new chip count and the box is
resized to hug it. If no cabinet is open on the page, `scheduleCabinetRefresh` asks the sheet
for one and returns without scheduling anything, so the crawl on a plain profile pays nothing.

### Build Trophy Chips (`buildTrophyChips`)

Appends one chip per trophy into the target it is given - in this tool the dialog's
`.dialog-content`. A chip is `span.lichessTools-trophyChip`, or `a.lichessTools-trophyChip`
when the trophy has a link so the whole chip answers the click, holding
`span.lichessTools-trophyIcon` - the cloned site award for a Lichess trophy,
`span.lichessTools-trophyGlyph` for a character icon, or `img.lichessTools-trophyImg` for an
image - and `span.lichessTools-trophyRing`, which holds one `<i class="lichessTools-trophyChar">`
per label character and is skipped when the trophy has no label. Each letter gets `--lt-a`, the
angle it sits at around the ring: the per-letter step is `min(30, 360/n)` degrees so a short
label like "#g5" stays a tight cluster on the front of the ring instead of spreading around
the whole circle and only showing one glyph at a time, and the run is centred so the word
reads left to right as the ring turns. A label over 24 characters also gets
`lichessTools-trophyWideRing`. The chip carries `title`, its tooltip, and only a trophy with
several copies gets `data-lt-count`, which the css writes the "N x " prefix out of.

## Page Scope

- Only the awards row of the profile card (`.box__top > .trophies`) inside `body`. The parent is
  what keeps the rules off the awards of the site's own modal, and `.packed` is not reliable.
- The dialog is the shared `dialog.lichessTools-dialog` element.

## Event Handling

When enabled:

- `init` records the body class and the core `init()` puts it on the body as soon as one exists, so
  the row stays hidden from that frame until `start` reveals it with the count in hand.
- Observer on `body` watching `.box__top > .trophies` (no `characterData`) calls `setTrophySummary`
  on row mutations; `start` drops the earlier binding, counts first, then takes the class off 500
  ms later when a pill is due or straight away when it is not, and rebinds. `addTrophy` calls
  `setTrophySummary` straight after a custom trophy, which is what draws a pill on a row the page
  never changes, and calls `scheduleCabinetRefresh` in the same breath, which is what rebuilds
  the chip set once at the end of the tick when a cabinet dialog is already open.
- A click on the summary opens the cabinet dialog; the summary is visible at every width, so the
  cabinet is reachable from any viewport.

When disabled:

- `init` records nothing, so the row is never hidden. `start` still schedules the class off (a no-op
  on a class never set), removes the observer binding and calls `setTrophySummary()`, which strips
  the `data-lt-trophies` attributes and any summary element, so the profile renders as Lichess wrote
  it.

## CSS Contract

Everything visual lives in `tools/trophyCabinet/tool.css`:

- `div.trophies[data-lt-trophies]` becomes a pill and hides every child that is not the summary;
  the attribute is only ever written on a card row.
- While `body.lichessTools-trophyCabinetHold` is on the body, `.box__top > .trophies` and the
  summary sit at `visibility: hidden`, so the row keeps its space and nothing of it paints.
- The fold rules - the pill, hiding the awards, the enlarged summary and the cup - are plain
  rules, so the row reads the same at every viewport.
- The chip, the icon, the ring and the letters are styled off their class alone, so one set
  of rules dresses every chip; only the box around them is scoped to the dialog.
- The icon is a fixed square and the award node inside it is made a flex box stretched to that
  square, so a glyph, an image and a shield background all read the same size whatever the
  award kind: the site leaves the awards as inline spans and anchors, where width and height
  are ignored. The glyph host is sized off the icon square and its `::before` inherits that
  size; the shield is the one award the site draws over the whole box, so it is given a
  narrower one. The only `!important` in the sheet is the content height pin below.
- The icon square holds the site's award, a caller's image (`img.lichessTools-trophyImg`, kept
  whole by the icon's `img` rule) or a caller's character (`span.lichessTools-trophyGlyph`),
  drawn at the size the site draws its own award glyphs at and given the chip's colour, so a
  custom trophy reads as big as a Lichess one and a linked chip keeps its letters pale.
- The chip rule clears `text-decoration`, so the chip of a trophy that has a link - an anchor -
  shows no underline under its "N x " prefix or its ring letters.
- `.dialog-content` height is pinned to `auto` with `!important` and capped at 90vh less a little
  for the header: the dialog machinery writes a pixel height onto that box inline, and a
  stylesheet height cannot beat an inline one. With the pin the content is the stack of rows it
  lays out; only when those rows want more than the viewport does the cap bite and scroll the
  remainder inside.
- `.lichessTools-trophySummary::before` writes `attr(data-lt-trophies) ' x '`.
- The summary text is enlarged and the cup is sized against that enlarged text, so the
  cup stays at roughly the award size the site draws and the count reads proportionate to
  it; the pill's min-height grows to keep the taller cup unclipped inside the row slot.
- The tool measures after laying out: the box is opened at a `90vw` probe, the chips are flowed
  into `.dialog-content`, and `getCabinetSizing` reads one chip, one line, the content padding,
  the dialog border and the header back in px. That room is what a line can hold, so the line
  count is `floor((room + gap) / (chip + gap))` - never over four, never over the kinds - and the
  rows follow from it. Counting in css cannot do it (dividing one length by another is not
  allowed), and reading a font would not either: the chips are sized in the content's em, the
  content is a font step over the dialog, and the site's padding does not answer for the chip
  grid.
- The dialog box hugs that grid: the width is `cols` steps (a chip plus the column gap) less the
  last gap plus the frame and a hair, the height is `rows` lines (a chip plus the row gap) less the
  last gap plus the frame and the header and the same hair. The frame is the content padding inside
  the line room plus the dialog border, so the chips keep an inset and a wide window does not
  stretch into a band of three chips with empty space beside them. 12 kinds are 4 x 3 where the
  width allows, 1 x 11 on a phone, and a single award is a one-chip box.
- Both are capped at 90 percent of the viewport, and `min-width`/`min-height` are one chip inside
  the frame, the floor the sheet cannot go under; the sheet's fallbacks (4 x 3 at a 9.2em step and
  a 7em line) are what a bare preview shows.
- Placement is left to the dialog machinery: the sheet only sets the box limits, so the
  centring the machinery writes stays valid for a box of this size.
- `.dialog-content` is a wrapping flex line and `box-sizing: border-box`, so its 1em padding sits
  inside the line room and the frame the tool measured covers it; the chips break at the count the
  tool handed over, because the box is that many chips wide.
- A chip is 8em x 6em of `.dialog-content`, the box the chips are appended to, with a 1.2em column
  gap and a 1em row gap: the step and the line the tool measures in px once they are laid out. The
  content font is `min(1.25em,4.4vw)`, so chips keep their usual size on wide screens and a phone
  narrows them just enough to take two across.
- `.lichessTools-trophyChip[data-lt-count]::before` writes `attr(data-lt-count)
  ' x '`; every icon is a fixed square through `.lichessTools-trophyIcon`, so award kinds
  that the site draws at different sizes read the same on a chip.
- `.lichessTools-trophyRing` is tilted and spins 360 degrees around the icon, and the letters
  sit on it: the tool hands each letter its angle through `--lt-a` (a step of `min(30, 360/n)`
  degrees, centred on the front) and pushes it out by `--lt-r`, so a short label like "#g5"
  reads as a tight cluster rather than one glyph every 120 degrees, and the label wraps
  around the icon like a torus with the browser depth-sorting the letters in front of and
  behind it. `--lt-r` is one fixed 2.5em band for every ring, because every icon is the same
  square - that is the widest band the 6em box can carry - and a long label keeps the band and
  only takes smaller letters, so 31 of them still fit around it without overlapping.
- The letters are bold and carry a dark keyline of offset shadows measured in em, so the
  outline scales with the letter size: the trophy art is bright and the letters are pale, and
  without the keyline they vanish over the art.
- The letters' angle `--lt-a` is a registered property typed as `<angle>`, so a value that
  fails to parse falls back to the initial `0deg` instead of dropping the letters' transform,
  which would collapse every letter onto the centre of the chip behind the icon.
- The 3d context is rooted at the chip (`transform-style: preserve-3d`) and the perspective
  sits on `.dialog-content` in the cabinet; no tool sets a depth, so chips stay at z=0 and
  the letters pass around them. The chip keeps no overflow, since a clip would flatten that
  context - the fixed radius is what keeps the letters inside the box.
- Hovering a chip lifts it and its ring keeps turning; `prefers-reduced-motion` freezes the ring
  at its tilt.
