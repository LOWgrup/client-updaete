# LOW CLIENT v45 — FPS engine integration

Both modern and Legacy FPS Boost modules now expose a Competitive Profile toggle. It applies
Minecraft's existing settings: clouds off, entity shadows off, VSync off, minimal particles,
simulation distance 4, biome blend 0 and entity distance scaling 50%.

Turning the profile off restores a conservative baseline: clouds/shadows on, VSync on, all
particles, simulation distance 6 and entity distance scaling 100%. This is not a full restore
of the user's exact previous settings; users should note their custom values before toggling.

Sunrise's Rust-native chunk streaming, worker mesh pools, asynchronous entity occlusion and
GPU-driven culling are coupled to Sunrise's own renderer/engine. They are not safely portable
as isolated files into this Fabric mod. This update does not claim to reproduce Sunrise's FPS.

Gradle compilation and in-game benchmarks have not been run here. Validate each supported
Minecraft version with the project's build scripts before release.
