package eu.ezclient.feature;

import eu.ezclient.EzClient;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;

/** Writes real in-game FPS samples only when the launcher explicitly starts a benchmark. */
public final class FpsBenchmark {
    private static boolean initialized;
    private static boolean disabled;
    private static Path output;
    private static long startedAt;
    private static long lastSampleAt;
    private static long durationMs = 60_000L;

    private FpsBenchmark() {}

    public static void tick(int fps) {
        if (disabled) return;
        if (!initialized && !initialize()) return;
        long now = System.currentTimeMillis();
        if (now - startedAt > durationMs) {
            disabled = true;
            return;
        }
        if (lastSampleAt != 0L && now - lastSampleAt < 1000L) return;
        lastSampleAt = now;
        String line = "{\"timestamp\":" + now + ",\"fps\":" + Math.max(0, fps) + "}" + System.lineSeparator();
        try {
            Files.write(output, line.getBytes(StandardCharsets.UTF_8), StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (Exception error) {
            disabled = true;
            EzClient.LOGGER.warn("LOW CLIENT FPS benchmark could not write samples", error);
        }
    }

    private static boolean initialize() {
        initialized = true;
        String file = System.getProperty("lowclient.benchmark.file", "").trim();
        if (file.isEmpty()) {
            disabled = true;
            return false;
        }
        try {
            output = Paths.get(file);
            String duration = System.getProperty("lowclient.benchmark.durationMs", "60000");
            durationMs = Math.max(10_000L, Math.min(300_000L, Long.parseLong(duration)));
            Path parent = output.getParent();
            if (parent != null) Files.createDirectories(parent);
            startedAt = System.currentTimeMillis();
            return true;
        } catch (Exception error) {
            disabled = true;
            EzClient.LOGGER.warn("LOW CLIENT FPS benchmark could not initialize", error);
            return false;
        }
    }
}
