# LOW CLIENT FPS engine review update

## What this update actually changes
- Hooks the existing opt-in `FpsBenchmark` sampler into the client tick. It records the real in-game FPS reported by Minecraft once per second.
- Sampling is disabled by default. It only writes when the launcher starts Minecraft with:
  - `-Dlowclient.benchmark.file=<absolute-path-to-jsonl>`
  - Optional: `-Dlowclient.benchmark.durationMs=60000` (10,000–300,000 ms accepted).
- Adds `tools/compare-fps.py` to summarize average, median, 1st-percentile, minimum and maximum FPS from the JSONL samples.

## Important limits
This source tree does not contain a custom Minecraft renderer or an existing GPU/occlusion culling pipeline. The current `FpsBoostModule` changes supported vanilla graphics options; the Rust `low-fps-engine` adjusts priority for a verified Java process. Neither can safely be represented as GPU culling, occlusion culling, parallel chunk meshing, or draw-call batching.

Those four renderer-level features are **not claimed as implemented** in this update. Adding them properly requires a renderer integration/rewrite and per-version testing. This patch intentionally avoids invasive mixins that could crash the 17 supported Minecraft versions.

## Fair test procedure
1. Use the same PC, Minecraft version, world/seed, location, resolution, graphics settings, render distance and simulation distance.
2. Warm up each client for 60 seconds, then record for 60 seconds.
3. Repeat at least three times per client; alternate test order to reduce thermal/order bias.
4. Compare average and 1st-percentile FPS, not only the highest momentary FPS.
5. Do not compare the earlier Sunrise benchmark number directly with a LOW test from different hardware or settings.

Example:
`python tools/compare-fps.py low-run.jsonl --reference sunrise-run.jsonl`

The reference file must also be JSONL with one `{"fps": number}` object per line.
