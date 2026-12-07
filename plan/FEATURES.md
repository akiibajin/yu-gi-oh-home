# Feature Ideas

A lightweight backlog of selected improvements for the Yu-Gi-Oh! app. These are proposals, not implementation commitments; priorities can change based on user needs.

## 1. Guest Duel Soundboard

**Priority:** High  
**Area:** Lobby guest control (`src/pages/lobby/guest-control.tsx`)

Add a fixed, draggable floating action button to the guest control screen. Tapping it opens a modal containing a curated list of media sounds that a player can preview and play during a duel.

### User experience

- Keep the button visible while scrolling without covering life-point controls or other important actions.
- Allow dragging to reposition it, including on touch devices; clamp its position to the visible screen area.
- Open and close an accessible modal from the button, with a clear close action and Escape-key support.
- List sounds with names and individual play/stop controls. Consider categories such as duel, summon, victory, and custom.
- Make playback work only after an explicit user action, and give the user a way to stop the current sound.
- Remember the button position on that device so it stays out of the way on future visits. Consider a reset-position action.

### Implementation notes

- Reuse the app's existing dialog/modal primitives and styling rather than introducing a new UI pattern.
- The lobby screen already initializes duel audio and plays life-point sound effects through `src/lib/sfx.ts`. A soundboard could extend that module with a curated sound list and playback helpers, keeping audio creation and playback behavior in one place.
- Existing sounds use public Supabase media URLs. Decide whether the soundboard should reuse those assets, add more hosted media, or bundle a small set of files; show a useful error or disabled state if media cannot load.
- Persist only the floating button's position locally (for example, in `localStorage`); the sound catalog does not need lobby/database state.
- Avoid starting audio automatically when the route loads. Browser autoplay restrictions and user expectations favor explicit playback controls.

### Acceptance criteria

- A guest can open the sound list from a fixed button while remaining on the guest control route.
- The button can be moved by mouse and touch and remains within the viewport.
- Position survives a reload on the same device, with a way to restore the default position.
- Sounds are only played after an explicit selection, and playback can be stopped or replaced safely.
- The modal and floating button remain usable with keyboard navigation and on narrow mobile screens.

## 2. Configurable Starting Life Points

Let a host choose the starting life-point total for a lobby, and initialize each guest with that value rather than assuming 8000. If the setting is shared across the lobby, persist it with lobby data and provide a defensive default for existing lobbies.

## 3. Guest Sound and Haptics Settings

Offer per-device controls to mute or adjust sound effects and, where supported, enable light haptic feedback for life-point changes. Keep these preferences local to the guest device and respect browser/device capabilities.

## 4. Improved Mobile Control Layout

Provide optional compact or landscape-friendly layouts for the life-point calculator, with larger touch targets and controls that adapt to safe areas and small screens.

## Suggested order

1. Guest duel soundboard (mostly guest UI and media playback; no database migration expected).
2. Guest sound and haptics settings, followed by mobile layout improvements.
3. Configurable starting life points (define persistence and migration requirements before implementation).
