package eu.ezclient.module.client;

import eu.ezclient.module.Module;
import eu.ezclient.module.setting.BoolSetting;
import eu.ezclient.module.setting.ChoiceSetting;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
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
		colors());
	private final ChoiceSetting cape = new ChoiceSetting("lc_cape", "lc_off", capes());
	private final ChoiceSetting emote = new ChoiceSetting("lc_emote", "lc_off", owned("emote_"));
	private final ChoiceSetting effect = new ChoiceSetting("lc_effect", "lc_off", owned("fx_"));
	private final ChoiceSetting pet = new ChoiceSetting("lc_pet", "lc_off", owned("pet_"));
	private final BoolSetting animated = new BoolSetting("lc_animated", false);

	private static List<String> capes() {
		List<String> list = new ArrayList<>(List.of("lc_off"));
		for (String perk : PERKS) if (perk.startsWith("lc_")) list.add(perk);
		return list;
	}

	private static List<String> owned(String prefix) {
		List<String> list = new ArrayList<>(List.of("lc_off"));
		for (String perk : PERKS) if (perk.startsWith(prefix)) list.add(perk);
		return list;
	}

	private static List<String> colors() {
		List<String> list = owned("color_");
		if (PERKS.contains("color")) list.addAll(List.of("lc_red", "lc_gold", "lc_green", "lc_aqua", "lc_pink"));
		return list;
	}

	public @Nullable String emote() {
		return !enabled() || emote.is("lc_off") ? null : emote.get();
	}

	/** Emote seçimleri artık ayarlarda değil, B tuşuyla açılan hızlı menüde yapılır. */
	public List<String> emoteChoices() {
		return owned("emote_").stream().filter(id -> !id.equals("lc_off")).collect(Collectors.toList());
	}

	public void selectEmote(String id) {
		if (emote.choices.contains(id)) emote.set(id);
	}

	public @Nullable String effect() {
		return !enabled() || effect.is("lc_off") ? null : effect.get();
	}

	/** Model id des Begleiters (ohne "pet_"). */
	public @Nullable String pet() {
		return !enabled() || pet.is("lc_off") ? null : pet.get().substring(4);
	}

	public PlanModule() {
		super("lc_plan", Category.CLIENT, Items.NETHER_STAR, true);
		if (colors().size() > 1) add(color);
		if (owned("fx_").size() > 1) add(effect);
		if (owned("pet_").size() > 1) add(pet);
		if (capes().size() > 1) add(cape);
		if (PERKS.contains("anim")) add(animated);
	}

	public @Nullable ChatFormatting nameColor() {
		if (!enabled()) return null;
		return switch (color.get()) {
			case "lc_red" -> ChatFormatting.RED;
			case "lc_gold" -> ChatFormatting.GOLD;
			case "lc_green" -> ChatFormatting.GREEN;
			case "lc_aqua" -> ChatFormatting.AQUA;
			case "lc_pink" -> ChatFormatting.LIGHT_PURPLE;
			case "color_blue" -> ChatFormatting.BLUE;
			case "color_purple" -> ChatFormatting.DARK_PURPLE;
			case "color_teal" -> ChatFormatting.DARK_AQUA;
			case "color_crimson" -> ChatFormatting.DARK_RED;
			case "color_white" -> ChatFormatting.WHITE;
			case "color_forest" -> ChatFormatting.DARK_GREEN;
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
