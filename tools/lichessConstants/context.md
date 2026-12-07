# LichessConstants Tool

## Purpose

Lichess names several of its elements and classes with short codes that change with every
site build (`aux8`, `bfCf`, ...). The tool pairs each code with a readable name and puts that
name on the element as a CSS class, so stylesheets and other tools can key off the readable
name instead of the code.

## Mapping Area

The `lichessConstants` block sits between the `auto-generated` markers and is the only place
holding the pairs. It is rewritten as a whole by tooling outside this repo, so the code around
it must not be edited to follow a rename: everything else is derived from the block.

Only names ending in `-tag` or `-class` are used:

- `-tag` names describe an element type. `move-tag: 'aux8'` puts the class `move-tag` on every
  element of type `aux8`.
- `-class` names describe a class Lichess puts on elements. `active-class: 'bfCf'` puts the
  class `active-class` on every element carrying the class `bfCf`, and takes it away when
  Lichess takes `bfCf` away.

The readable name is used as the class verbatim, so the CSS contract is the constant name.

## How It Works

The tool watches the whole body with one MutationObserver that reports added nodes and changes
to the `class` attribute. Cash's wrapper hands the callback only elements the watched selector
matches in their current state, and batches reports 50 ms apart, so an element that gains or
loses a code is seen in its final state. Each report is narrowed by `watchedClassPattern` and by
`tagMap` before any class is written, and `applyConstant` writes only when the wanted state
differs, so a no-op never re-triggers the observer.

Because every class is derived from the element's current tag and class list, the writes settle
whenever elements move around: an element built off page and attached later is caught by the next
report or sweep, a node that is detached and re-attached keeps its classes, a copy whose new tag
no longer supports a `-tag` class sheds it, and a class list Lichess clears is rebuilt from the
tag. Elements taken off the page carry their classes to nothing, so no cleanup is due.

A debounced sweep queries the page for the watched selector on `lichessTools.contentLoaded` and
`lichessTools.redraw`. It covers elements Lichess attaches deep inside a larger subtree, which a
mutation report does not list, and it settles a class that the observer pass missed.

## Dependencies

`EmitRedraw` and `EmitContentLoaded`, whose events the sweep listens to.

## Preferences

None. The tool only publishes classes; it changes no page behavior, so there is nothing for a
user to toggle.

## Key Methods

- `applyConstant(elem)` -- sets or clears each readable class from the element's tag and codes
- `applyMutation(mutation)` -- narrows one observer report and hands the relevant elements over
- `applyMutations(mutations)` -- the observer callback body
- `sweepConstants()` -- re-applies the pairs to the whole page
- `async start()` -- installs the observer and the sweep listeners, and clears them on re-entry
