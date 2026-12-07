# Plan: Multi-Player Guest Control and Lobby Scoreboard

## Goal

Make the lobby a clear two-page experience:

- **Host / scoreboard page:** a desktop-first, live scoreboard where players can
  see life points at a glance, with the player display taking visual priority.
- **Guest / control page:** a phone-first control surface where a guest can
  choose an active player, edit that player's life points, change the avatar,
  play duel sounds, or remove a player from the lobby.

Keep lobby updates synchronized through the existing player subscription and
refresh mechanisms. Preserve the current calculator actions and their behavior
unless an explicit behavior correction is needed.

## Current State

- `src/pages/lobby/guest-control.tsx` is opened for one `playerId` query
  parameter. It tracks that player's presence and applies calculator actions
  only to that player. It already loads all lobby players and subscribes to
  their updates, but does not offer player selection.
- The guest calculator uses the existing digit keys and `half`, `otk`, `x2`,
  and `reset` actions. The current page renders these controls inline, with a
  fixed-height card and layouts that need deliberate small-screen testing.
- Guest avatar selection already uses `AvatarSelector` and
  `updatePlayerAvatar`, in a separate card below the calculator.
- `LobbyPlayerCard` renders a read-only life-point value and avatar counter.
  It has no selection/click behavior and uses fixed counter sizes (200 px on
  mobile, 250 px otherwise).
- `src/pages/lobby/host-display.tsx` renders active guest cards first, followed
  by host/lobby controls and then a separate inactive-player section. It
  already asks for confirmation when removing a player, but removal currently
  calls `setPlayerActive(id, false)`; this is a soft deactivation, not a
  database-row deletion.
- `lobby_players.active` is an existing presence/deactivation field. Its
  migration instructions are in `LOBBY_SETUP.md`. The host currently treats a
  missing `active` value as active for compatibility.
- `src/components/guest-soundboard.tsx` and `src/lib/sfx.ts` provide a
  soundboard UI/playback path. The sound list is currently hard-coded to three
  media URLs; there is no storage-listing helper yet. The configured public
  Supabase media bucket is
  `https://ksaccwfvblnjylviusju.supabase.co/storage/v1/object/public/media/`.
- `src/lib/avatars.ts` and `AvatarSelector` provide the existing avatar image
  catalog; reuse them instead of creating a second catalog.

## Design and Implementation Plan

### 1. Define player selection and presence boundaries

- Add a selected-player identifier to guest control. Initialize it from the
  route's `playerId` when that player is available, and allow selection from
  the active-player list.
- Derive the selected player from the latest `allPlayers` data instead of
  maintaining a potentially stale player object as the source of truth.
- Keep the route's joining guest identity separate from the selected player:
  presence updates, page-hide handling, and leaving the route must continue to
  apply only to the joining guest's `playerId`. Selecting another player's
  score must never mark that player active or inactive.
- Reconcile selection when realtime/polled updates arrive: if the selected
  player becomes inactive or disappears, select a valid active player or show
  a clear empty state.
- Decide whether the host is selectable in guest control. The initial default
  should be active non-host guests, matching the existing guest/player
  distinction, unless the host is intended to have LP like a duelist.

### 2. Build the phone-first player picker and calculator dialog

- Make the first guest card a list of active players. Every player card is an
  accessible button/selection target and displays their avatar and current LP.
- Selecting a player changes the target of the calculator without navigating
  or changing route identity.
- Tapping/clicking a player's avatar opens the calculator dialog for that
  player. Provide clear focus, close, and selected-player context, and keep the
  dialog usable with touch and keyboard.
- Reuse the existing digit keypad and calculator actions in the dialog. Preserve
  the existing `+`, `-`, clear, half, OTK, double, and reset logic. Handle
  pending/failing saves with appropriate feedback and avoid leaving optimistic
  UI state inconsistent with the server.
- Use separate, explicit controls for avatar selection versus opening the
  calculator so changing an avatar does not trigger LP editing.
- Make the mobile layout responsive across narrow phones, short viewports,
  portrait and landscape, and safe-area insets. Keep touch targets usable,
  prevent the keypad/dialog from clipping, and account for on-screen keyboards.
  The guest route should remain usable at larger widths, but mobile is the
  primary target.
- Keep existing timer, match reporting, leave-lobby, and soundboard features
  reachable without crowding the player picker or calculator.

### 3. Add per-player avatar controls

- Put a clearly labeled **Change avatar** action on each player section/card.
- Reuse the current `AvatarSelector` and available character/tag image list,
  scoped to the selected player.
- Persist changes through `updatePlayerAvatar`, update the scoreboard
  optimistically, and recover cleanly if the save fails.
- Verify that avatar changes are reflected by realtime subscribers on both
  guest and host pages.

### 4. Discover and display all soundboard media

- Add a small media-catalog helper that lists objects from the public Supabase
  `media` storage bucket and returns only supported `.mpeg` files.
- Generate playable public URLs from returned storage paths with correct URL
  encoding; do not try to scrape the public bucket's HTML/object URL.
- Confirm the bucket's list policy and API response behavior. Handle pagination
  if needed, plus loading, empty, and request-error states. Keep the soundboard
  usable and report errors if listing is unavailable.
- Replace the hard-coded-only sound list with the discovered catalog. Preserve
  readable display names/categories where possible (use a small metadata map or
  a filename-to-label fallback), and continue to allow only explicit user
  playback with stop/replacement behavior.
- Verify the soundboard on mobile and ensure dialog scrolling and playback
  cleanup remain correct when it closes or the route unmounts.

### 5. Clarify and implement player removal

- Consolidate the active/inactive player experience so an inactive player is
  not mistaken for an editable active player. Keep inactive players visible to
  the host only when useful for recovery/visibility, with a clear status and
  no active edit affordances.
- Add a destructive, confirmation-protected **Remove player** action in the
  player/avatar control area and ensure the host scoreboard reflects the
  removal immediately through existing realtime updates. Place the action on
  the guest control page for the current player, and/or the host's player
  controls as needed to match the intended ownership and permissions.
- **Default removal semantics:** use `setPlayerActive(id, false)` and describe
  this as removing/deactivating the player from the active lobby. This is the
  existing supported behavior and avoids breaking duel-history references.
  Confirm separately before implementing hard row deletion; check foreign-key
  and history-retention behavior first.
- After a guest removes themselves, clear/close their controls and follow the
  existing leave/join navigation conventions. For host removal, keep the
  current confirmation and pending-state protections.
- Review the wording/location request for the “avatar control panel card”
  against the final UI so there is one obvious removal affordance rather than
  duplicate destructive buttons.

### 6. Rework the host page as a desktop scoreboard

- Make the player scoreboard the first and dominant section of the host route.
  It should fill the available viewport height on desktop (`100svh`/safe
  viewport-aware sizing where supported), with host/lobby tools placed after or
  beside it without reducing score readability.
- Use a responsive grid based on player count and available width/height.
  Size player cards and avatars as large as possible without clipping or
  scrolling the primary scoreboard at common desktop sizes, especially
  1366x768, 1440x900, and 1920x1080.
- Allow the player counter/avatar sizing to respond to its container rather
  than relying only on the current 200/250 px constants. Preserve readable LP,
  player name/avatar, and any host controls.
- Keep a graceful empty state and verify one-, two-, three-, and four-player
  layouts, including narrower desktop windows. The host route is desktop-first,
  not desktop-exclusive.

## Suggested Delivery Phases

1. **State and behavior:** separate selected player from presence identity,
   define eligible players/removal semantics, and add/verify LP update behavior.
2. **Guest UI:** active-player picker, clickable cards/avatar-to-calculator
   dialog, per-player avatar selection, and mobile viewport adaptation.
3. **Host scoreboard:** viewport-filling desktop layout, responsive player
   sizing, and clear active/inactive states.
4. **Sound catalog:** Supabase storage listing, URL/catalog mapping, and robust
   loading/error/empty handling.
5. **Removal and regression pass:** confirmed soft removal in the intended
   control panel and synchronization across routes.

## Acceptance Criteria

- A guest can select every eligible active player and edit that player's LP;
  the host scoreboard and other guests receive the update.
- The first guest card lists active players, and every player entry is usable by
  touch and keyboard. Avatar interaction opens the calculator for the correct
  player.
- Existing calculator operations retain their expected results and do not
  update the wrong player's LP.
- Avatar changes are available per player, persist, and appear on both routes.
- Guest control remains usable on small and short mobile viewports in portrait
  and landscape, with no clipped calculator actions or unsafe-area overlap.
- The host scoreboard is the first major section, fills the desktop viewport,
  and maximizes avatar/player display size across the target resolutions and
  tested player counts.
- Every listable `.mpeg` asset in the public media bucket appears in the
  soundboard with a working explicit play/stop action; bucket/list failures are
  presented without breaking guest control.
- A confirmed removal deactivates the correct player, immediately removes them
  from active controls/scoreboard, and does not silently delete historical data.
- Presence still belongs only to the device's joining player, including after
  selecting and editing another player.

## Validation Checklist

- Run `pnpm build` and `pnpm check` after implementation; inspect the check
  command's formatting changes before accepting them.
- Run the available tests, or add focused tests for player selection,
  deactivation/selection fallback, calculator target behavior, and sound-catalog
  filtering if a suitable test setup exists.
- Manually verify guest layouts at representative small phone sizes (including
  short landscape) and host layouts at 1366x768, 1440x900, and 1920x1080.
- Verify two devices/browser sessions: one guest changes a different active
  player's LP/avatar or removes a player, and the host view updates correctly.
- Verify media loading with the configured public storage bucket, including
  empty/error handling and at least one URL containing spaces or other encoded
  filename characters.
