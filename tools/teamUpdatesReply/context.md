# Team Updates Reply Tool - Context

## Overview

The **TeamUpdatesReplyTool** puts a "Reply" link under every team update block. An update
is an announcement written by a team member, and the only place a reply to it can live is
that member's inbox chat page, which Lichess never links from the update. The link goes to
`/inbox/<author>`, opening in its own tab so the team page stays where it was.

## Dependencies

None: the tool reads the page and links out, so no other tool's member is used.

## Preferences

| name | category | type | possibleValues | defaultValue | advanced |
|------|----------|------|----------------|--------------|----------|
| `teamUpdatesReply` | community | single (radio) | [false, true] | true | yes |

## Behavior

### Author Of An Update (`getAuthor`)

Reads the `a[href^="/@/"]` anchor of the meta line of the block handed over -
`div.team-show__update__meta` on a team page,
`div.team-update__convo__update__meta` on an update of the team updates page - and takes
the id out of the `/@/<id>` href. The meta is searched first because the body of an update
may name or link other people too, and those are no one to reply to. The whole block is
the fallback, for a page whose meta line is written under another class. The id keeps the
spelling the page writes, so the inbox link reads the way the name reads.

### Reply Button (`addReplyLink`)

Appends `a.lichessTools-replyToUpdate` to the block it is handed: `href` `/inbox/` plus the
author id, `target=_blank` so the team page stays open, the `Envelope` icon through
`data-icon`, the translated label and a translated title naming the author. Two blocks get
no button: one that already carries a link, so re-entry adds nothing, and one written by the
logged-in user, whose inbox chat with himself answers no chat.

### Page Pass (`addReplyLinks`)

Runs the button over every block of `updateSelector` on the page: `section.team-show__update`
(the latest update shown on a team page) and `div.team-update__convo__update` (one entry of
the team updates page). The class tokens are exact, so the info, meta and body boxes inside
a block are not blocks themselves.

### Start (`start`)

Reads the preference, logs it, then drops any link an earlier pass left and unbinds the
observer binding. When enabled and on a team page (`lt.location.isTeamPage()` admits the
updates page under `/team`), it binds the observer to update-block mutations on `main` -
`body` when the page has no `main` - and takes one pass straight away. The binding is what
covers an update block that renders after the tool has started.

## Page Scope

- Team pages (`/team/<id>`) and team updates pages (`/team/updates/<id>`).
- Only the update blocks are touched: nothing else on the page gets a link.

## Event Handling

Enabled: observer on `main` (or `body`) watching `updateSelector` with childList mutations,
plus one pass at `start`. Disabled: the binding is dropped and every link removed, so the
page keeps Lichess's render.

## CSS Contract

`tools/teamUpdatesReply/tool.css` keeps the link a block of its own below the update body,
held to the left edge (`clear: both`, `align-self: start`, `text-align: start`), slightly
smaller than the update text, and gives the icon room through `::before` margins.
