package eu.ezclient.module.client;

import eu.ezclient.module.Module;
import eu.ezclient.module.setting.BoolSetting;
import eu.ezclient.module.setting.ChoiceSetting;
import java.util.ArrayList;
import java.util.List;
import net.minecraft.ChatFormatting;
import net.minecraft.world.item.Items;
import org.jspecify.annotations.Nullable;

/** Abo-Extras: Namensfarbe und 3 Capes (Low+), 4 Capes (Ultra), 6 Capes, und bewegtes Cape (Ultimate). */
public final class PlanModule extends Module {
	/** 0 = kein Abo, 1 = plus, 2 = ultra, 3 = ultimate (vom Launcher) */
	public static final int RANK = List.of("plus", "ultra", "ultimate").indexOf(System.getProperty("lowclient.plan", "")) + 1;

	/** Sahip olunan özellikler: paket + mağazadan tek tek alınanlar */
	private static final List<String> PERKS = List.of(System.getProperty("lowclient.perks", "").split(","));

	private final ChoiceSetting color = new ChoiceSetting("lc_color", "lc_off",
		List.of("lc_off", "lc_red", "lc_gold", "lc_green", "lc_aqua", "lc_pink"));
	private final ChoiceSetting cape = new ChoiceSetting("lc_cape", "lc_off", capes());
	private final BoolSetting animated = new BoolSetting("lc_animated", false);

	private static List<String> capes() {
		List<String> list = new ArrayList<>(List.of("lc_off"));
		for (String perk : PERKS) if (perk.startsWith("lc_")) list.add(perk);
		return list;
	}

	public PlanModule() {
		super("lc_plan", Category.CLIENT, Items.NETHER_STAR, true);
		if (PERKS.contains("color")) add(color);
		if (capes().size() > 1) add(cape);
		if (PERKS.contains("anim")) add(animated);
	}

	public @Nullable ChatFormatting nameColor() {
		if (!enabled() || !PERKS.contains("color")) return null;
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
		return !enabled() || cape.is("lc_off") ? null : cape.get();
	}

	public boolean animated() {
		return PERKS.contains("anim") && animated.on();
	}
}
