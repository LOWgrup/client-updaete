package eu.ezclient.module.client;

import eu.ezclient.module.Module;
import eu.ezclient.module.setting.BoolSetting;
import eu.ezclient.module.setting.ChoiceSetting;
import java.util.List;
import net.minecraft.ChatFormatting;
import net.minecraft.world.item.Items;
import org.jspecify.annotations.Nullable;

/** Abo-Extras: Namensfarbe und 3 Capes (Low+), 4 Capes (Ultra), 6 Capes, und bewegtes Cape (Ultimate). */
public final class PlanModule extends Module {
	/** 0 = kein Abo, 1 = plus, 2 = ultra, 3 = ultimate (vom Launcher) */
	public static final int RANK = List.of("plus", "ultra", "ultimate").indexOf(System.getProperty("lowclient.plan", "")) + 1;

	private final ChoiceSetting color = new ChoiceSetting("lc_color", "lc_off",
		List.of("lc_off", "lc_red", "lc_gold", "lc_green", "lc_aqua", "lc_pink"));
	private final ChoiceSetting cape = new ChoiceSetting("lc_cape", "lc_off", capes(RANK));
	private final BoolSetting animated = new BoolSetting("lc_animated", false);

	/** Low+ = die ersten 3, Ultra = die ersten 4, Ultimate = alle 6 */
	private static List<String> capes(int rank) {
		List<String> all = List.of("lc_off", "lc_ice", "lc_moon", "lc_flame", "lc_cross", "lc_ghast", "lc_crewmate");
		return all.subList(0, 1 + new int[] {0, 3, 4, 6}[rank]);
	}

	public PlanModule() {
		super("lc_plan", Category.CLIENT, Items.NETHER_STAR, true);
		if (RANK >= 1) add(color);
		if (RANK >= 1) add(cape);
		if (RANK >= 3) add(animated);
	}

	public @Nullable ChatFormatting nameColor() {
		if (!enabled() || RANK < 1) return null;
		return switch (color.get()) {
			case "lc_red" -> ChatFormatting.RED;
			case "lc_gold" -> ChatFormatting.GOLD;
			case "lc_green" -> ChatFormatting.GREEN;
			case "lc_aqua" -> ChatFormatting.AQUA;
			case "lc_pink" -> ChatFormatting.LIGHT_PURPLE;
			default -> null;
		};
	}

	/** Gewähltes Cape aus dem Paket (null = keins). */
	public @Nullable String cape() {
		return !enabled() || RANK < 1 || cape.is("lc_off") ? null : cape.get();
	}

	public boolean animated() {
		return RANK >= 3 && animated.on();
	}
}
