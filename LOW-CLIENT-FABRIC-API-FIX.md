# LOW CLIENT - Fabric API dependency fix

## Problem
The launcher could incorrectly treat an empty/incomplete automatic-mod pack as checked for one hour. In that state it could skip retrying Fabric API, even though the bundled LOW CLIENT Fabric mod declares Fabric API as a required dependency.

## Changes
- Checks active JAR files in the profile's `mods` folder for `fabric.mod.json` with `id: fabric-api`.
- Bypasses the one-hour pack cache whenever Fabric API is missing on Fabric profiles.
- Does not mark the pack as successfully checked if the required Fabric API version is unavailable.
- Retries the missing dependency on the next launch instead of keeping a false successful cache entry.
- Keeps the Fabric API dependency required; it is not hidden or made optional.

## Build status
The source change was made, but `npm run build` could not complete in this environment because the installed dependencies are incomplete (`@types/node` is missing). This ZIP is source code, not a verified Windows installer.
