package eu.ezclient.cosmetics;

import com.mojang.blaze3d.platform.NativeImage;
import eu.ezclient.EzClient;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.resources.Identifier;

/** Die Capes aus dem Abo (Bilder in assets/ezclient/textures/plan_capes). */
final class PlanCapes {
	private static final int FRAMES = 16;
	private static final Map<String, Identifier> CACHE = new HashMap<>();

	private PlanCapes() {}

	static Identifier get(String design, boolean animated) {
		int frame = animated ? (int) (System.currentTimeMillis() / 120 % FRAMES) : -1;
		return CACHE.computeIfAbsent(design + "_" + frame, key -> create(design, key, frame));
	}

	private static Identifier create(String design, String key, int frame) {
		NativeImage image;
		try (InputStream in = PlanCapes.class.getResourceAsStream("/assets/ezclient/textures/plan_capes/" + design + ".png")) {
			if (in == null) throw new IOException("missing");
			image = NativeImage.read(in);
		} catch (IOException e) {
			EzClient.LOGGER.warn("Abo-Cape {} konnte nicht geladen werden", design, e);
			return null;
		}
		if (frame >= 0) shine(image, frame);
		Identifier id = EzClient.id("cosmetics/plan/" + key);
		//#if MC >= 1.21.5
		Minecraft.getInstance().getTextureManager().register(id, new DynamicTexture(() -> "ezclient " + key, image));
		//#else
		//$$ Minecraft.getInstance().getTextureManager().register(id, new DynamicTexture(image));
		//#endif
		return id;
	}

	/** Animation: ein heller Streifen läuft schräg über das Cape. */
	private static void shine(NativeImage image, int frame) {
		int band = frame * 48 / FRAMES - 8;
		for (int y = 0; y < image.getHeight(); y++) {
			for (int x = 0; x < image.getWidth(); x++) {
				if (Math.abs((x + y) % 48 - band) > 2) continue;
				CapeArt.set(image, x, y, brighten(CapeArt.get(image, x, y)));
			}
		}
	}

	/** Farbkanäle zur Hälfte Richtung Weiß, Alpha bleibt. */
	private static int brighten(int c) {
		return (c & 0xFF000000) | (((c & 0x00FEFEFE) >>> 1) + 0x007F7F7F);
	}
}
