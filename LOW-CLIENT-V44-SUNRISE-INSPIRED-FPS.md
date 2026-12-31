# LOW CLIENT v44 — Sunrise-inspired FPS update

## What this update actually ports

The Sunrise source is a separate Rust-native Minecraft client/runtime. Its renderer, chunk streaming,
GPU-driven indirect drawing, and asynchronous occlusion pipeline cannot be dropped into this Fabric
Java mod as standalone files: they depend on Sunrise's own world, renderer, GPU resource model,
and engine APIs. This update therefore does not claim to reproduce Sunrise's benchmark FPS.

This source update adds two version-tolerant controls to both the modern and Legacy FPS Boost modules:

- Disable VSync: writes Minecraft's own `enableVsync` option through reflection, without compile-time
  dependence on a single Minecraft mapping.
- Simulation distance: exposes the vanilla `simulationDistance` option where the target version has it.
  Older versions that do not expose this option safely ignore the control.

Existing controls remain in place: clouds, entity shadows, render distance, FPS cap, particles,
entity distance, and biome blend.

## Sunrise techniques reviewed for a future native/renderer implementation

1. Worker-based chunk meshing and streaming, keeping mesh construction away from the render thread.
2. Reused per-worker scratch buffers and mesh allocation pools to reduce allocator churn.
3. Entity and particle occlusion snapshots, with version stamps so stale asynchronous results are discarded.
4. GPU-driven section culling and indirect draw generation. This is renderer-level work and is not
   portable to a normal Fabric mixin without replacing or deeply integrating with the target renderer.
5. Leaf-face culling performed while meshing from padded block snapshots.

## Honest compatibility boundary

- This update does not copy Sunrise's Rust game engine or GPU renderer.
- It does not promise Sunrise-equivalent FPS. Matching those results would require comparable engine
  architecture and repeatable tests on the same hardware, world, render distance, and settings.
- The new options are conservative vanilla settings. On versions without a matching option, reflection
  fails closed and the rest of FPS Boost remains available.

## Build verification

The archive contains source changes only. A full Gradle build across all Minecraft versions must be
run on a machine with the configured Gradle/Minecraft repositories reachable. Do not treat ZIP creation
or source inspection as a successful game build.
