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
		if (design.equals("lc_sunset")) {
			int base = mix(0xFF35145D, 0xFFFF8A42, wave);
			if (y > 23 && (x + frame * 2) % 11 < 2) return 0xFFFFD27A;
			return base;
		}
		if (design.equals("lc_night") || design.equals("lc_void")) {
			// Parallax-like star field with a slowly shifting glow.
			int star = (x * 7 + y * 13) % (design.equals("lc_void") ? 17 : 23);
			if (star == 0 || (x + frame * 3) % 29 == 0 && y % 5 == 0)
				return mix(0xFF9AA8FF, 0xFFFFFFFF, (float) (0.5 + 0.5 * Math.cos(x * 0.4 + phase)));
			return design.equals("lc_void") ? mix(0xFF100B2B, 0xFF46206D, wave) : mix(0xFF070B1E, 0xFF26366F, y / 31f);
		}
		if (design.equals("lc_royal")) {
			if (y >= 10 && y <= 22 && Math.abs(x - 31.5) < 2.5) return 0xFFFFE49A;
			if ((x + y) % 19 < 2) return 0xFFFFD45E;
			return mix(0xFF24123F, 0xFF9A6B22, wave);
		}
		if (design.equals("lc_prism")) {
			float hue = (float) ((x / 63.0 + y / 32.0 + frame / (double) FRAMES) % 1.0);
			int r = (int) (127 + 127 * Math.sin(hue * Math.PI * 2));
			int g = (int) (127 + 127 * Math.sin(hue * Math.PI * 2 + 2.1));
			int b = (int) (127 + 127 * Math.sin(hue * Math.PI * 2 + 4.2));
			return 0xFF000000 | r << 16 | g << 8 | b;
		}
		return mix(0xFF062D3D, 0xFF38F0C0, wave);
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
