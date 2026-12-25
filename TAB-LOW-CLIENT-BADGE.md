# LOW CLIENT Tab Badge

- Adds a gold `LC` prefix beside the local player's name in the Minecraft player list (shown with the Tab key).
- Keeps the existing in-world name badge unchanged.
- The launcher icon is available at `launcher/assets/icon.png` and is already used by the launcher. The tab/player-name component is text-based; rendering the full PNG as an inline tab icon requires a version-specific custom font/texture implementation, so this change intentionally uses the matching gold `LC` text badge rather than a broken image glyph.

Build verification was not run in this environment.
