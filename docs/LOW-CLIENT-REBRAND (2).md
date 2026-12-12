# LOW CLIENT v4: home page partners

## What changed in v4

- The news section ("Haberler") is no longer on the home page. The news data and the backend endpoint are unchanged;
  only the home page stopped showing them.
- The same place now shows **Our partners** (translated in all six languages). The first partner is **Craft Frostia**
  (`play.craftfrostia.net`) with the dragon logo at `launcher/assets/partners/craftfrostia.png`.
- Clicking a partner starts Minecraft and joins its server. It uses the same join path as the server list.
  The card is disabled while the game is starting or running.
- To add a partner, add an entry to `PARTNERS` in `launcher/src/renderer/app.ts` and put its logo in
  `launcher/assets/partners/`.

## Verification (v4)

- `launcher`: `npm run build` passes; the logo is copied into `dist/renderer/assets/partners/`.
- Home page DOM test: 24/24 checks in English and Turkish (news gone, title, card content, logo, join call,
  disabled state while running).
- Earlier launcher UI suites re-run: profiles 22/22 and 5/5, cape grid 14/14.

## Not verified

- Joining the live server with a real account. This needs a signed-in Microsoft account and the approved client ID.

---

# LOW CLIENT v3: capes

## What changed in v3

- **Cape tab** now has three groups in one grid: a **Random cape** card, the **Minecraft capes** of the signed-in account
  (read from the Mojang profile, with their textures), and the **LOW CLIENT capes** (the catalog, which the client gives
  to every signed-in account).
- **Only one cape is visible at a time.** Choosing a Minecraft cape sets it as the account's active cape through
  Mojang's `capes/active` endpoints and clears the LOW cape on the server. Choosing a LOW cape hides the active
  Minecraft cape. "None" clears both.
- **Random cape:** when it is on, a new cape is drawn from all owned capes (Minecraft capes and LOW capes; own uploads
  are not in the pool) before every game start. Choosing any specific cape turns random off.
- **Ownership:** the server already accepts only catalog capes, and Mojang enforces ownership of Minecraft capes.
  No server or mod change was needed. When the server has no cape for a player, the mod keeps the vanilla cape, so an
  active Minecraft cape shows in game for everyone.

## Verification (v3)

- `launcher`: `npm run build` passes.
- Main-process cape logic with a mocked Mojang, Xbox and cosmetics server: 18/18 checks (listing, owned-only rule,
  one-visible-cape rule, Mojang-before-server order, no server change when Mojang refuses, random pool, offline accounts).
- Renderer cape grid in a DOM simulation with the 3D preview stubbed: 14/14 checks.
- Earlier suites re-run on the new code: profile UI 22/22 and 5/5, profile and login logic 40/40 and 4/4.

## Not verified

- Switching a real Minecraft cape. This needs the approved Azure client ID and a real account; the endpoints were
  checked against Mojang's published API description, not against a live account.
- How the random cape feels in a real game session.

---

# LOW CLIENT v2: device-code sign-in and game profiles

## What changed in v2

- **Microsoft sign-in uses the device code flow.** The launcher shows a short code and opens
  https://www.microsoft.com/link; the player enters the code there. The old redirect/PKCE window is gone.
  The Azure app must have **Allow public client flows** set to Yes. Minecraft services still require
  Mojang's approval of the client ID. Until then the launcher shows "Mojang has not approved the LOW CLIENT
  Azure app yet", which is expected and not a code problem.
- **Game profiles** (modelled on Lunar's profile idea). A profile has a name, a Minecraft version, an optional
  memory setting, and its own folder (`instances/<profile id>`) with mods, configs, worlds and options.
  - Create, edit, select, play.
  - Duplicate copies mods, config, resource packs, shader packs and options. Worlds are not copied.
  - Delete removes the profile folder, including its worlds, after a confirmation.
  - A profile cannot be edited or deleted while its game is running.
  - The home picker and the Mods page follow the active profile.
  - Play without any profile opens the new-profile editor.
- **Existing data is kept.** On the first start, every old version folder (`instances/<version>`) becomes a
  profile with the same ID, so its mods and worlds are still there. The last used version is active.
- The account card that was previously called "Profil" was replaced by the Profiles page. The account is still
  shown in the top bar.
- The in-game main-menu label (bottom left) now reads "LOW CLIENT".
- Build fix from v1: `low-theme.css` is copied into `dist/renderer`.
- README: the Microsoft setup tutorial describes the device code flow, and a code block that had been changed by
  the rebrand (`wrangler d1 create`) is restored to a valid command.

## Verification (done in the build environment)

- `launcher`: `npm run build` (TypeScript main and renderer, bundle) passes.
- Main-process logic under Node, with a stand-in for Electron and mocked Microsoft, Xbox and Minecraft endpoints:
  - Existing data: 40/40 checks (profile create, validation, update, duplicate without worlds, delete, activation,
    migration of two old folders, every device-code outcome: pending, slow_down, declined, expired, cancel, a stale
    attempt not hiding a new code, and the full chain to a stored account).
  - Fresh install: 4/4 checks.
- Renderer in jsdom with a stubbed launcher API:
  - 22/22 checks: profile cards, active state, mods label, home picker, device-code window (show, copy, open,
    hide), new profile, select, delete with confirmation.
  - 5/5 checks with no profiles: empty message, Play opens the editor.
  - jsdom has no GPU, so the 3D preview is not rendered. The only runtime errors are WebGL ones from that.

## Not verified (needs Windows, a display, and a real Microsoft account)

- The Electron window and the visual layout of the Profiles page.
- A real Microsoft sign-in. This needs the Azure app with public client flows and Mojang's approval.
- Starting Minecraft from a profile folder, and building the Fabric and Legacy mods. The build environment has no Java
  compiler or Gradle/Maven access. The Java mod was not changed in v2 beyond the Discord application ID from v1.
- The Windows installer (`build-exe.bat`).

## Decisions and limits

- Internal identifiers are kept so existing installs and the build keep working: the AppData folder `.ezclient`,
  Java packages `eu.ezclient`, the mod ID `ezclient`, asset namespace `assets/ezclient`, cosmetic IDs and the
  `EZCLIENT_*` environment variables.
- The profile behaviour follows Lunar's idea. The exact behaviour of Dawn Client's profiles was not checked.
- Memory per profile is optional. Empty means the default from the settings.

## Still open (from `docs/CROSSPORT-NEXT-STEPS.md`)

- Port LOW's sidebar, dashboard and remaining pages into the Electron renderer (phase A).
- Consolidate the HUD across the 17 versions (phase B) and run release validation (phase C).
