# Plan: Local Match Generator Route

## Goal

Add a desktop-first local match generator for a fighting-game character
selection. Before the character-select screen, users configure the number of
sides, select the participating player names from a multi-select list, and
choose whether the roster contains single avatars, tags, or both. Each selected
player is assigned to a side and can pick only from cards associated with their
name. Each side's selections appear in a color-coded panel across the top of the
screen; the character-card dock remains at the bottom, with a random-pick
control centered in it.

This is a local UI feature: configuration and selections are temporary to the
current page and do not create a lobby, write to Supabase, or require a database
migration.

## Current State

- `src/components/app-routes.tsx` declares the app's routes under the shared
  `Layout`. The route page should be lazy-loaded consistently with other pages.
- `src/components/layout.tsx` owns the desktop breadcrumb header and mobile
  breadcrumb footer, and its main region scrolls. The generator should fit
  inside that available desktop region instead of assuming it owns the whole
  browser viewport.
- `src/lib/avatars.ts` exports `PLAYERS_IMAGES` entries named as
  `"{player name} - {avatar name}"` and `TAG_IMAGES` entries for tag cards.
  Single-avatar entries can use the first part of the key as their player
  identity. Tag entries need explicit collision/identity metadata rather than
  blindly applying the single-avatar parsing rule.
- `src/lib/constants.ts` supplies `NAV_ITEMS`, which controls navigation and
  breadcrumb labels.
- `src/components/avatar-selector.tsx` is an editing selector, not a full
  character-select card grid; the route will need a purpose-built card display
  while reusing the avatar catalog and image data.

## Design and Behavior Plan

### 1. Add and expose a route

- Create a dedicated page under `src/pages/match-generator/` and register it
  in `src/components/app-routes.tsx` at `/match-generator` using the existing
  lazy page and `RoutePage` pattern.
- Add a **Match Generator** item to `NAV_ITEMS` in
  `src/lib/constants.ts` so users can navigate to the route and the shared
  breadcrumb receives a useful title.
- Keep setup and match state within the page (or a small page-local state
  module). Do not add persistence or backend dependencies.

### 2. Add a pre-match setup screen

Before showing the character-select screen, require the user to configure the
match. Provide these options in order:

1. **Number of sides:** default to 2 and allow 1 through 4 sides. Assign fixed
   side colors: Side 1 red, Side 2 blue, Side 3 yellow, Side 4 green. Show each
   side's number and color in setup and throughout the match; color must not be
   the only way to identify a side.
2. **Players:** show a multi-select list of player names available in the
   chosen roster mode. Require at least one selected player per side. Derive the
   selectable names from catalog identities: single-avatar owner names for
   `PLAYERS_IMAGES` and tag identity names for `TAG_IMAGES`.
3. **Avatar roster mode:** offer **Single avatars**, **Tags**, and **Mixed**.
   Single avatars use `PLAYERS_IMAGES`, Tags use `TAG_IMAGES`, and Mixed makes
   both catalogs available. Changing mode keeps selected names that remain
   available and adds names if needed to keep every side assigned.

- Use a clear **Start match** action after the options have valid values. Keep
  the configured values visible or editable through a deliberate return-to-
  setup action; changing setup should clear picks rather than silently retain
  incompatible selections.
- Keep selected player names visible and editable in setup. Prevent removing a
  selection if that would leave any configured side without a player; changing
  side count should add available players as needed.
- Assign selected names to sides as evenly as possible, giving remainder
  players to the earliest-numbered sides. For example, 5 selected players across
  3 sides assigns 2 to Side 1, 2 to Side 2, and 1 to Side 3. Use the selected
  names to label slots and distribute them in round-robin pick order.

### 3. Build the selectable card catalog

- Build a normalized catalog from the selected roster mode. Each entry should
  have a stable key, display label, card image, category (`single` or `tag`),
  and explicit selection-identity/collision metadata.
- For single avatars, derive the owner/player identity from the portion before
  `" - "` in each `PLAYERS_IMAGES` key. Preserve the full key as the avatar
  label/key and use `standing` as its default card art.
- For tags, use `TAG_IMAGES` and define explicit identity metadata for each
  entry. Do not assume the first part of a tag key is an owner identity: tag
  names represent a different catalog shape. In Mixed mode, encode any intended
  cross-catalog conflicts explicitly in this metadata rather than guessing
  from display strings.
- Sort deterministically by category, identity, and display label. Each card
  should show a prominent image, name, and a clear category/identity label,
  with selected, hovered, and unavailable states. Use the linked Operator Card
  as visual inspiration for a compact identity card, not as a dependency.
- Keep image dimensions and object-fit consistent so artwork of differing
  aspect ratios does not shift the grid. Provide useful alt text and a fallback
  for failed image loads.

### 4. Implement multi-player, multi-side selection

- After setup, create one player slot for each selected name and assign each to
  a side using the even-distribution rule above. Label slots with the actual
  player name, for example **Side 1 · Hector**, while retaining a simple overall
  pick order.
- Use a deterministic round-robin pick order across sides so one side does not
  finish all its picks before the other sides begin. For 2/2/1 slots across
  three sides, the order is Side 1 Player 1, Side 2 Player 1, Side 3 Player 1,
  Side 1 Player 2, Side 2 Player 2. Skip a side after it has no remaining
  unfilled slots.
- The active slot is the only slot that can confirm a card. Clicking an
  available card confirms it for that slot and advances to the next unfilled
  slot in the order. Once every slot is filled, mark the match selection
  complete and communicate that all sides are ready.
- Show one side panel per configured side across the top area, using the fixed
  side color and side number. Each panel contains one compact player slot for
  each assigned player, with a waiting state before selection and the confirmed
  avatar after selection. The currently active slot should be especially clear.
- Hovering or keyboard-focusing an available card previews it only in the
  active slot's panel without replacing a confirmed pick. When pointer/focus
  leaves the catalog, restore the active slot's confirmed pick or waiting
  state.
- The random button chooses uniformly from currently available catalog entries
  for the active slot and confirms the result using the same transition as a
  card click. It is disabled when no valid choices remain or the match is
  complete.
- Provide an explicit **Reset match** action that clears every pick and preview
  and restarts at the first slot in the round-robin order. Provide a separate
  **Change setup** action that returns to setup and clears match picks.

### 5. Enforce selection uniqueness across all sides

- Only cards associated with selected player identities are enabled. Cards
  for unselected names remain visible but disabled with a **Player not
  selected** explanation.
- A selection identity can be used by at most one player slot across the entire
  match, regardless of side. For single avatars, all variants with the same
  parsed owner/player name share one selection identity; choosing one makes
  that owner's other variants unavailable to every remaining slot.
- For tags and Mixed mode, apply the catalog's explicit collision metadata.
  Entries with overlapping identities must not be offered as separate picks.
  This permits the implementation to define exactly how a tag conflicts with
  single avatars without treating a tag label as a player owner by accident.
- Apply the selected-player and already-picked availability calculations to
  card clicks, keyboard activation, hover/focus previews, and random selection;
  disabled styling alone is not a correctness guard.
- Keep unavailable cards visible with disabled semantics and a concise
  explanation (for example, **Already selected by Side 2 · Player 1**).
- If fewer selected names than sides are configured, prevent starting and
  explain that every side needs a player.

### 6. Desktop-first responsive composition

- Use a viewport-filling composition within the shared layout's available
  content area: a compact setup screen before the match, then side panels at the
  top, a flexible center stage, and the card-selection dock anchored at the
  bottom.
- Arrange 1–4 side panels across the top. Let panels adapt in width and
  density as side count and players-per-side change; keep side labels, active
  slot, and selected avatars readable without forcing the whole page to scroll.
- Keep the card container at the bottom. Center the random control between the
  available card groups (or in a clear central gap in a responsive grid); it
  must not be mistaken for an avatar card.
- Prioritize desktop screens and mouse/keyboard use; do not spend scope on a
  dedicated mobile layout. Still prevent accidental clipping and ensure the
  catalog can scroll internally when it exceeds the available height.
- Size the composition with available width and height rather than fixed
  pixel assumptions. Validate common laptop sizes (1280x720 and 1366x768),
  standard desktop (1920x1080), and TV/large-display cases (3840x2160 or
  equivalent browser scaling). Keep cards, side panels, labels, and actions
  legible without stretching artwork excessively.
- Account for the shared breadcrumb header and route padding when calculating
  the available height. Avoid making the outer page scroll when the dock can
  scroll independently, while preserving access to every avatar.

### 7. Accessibility and interaction feedback

- Implement cards and setup/random/reset actions as semantic buttons with
  visible keyboard focus. Disabled choices must use the native disabled state
  or an equivalent fully accessible pattern.
- Support keyboard navigation through setup controls and cards, Enter/Space to
  select, and clear announcements for setup changes, turn/slot changes, and
  match completion (for example, a concise live region).
- Make side and selection state understandable through text/iconography as well
  as color. Respect reduced-motion preferences if card transitions or focus
  effects are added.

## Suggested Delivery Phases

1. **Route and setup:** add the page route/navigation entry, side-count
   configuration and color assignment, player-name multi-select, roster-mode
   options, validation, and slot distribution.
2. **Catalog and selection identities:** normalize both avatar catalogs, define
   identity/collision metadata for singles, tags, and Mixed mode, and compute
   available choices/capacity.
3. **Multi-side selection state:** implement generated slots, round-robin
   ordering, active-slot preview, confirmed picks, uniqueness enforcement,
   random selection, reset, and change-setup behavior.
4. **Desktop layout:** build the setup and match screens, 1–4 side panels, and
   bottom card dock with centered random control; tune flexible sizing for
   laptop, desktop, and TV display dimensions.
5. **Accessibility and regression:** add keyboard/disabled/live-region
   behavior and verify configuration, distribution, selection, and catalog
   edge cases.

## Acceptance Criteria

- `/match-generator` is reachable through project navigation and renders inside
  the existing shared layout.
- Before character selection, users configure sides (default 2, range 1–4),
  select player names from the active roster, and choose Single avatars / Tags /
  Mixed mode.
- Side colors are fixed and consistent: Side 1 red, Side 2 blue, Side 3 yellow,
  Side 4 green. Side number/name is also shown so meaning does not depend on
  color alone.
- Selected player names are distributed as evenly as possible across
  configured sides, with remainder slots assigned in side-number order and no
  empty side. For example, 5 selected players across 3 sides yields 2/2/1.
- Only avatar cards belonging to selected players are enabled; unselected
  players' cards remain visible but unavailable.
- The card catalog follows the selected roster mode and displays the appropriate
  avatars or tags as identity cards.
- One panel appears for each side at the top, containing its assigned player
  slots. The card container remains at the bottom, with the random action
  centered among the cards.
- Player slots select in deterministic round-robin order across sides. Only the
  active slot can pick; each successful selection advances to the next unfilled
  slot, and completion is clearly shown.
- No selection identity can be chosen twice anywhere in the match. Single
  avatar variants belonging to one owner are mutually exclusive; tag and Mixed
  mode conflicts follow explicit catalog metadata.
- Hover/focus previews, direct selection, and random selection all respect the
  same active slot and availability rules. Random selection chooses uniformly
  among currently available entries.
- Reset clears every pick and restarts selection. Change setup clears picks and
  returns to validated configuration.
- Starting is blocked with an explanation if fewer players are selected than
  there are sides; every side receives at least one named participant.
- The desktop layout is readable and usable at 1280x720, 1366x768, 1920x1080,
  and a TV/large-display resolution; panels and artwork do not clip or become
  excessively stretched.
- Keyboard users can configure the match, navigate and select cards, identify
  unavailable options, and understand the active slot and completion state.
- The feature requires no database changes and does not persist setup or picks
  after reset or reload.

## Validation Checklist

- Run `pnpm build` and `pnpm check` after implementation.
- Add focused tests for side-color mapping, selected-player availability,
  player-slot distribution, round-robin ordering, owner extraction, catalog
  collision rules, random-pick filtering, and reset behavior if the existing
  test setup supports them.
- Manually verify side counts 1–4, selecting/deselecting names (including the
  minimum-player rule), each roster mode, even and uneven side distribution,
  turn order, cross-side uniqueness, random selection, reset, and change setup.
- Verify representative laptop, desktop, and TV display sizes, including
  browser scaling and a roster large enough to require internal catalog
  scrolling.
