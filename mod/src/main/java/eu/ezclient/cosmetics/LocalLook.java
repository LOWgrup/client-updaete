package eu.ezclient.cosmetics;

import com.mojang.blaze3d.platform.NativeImage;
import eu.ezclient.EzClient;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.resources.Identifier;
import org.jspecify.annotations.Nullable;

/** Eigener Skin und (ohne Anmeldung) eigenes Cape aus config/ezclient. Nur auf diesem Rechner sichtbar. */
public final class LocalLook {
	/** Ohne Sitzung vom Launcher kann nichts auf dem Server gespeichert werden. */
	public static final boolean OFFLINE = System.getProperty("ezclient.session", "").isEmpty();
	private static final Path DIR = FabricLoader.getInstance().getConfigDir().resolve("ezclient");
	private static final Path SKIN = DIR.resolve("skin.png");
	private static final Path CAPE = DIR.resolve("cape.png");
	private static final Path FILE = DIR.resolve("look.properties");
	private static final Properties PROPS = new Properties();

	private static @Nullable Identifier skin;
	private static @Nullable Identifier cape;
	private static boolean skinTried;
	private static boolean capeTried;
	private static int counter;

	static {
		if (Files.exists(FILE)) {
			try (InputStream in = Files.newInputStream(FILE)) {
				PROPS.load(in);
			} catch (IOException e) {
				EzClient.LOGGER.warn("look.properties ist nicht lesbar", e);
			}
		}
	}

	private LocalLook() {}

	private static void store() {
		try {
			Files.createDirectories(DIR);
			try (OutputStream out = Files.newOutputStream(FILE)) {
				PROPS.store(out, "LOW CLIENT");
			}
		} catch (IOException e) {
			EzClient.LOGGER.warn("look.properties konnte nicht gespeichert werden", e);
		}
	}

	public static boolean slim() {
		return "true".equals(PROPS.getProperty("slim"));
	}

	public static void toggleSlim() {
		PROPS.setProperty("slim", String.valueOf(!slim()));
		store();
	}

	/** "" = kein Cape, "local" = eigene Datei, sonst eine id vom Server. */
	public static String capeId() {
		return PROPS.getProperty("cape", "");
	}

	public static void setCapeId(@Nullable String id) {
		PROPS.setProperty("cape", id == null ? "" : id);
		store();
	}

	public static boolean hasCape() {
		return Files.exists(CAPE);
	}

	public static boolean hasSkin() {
		return Files.exists(SKIN);
	}

	public static @Nullable Identifier skin() {
		if (!skinTried) {
			skinTried = true;
			skin = register("skin", SKIN);
		}
		return skin;
	}

	public static @Nullable Identifier cape() {
		if (!capeTried) {
			capeTried = true;
			cape = register("cape", CAPE);
		}
		return cape;
	}

	private static @Nullable Identifier register(String kind, Path file) {
		if (!Files.exists(file)) return null;
		try {
			NativeImage image = CapeArt.load(file);
			Identifier location = EzClient.id("local/" + kind + "_" + counter++);
			//#if MC >= 1.21.5
			Minecraft.getInstance().getTextureManager().register(location, new DynamicTexture(() -> "ezclient " + kind, image));
			//#else
			//$$ Minecraft.getInstance().getTextureManager().register(location, new DynamicTexture(image));
			//#endif
			return location;
		} catch (IOException e) {
			EzClient.LOGGER.warn("{} konnte nicht geladen werden", file, e);
			return null;
		}
	}

	/** Skin-Datei (64×64 oder alt 64×32) übernehmen. */
	public static void setSkin(Path source) throws IOException {
		try (NativeImage in = CapeArt.load(source)) {
			if (in.getWidth() != 64 || (in.getHeight() != 64 && in.getHeight() != 32)) throw new IOException("size");
			try (NativeImage out = new NativeImage(64, 64, true)) {
				copy(in, out, 0, 0, 0, 0, 64, in.getHeight(), false);
				if (in.getHeight() == 32) {
					// altes Format: linkes Bein und linker Arm sind das gespiegelte rechte
					limb(out, 0, 16, 16, 48);
					limb(out, 40, 16, 32, 48);
				}
				// die innere Ebene darf nicht durchsichtig sein
				opaque(out, 0, 0, 32, 16);
				opaque(out, 0, 16, 64, 16);
				opaque(out, 16, 48, 32, 16);
				Files.createDirectories(DIR);
				out.writeToFile(SKIN);
			}
		}
		skinTried = false;
	}

	public static void removeSkin() throws IOException {
		Files.deleteIfExists(SKIN);
		skinTried = false;
	}

	public static void setCape(Path source) throws IOException {
		try (NativeImage in = CapeArt.load(source); NativeImage out = CapeArt.build(in)) {
			Files.createDirectories(DIR);
			out.writeToFile(CAPE);
		}
		capeTried = false;
		setCapeId("local");
	}

	private static void limb(NativeImage img, int fromX, int fromY, int toX, int toY) {
		// Ober- und Unterseite, dann die vier Seiten (außen und innen tauschen)
		copy(img, img, fromX + 4, fromY, toX + 4, toY, 4, 4, true);
		copy(img, img, fromX + 8, fromY, toX + 8, toY, 4, 4, true);
		copy(img, img, fromX + 8, fromY + 4, toX, toY + 4, 4, 12, true);
		copy(img, img, fromX + 4, fromY + 4, toX + 4, toY + 4, 4, 12, true);
		copy(img, img, fromX, fromY + 4, toX + 8, toY + 4, 4, 12, true);
		copy(img, img, fromX + 12, fromY + 4, toX + 12, toY + 4, 4, 12, true);
	}

	private static void copy(NativeImage from, NativeImage to, int fx, int fy, int tx, int ty, int w, int h, boolean mirror) {
		for (int y = 0; y < h; y++) {
			for (int x = 0; x < w; x++) CapeArt.set(to, tx + x, ty + y, CapeArt.get(from, fx + (mirror ? w - 1 - x : x), fy + y));
		}
	}

	private static void opaque(NativeImage img, int x0, int y0, int w, int h) {
		for (int y = y0; y < y0 + h; y++) {
			for (int x = x0; x < x0 + w; x++) CapeArt.set(img, x, y, CapeArt.get(img, x, y) | 0xFF000000);
		}
	}
}
