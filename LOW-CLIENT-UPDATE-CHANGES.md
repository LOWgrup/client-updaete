# LOW CLIENT update changes

- The Cosmetics page is focused on the Skin Library / Skin Editor; the old wearable cosmetics wardrobe is hidden.
- Microsoft and offline account avatars now have a username-based fallback when the UUID avatar endpoint has no image.
- Craft Frostia was removed from the Partners list.
- Recommended servers are account-aware: offline accounts receive only the explicitly marked offline-compatible recommendations; Microsoft accounts receive the full recommended list. User-added servers remain visible.
- Updates are checked before the main launcher window opens. When an update is available, the separate startup update window requires the player to start the update; the in-launcher periodic update modal is no longer used.

Build verification: not completed in this environment because npm dependency installation timed out; run `cd launcher && npm ci && npm run build` on a machine with npm registry access.
