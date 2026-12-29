package eu.ezclient.cosmetics;

import com.mojang.blaze3d.platform.NativeImage;
import eu.ezclient.EzClient;
import java.util.HashMap;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.resources.Identifier;

/** Die Capes aus dem Abo, im Code gezeichnet (keine Bilddateien nötig). */
final class PlanCapes {
	private static final int FRAMES = 16;
	private static final Map<String, Identifier> CACHE = new HashMap<>();

	private PlanCapes() {}

	static Identifier get(String design, boolean animated) {
		int frame = animated ? (int) (System.currentTimeMillis() / 120 % FRAMES) : 0;
		return CACHE.computeIfAbsent(design + "_" + frame, key -> create(design, key, frame));
	}

	private static Identifier create(String design, String key, int frame) {
		NativeImage image = new NativeImage(64, 32, true);
		for (int y = 0; y < 32; y++) {
			for (int x = 0; x < 64; x++) CapeArt.set(image, x, y, pixel(design, x, y, frame));
		}
		Identifier id = EzClient.id("cosmetics/plan/" + key);
		//#if MC >= 1.21.5
		Minecraft.getInstance().getTextureManager().register(id, new DynamicTexture(() -> "ezclient " + key, image));
		//#else
		//$$ Minecraft.getInstance().getTextureManager().register(id, new DynamicTexture(image));
		//#endif
		return id;
	}

	private static int pixel(String design, int x, int y, int frame) {
		double phase = frame * 2 * Math.PI / FRAMES;
		float wave = (float) (0.5 + 0.5 * Math.sin(y * 0.4 + x * 0.3 - phase));
		if (design.equals("lc_sunset")) return mix(0xFF5B1E7A, 0xFFFF9A3C, wave);
		if (design.equals("lc_night")) {
			// Sterne: feste Positionen, die versetzt funkeln
			if ((x * 7 + y * 13) % 23 == 0) return mix(0xFF6A78B0, 0xFFFFFFFF, (float) (0.5 + 0.5 * Math.cos(x + phase)));
			return mix(0xFF070B1E, 0xFF1B2555, y / 31f);
		}
		return mix(0xFF0B2A3D, 0xFF3CF0A8, wave);
	}

	private static int mix(int a, int b, float t) {
		int out = 0xFF000000;
		for (int shift = 0; shift <= 16; shift += 8) {
			int from = a >> shift & 255;
			out |= Math.round(from + ((b >> shift & 255) - from) * t) << shift;
		}
		return out;
	}
}
