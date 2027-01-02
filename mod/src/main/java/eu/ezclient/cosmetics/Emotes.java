package eu.ezclient.cosmetics;

import eu.ezclient.module.Modules;
import net.minecraft.client.Minecraft;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.particles.SimpleParticleType;

/** Mağaza emote'ları (B tuşu) ve parçacık efektleri. Sadece kendi ekranında görünür. */
public final class Emotes {
	private static long until;
	private static int ticks;

	private Emotes() {}

	public static void play() {
		if (Modules.PLAN.emote() != null) until = System.currentTimeMillis() + 4000;
	}

	public static void play(String id) {
		Modules.PLAN.setEnabled(true);
		Modules.PLAN.selectEmote(id);
		Modules.save();
		play();
	}

	public static boolean playing() {
		return System.currentTimeMillis() < until && Modules.PLAN.emote() != null;
	}

	public static void tick(Minecraft mc) {
		String effect = Modules.PLAN.effect();
		if (effect == null || mc.player == null || mc.level == null || ++ticks % 5 != 0) return;
		SimpleParticleType type = switch (effect) {
			case "fx_hearts" -> ParticleTypes.HEART;
			case "fx_notes" -> ParticleTypes.NOTE;
			case "fx_flames" -> ParticleTypes.FLAME;
			case "fx_stars" -> ParticleTypes.END_ROD;
			case "fx_sparkle" -> ParticleTypes.HAPPY_VILLAGER;
			default -> ParticleTypes.ENCHANT;
		};
		double angle = ticks * 0.3;
		//#if MC >= 1.15
		mc.level.addParticle(type, mc.player.getX() + Math.cos(angle) * 0.7, mc.player.getY() + 1.2,
			mc.player.getZ() + Math.sin(angle) * 0.7, 0, 0.02, 0);
		//#else
		//$$ mc.level.addParticle(type, mc.player.x + Math.cos(angle) * 0.7, mc.player.y + 1.2,
		//$$ mc.player.z + Math.sin(angle) * 0.7, 0, 0.02, 0);
		//#endif
	}
}
