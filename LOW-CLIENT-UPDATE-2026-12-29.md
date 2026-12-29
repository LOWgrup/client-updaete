# LOW CLIENT update – 2026-12-29

## Added
- Added an optional FOV Adjustment module to the in-game LOW CLIENT Mods menu.
- The FOV module has a 30°–110° slider and is disabled by default, preserving the vanilla FOV until enabled.
- Added three free gift capes to the cosmetics catalogue: LOW CLIENT Gift - Royal, Pulse, and Nova.
- Added cape textures and catalogue preview images for all three gift capes.
- Gift capes are marked with a LOW CLIENT GIFT badge in the Appearance > Capes section and remain selectable through the existing cape flow.
- Updated the canonical cosmetics generator and built backend catalogue/public assets so future regeneration keeps the three gift capes.

## Validation
- Cosmetics generator syntax check passed.
- Backend asset build passed: 99 cosmetics prepared.
- Catalogue checks passed for the three gift capes, their textures, and thumbnails.
- Gradle compilation could not be run because the required Gradle distribution was not cached and network access was unavailable.
- Launcher TypeScript build could not be run because launcher dependencies are not installed in this environment.


## 2026-12-29 — Cosmetics, translations and FOV

- Added eight LOW CLIENT Gift capes: Ice, Shadow, Cyber, Sunset, Toxic, Galaxy, Cherry and Aqua.
- Regenerated cape textures, thumbnails and the backend cosmetics catalog.
- Fixed missing Royal, Prism and Void subscription-cape labels in all six game languages.
- Enabled the existing Client Settings module so its FOV slider is available in the LOW CLIENT menu; the slider writes to Minecraft's native FOV option.
