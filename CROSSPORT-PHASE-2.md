# Cross-port phase 2 — LOW visual shell

## Applied

- Added `launcher/src/renderer/low-theme.css` and loaded it after the existing launcher stylesheet.
- Reworked the existing Electron launcher's color tokens and core surfaces to LOW's black/gold visual language.
- Updated the visible brand lockup and document title to LOW Client.
- Kept the existing renderer DOM IDs, page navigation, launch controls, account controls, settings controls, and `window.ez` IPC calls intact. This is a visual-layer port, not a replacement of the Electron runtime.

## Deliberately not claimed

- The React/Tauri LOW pages have not been transplanted wholesale. They call Tauri APIs and need a page-by-page Electron IPC adaptation.
- LOW's HUD adapters are not enabled on EZClient versions merely by copying them. The supplied LOW matrix lists adapters for 1.21.4, 26.3, and 26.4 only, and EZClient has a separate modern/legacy split.
- No full npm/Electron build or in-game test was run in this environment because launcher dependencies (`node_modules`) are not installed. Install with `npm ci` in `launcher/`, then run `npm run build` on a network-enabled development machine.

## Next implementation slice

1. Port LOW's sidebar/dashboard layout in the existing Electron renderer without removing EZ services.
2. Map each LOW page action to existing `window.ez` APIs; implement only missing APIs through a narrow preload/IPC bridge.
3. Port HUD features per adapter and per Minecraft version, retaining separate source/build/runtime verification states.
