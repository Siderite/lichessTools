# Study Topics Tool

## Purpose

Makes study topic navigation sortable (drag-and-drop reorder) and expandable (click to show studies under each topic). Also makes topic tags in study edit form sortable.

## Functionality

- **studyTopics preference**: multiple type with values `sortable` (topic sorting capability) and `expandable` (topic expansion capability). Default: 'sortable,expandable'. Advanced.
- **getTopicFromAnchor(e)**: Extracts topic from href `/study/topic/topic/` via regex, decodeURIComponent;
  returns an empty string when the href has no topic segment (the query only tests the href prefix).

- **sortTopics()**: Sorts topic anchors in `nav.subnav__inner a[href^="/study/topic/"]`: extracts the parseable topics via getTopicFromAnchor (anchors without a topic segment are dropped), calls lt.api.study.setTopics(topics), reloads page.
- **sortTags(tagify)**: Updates tagify value by DOM tags if sortable enabled.

- **getTagify(textarea)**: Gets or creates Tagify instance on textarea: if already has __tagify → returns; else loads npm/tagify.min.js asset via lichess, creates new lt.global.Tagify(textarea), or returns null when the asset never defines it.
- **makeSortable(elem, options)**: Creates Sortable instance on element with default options (handle=span if ontouchstart in window, animation=150, ghostClass=lichessTools-sortableGhost); reuses the Sortable already cached for that element when one exists (sortables is a Map keyed by element, and a SortableN key set on the element by an asset is honored too); otherwise loads sortable.esm via lichess asset (npm:true), creates the instance, stores it in that Map and returns it, so repeated calls never stack a second Sortable on one element.

- **handleTopicsDialog()**: On 'tags.tagify' body observer event: if sortable enabled → finds textarea with tags in `.study-topics`, gets tagify, makesSortable on `.study-topics tags` with draggable='tag', onSort=sortTags(tagify). getTagify returns null when the tagify asset never arrives, and sortTags tolerates that.

## Topic Sorting

- The 'tags.tagify' body observer handler is re-registered before the sortable awaits below, so an
  asset failure inside that setup cannot leave topic tags without their handler.
- If topicAnchors.length > 1 and sortable enabled:
  - MakesSortable `nav.subnav__inner` with draggable='a[href^="/study/topic/"]', onSort=sortTopics
  - If form3-topics textarea exists → gets tagify, makesSortable `form.form3 tags` with draggable='tag', onSort=sortTags(tagify)

## Topic Expansion (expandable only, non-mobile)

- For each topic anchor: if not already __initExpandable → initializes:
  - Anchors whose href has no topic segment are skipped, so they take no flag and no button.
  - Empty element, adds button `lichessTools-topicExpander` click handler toggles `lichessTools-expandedTopic` class
  - If expanded and not __studiesLoaded → fetches lt.api.study.getTopicStudies(topic), appends `<a>` with href `/study/encodedId`, text name to `.lichessTools-topicStudies` container
  - Adds span with topic text, div `.lichessTools-topicStudies`

## Preference

- **name**: `studyTopics`
- **category**: study
- **type**: multiple
- **possibleValues**: ['sortable','expandable']
- **defaultValue**: 'sortable,expandable'
- **advanced**: true

## Dependencies

None.
