# LOW CLIENT – UI and settings fixes

- Rebranded the visible HUD category, chat prefix, mod metadata and HUD logo to LOW / LOW CLIENT.
- Added a 3D Minecraft skin preview to the home hero area when a Microsoft profile skin is available.
- Restricted the native window drag region to the title/spacer area so the minimize, maximize and close buttons remain clickable.
- Fixed settings persistence by merging UI-editable fields into the existing settings object, preserving hardware scan and optimization state.
- Added settings load/save/apply error feedback and improved settings page sizing/scroll behavior.
- Added profile search and recent/name sorting; migrated language and selected-profile preferences to LOW-prefixed keys while retaining legacy-key fallback.
- Fixed the black launcher window when opening Mods or Settings: `useInvite()` needs the invite provider, which only mounted when the invite gate was enabled. The provider now always mounts; the invite and welcome screens still require INVITE_GATE_ENABLED.
- Removed the stray literal `\n` text from `index.html` that showed at the top of the window.
- Added an error boundary around the launcher and each page: a screen error now shows its message instead of a blank window.
- Added a "Popular servers" section at the top of the Servers page: live status, favorites, details and one-click join. Server list entries live in `FEATURED_SERVERS` (src/config.ts).
- Sidebar icons restyled (rocket, gamepad, puzzle, radio) with thinner strokes.
- Fixed the "bundled HUD mod missing" error: the HUD jars are now compiled into the launcher (include_bytes!), so no resource folder has to exist on disk. The HUD installs automatically on Fabric and Quilt for 1.21.4 and 26.3.
- Fabric API is installed before the HUD jar; if it cannot be installed the HUD jar is removed, and a HUD problem never blocks starting the game.
- The generic storage error now reads "Could not save a file" instead of "Could not save the account".

Internal HUD package IDs, Rust command names, and existing config filenames remain compatible with already-created Minecraft profiles. Visible labels and branding are LOW.

## Popular servers: logos, banners and more servers
- Popular servers now accept a banner photo (`banner`) and a square logo (`logo`) in `FEATURED_SERVERS` (src/config.ts). Files live in `public/servers/`. Without them the card keeps the colour gradient and letter mark.
- Hypixel, MCC Island, Complex Gaming, Wynncraft, EnchantedMC and Purple Prison use the banners and logos taken from the supplied screenshot.
- Added CubeCraft, Mineplex, The Hive, Minehut and 2b2t (11 visible servers, up from 6). Verify addresses before a public release.

## Server artwork and third-person name tag
- CubeCraft, Mineplex, The Hive, Minehut and 2b2t now have banners and logos (original artwork in public/servers). Replace them by overwriting the files with the same names, or point `banner`/`logo` in src/config.ts to other files.
- 1.21.4 HUD (client-mod): in third person (F5/F6) the local player's own name tag is always shown, followed by a gold "LC". Implemented in EntityRendererMixin (Yarn 1.21.4: EntityRenderer.hasLabel, EntityRenderer.getDisplayName). The 26.3 HUD does not have this yet.
- Added .github/workflows/build-hud.yml: GitHub builds client-mod (JDK 21) and client-mod-26 (JDK 25) and uploads the jars as artifacts.
- HUD menu for Fabric 1.21 to 1.21.11: 1.21.4 keeps the LOW HUD (Viento build). The other versions get HudFabric 1.1.0 (MIT, ABC_Nova), installed from the bundled prebuilt jars in src-tauri/resources/hudfabric/. Only one HUD jar is ever present in a profile.
