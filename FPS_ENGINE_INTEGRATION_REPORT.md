# LOW CLIENT FPS engine integration review

## What was present in the supplied LOW CLIENT archive

The archive already contains a LOW CLIENT-owned Rust sidecar (`launcher/native/low-fps-engine`) that:

- verifies that the target PID belongs to `java.exe` or `javaw.exe`;
- raises only that Minecraft process to `ABOVE_NORMAL` priority;
- requests disabling Windows EcoQoS execution-speed throttling for that process;
- is invoked after the launcher starts Minecraft, and does not change global power plans, registry settings, or services.

The launcher also already installs a Fabric performance stack where compatible builds exist: Sodium, Lithium, FerriteCore, EntityCulling, ImmediatelyFast, Dynamic FPS, Sodium Extra, More Culling, ModernFix, Noisium, Krypton and related options. The legacy loader path has a much smaller set because modern mods do not support those old versions.

## Change made in this package

Only the FPS launch configuration was changed in `launcher/src/main/game.ts`:

- removed forced experimental G1 tuning values (fixed region size, forced young-generation percentages, early marking threshold and tenuring overrides);
- kept G1GC and parallel reference processing;
- changed the GC pause target from 50 ms to a more conservative 100 ms;
- kept explicit-GC suppression.

Reason: the removed settings can increase GC work or behave poorly with small heaps and older CPUs. The revised profile is intended to reduce GC-related frame-time spikes; it is not a promise of higher average FPS.

## Why Sunrise's renderer was not copied

The supplied Sunrise repository is not a drop-in Java/Fabric performance library. It is a separate Minecraft-compatible game/client implementation with its own Rust renderer, world, chunk and gameplay layers. Its current `LICENSE` adds conditions to PolyForm Shield: a competing fork/product must publish the complete source for every release under the same terms, remain free (including its launcher/installer and features), and satisfy the stated identity/notice requirements. The LOW CLIENT archive contains paid-plan integration (`lowclient.plan`), so copying Sunrise-derived code into the branded LOW CLIENT product would require a careful licensing/product review and may not be permitted under those terms. This package therefore contains no Sunrise source or copied implementation.

## FPS expectations (not benchmark results)

There is no defensible fixed FPS number without the same PC, Minecraft version, world, render distance, resolution, mods and benchmark route. The change in this package is a GC-stability adjustment, so its expected average-FPS effect is **0–3%** in most cases, and it may be **0%** when the game is GPU-bound. It may reduce occasional GC-related stutters, but that must be measured.

The larger gains from Sodium/Lithium/culling are already part of the supplied LOW CLIENT mod pack where compatible. They cannot be counted again as gains from this small JVM change. The legacy 1.8.9–1.13.2 path should be benchmarked separately.

## Validation status

A Gradle build was attempted for Minecraft 1.21.11, but the environment could not resolve `services.gradle.org` (`UnknownHostException`). Therefore this package has **not** been compile-verified here. Run the project's Windows build scripts with network access before publishing, then compare at least three repeat runs per preset and report median FPS plus 1% low.
