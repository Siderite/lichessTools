# CommonTeams Tool

## Purpose

Shows common teams between two players in a crosstable page. Creates a link to the first common team with flair/icon, showing all common team names in title text.

## How It Works

### Team Cache

`teamsCache` is a bounded `MaxSizedMap(1000)` keyed by hrefUserId storing user teams fetched via
`lt.api.team.getUserTeams()` for each hrefUserId read from `.game__meta__players a.user-link`
through `lt.userIdFromLink(e)`. The map is cleared in `start()`, and the call is session-memoized in
`scripts/lichessTools-api.js`, so a stale team list does not outlive an options change.

### Refresh Logic

On `lichessTools.redraw`:
- Checks if crosstable exists and hasn't been checked already (`crosstable.prop('checkedCommonTeams')`)
- Marks the crosstable checked before the fetches, so a page whose fetch fails is still scanned once
- Wraps each player fetch in try/catch, so a failed fetch logs to the console and leaves the redraw
  handler resolved rather than an unobserved rejection
- Fetches teams for both player user links (via cache or API)
- Filters to common teams (teams that exist in both players' lists)
- If no common teams → returns
- Creates `<a class="lichessTools-commonTeams">` in crosstable with:
  - href to first common team's `/team/[id]` page
  - title showing prefix + all common team names
  - flair image if first team has flair, or Tools icon if it's L1Chess Tools Users Team, or Group icon otherwise

### Re-entry

`start()` runs on every options change, so it clears the scan markers on `div.crosstable` and the
user links along with the link it created; the next redraw scans the page again.

## Dependencies

- EmitRedraw

## Preferences

- `commonTeams` — single type (false/true), default false, advanced/true, category: play

## Key Methods

- `refreshTeams()` → fetches teams for both players, finds common teams, creates link
- `async start()` → removes the link and clears the scan markers and team cache, unsubscribes the
  redraw listener, then resubscribes and scans when the option is set
