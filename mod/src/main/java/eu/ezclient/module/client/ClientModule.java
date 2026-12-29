package eu.ezclient.module.client;

import com.google.gson.JsonElement;
import com.google.gson.JsonPrimitive;
import eu.ezclient.module.Module;
import eu.ezclient.module.setting.BoolSetting;
import eu.ezclient.module.setting.SliderSetting;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.function.Supplier;
import net.minecraft.client.Minecraft;
import net.minecraft.client.Options;
import net.minecraft.world.item.Items;

/** LOW-CLIENT-Einstellungen (auch über das ESC-Menü): Sicht, Namensschild, Steuerung. */
public final class ClientModule extends Module {
	private final BoolSetting ownName;
	private final BoolSetting ownBadge;
	private final SliderSetting badgeGap;

	public ClientModule() {
		super("client", Category.CLIENT, Items.NETHER_STAR, true);
		add(new VanillaSlider("fov", 70, 30, 110, 1, v -> String.valueOf(Math.round(v)), ClientModule::fov, ClientModule::setFov));
		//#if MC >= 1.16
		add(new VanillaSlider("fov_effects", 1, 0, 1, 0.05f, ClientModule::percent, ClientModule::fovEffects, ClientModule::setFovEffects));
		//#endif
		add(new VanillaSlider("brightness", 0.5f, 0, 1, 0.05f, ClientModule::percent, ClientModule::brightness, ClientModule::setBrightness));
		add(new VanillaToggle("view_bobbing", true, ClientModule::bobbing, ClientModule::setBobbing));
		add(new VanillaToggle("auto_jump", false, ClientModule::autoJump, ClientModule::setAutoJump));
		ownName = add(new BoolSetting("own_name", true));
		ownBadge = add(new BoolSetting("own_badge", true));
		badgeGap = add(new SliderSetting("badge_gap", 2, 1, 4, 1, v -> String.valueOf(Math.round(v))));
	}

	public boolean ownName() {
		return enabled() && ownName.on();
	}

	public boolean ownBadge() {
		return enabled() && ownBadge.on();
	}

	/** Leerzeichen zwischen Logo und Name. */
	public int badgeGap() {
		return Math.round(badgeGap.value());
	}

	private static String percent(float value) {
		return Math.round(value * 100) + "%";
	}

	// ---------- Minecrafts eigene Optionen (bis 1.18 Felder, ab 1.19 Methoden) ----------

	private static Options options() {
		return Minecraft.getInstance().options;
	}

	private static float fov() {
		//#if MC >= 1.19
		return options().fov().get();
		//#else
		//$$ return (float) options().fov;
		//#endif
	}

	private static void setFov(float value) {
		//#if MC >= 1.19
		options().fov().set(Math.round(value));
		//#else
		//$$ options().fov = Math.round(value);
		//#endif
		options().save();
	}

	//#if MC >= 1.16
	private static float fovEffects() {
		//#if MC >= 1.19
		return options().fovEffectScale().get().floatValue();
		//#else
		//$$ return (float) options().fovEffectScale;
		//#endif
	}

	private static void setFovEffects(float value) {
		//#if MC >= 1.19
		options().fovEffectScale().set((double) value);
		//#else
		//$$ options().fovEffectScale = value;
		//#endif
	}
	//#endif

	private static float brightness() {
		//#if MC >= 1.19
		return options().gamma().get().floatValue();
		//#else
		//$$ return (float) options().gamma;
		//#endif
	}

	private static void setBrightness(float value) {
		//#if MC >= 1.19
		options().gamma().set((double) value);
		//#else
		//$$ options().gamma = value;
		//#endif
	}

	private static boolean bobbing() {
		//#if MC >= 1.19
		return options().bobView().get();
		//#else
		//$$ return options().bobView;
		//#endif
	}

	private static void setBobbing(boolean value) {
		//#if MC >= 1.19
		options().bobView().set(value);
		//#else
		//$$ options().bobView = value;
		//#endif
	}

	private static boolean autoJump() {
		//#if MC >= 1.19
		return options().autoJump().get();
		//#else
		//$$ return options().autoJump;
		//#endif
	}

	private static void setAutoJump(boolean value) {
		//#if MC >= 1.19
		options().autoJump().set(value);
		//#else
		//$$ options().autoJump = value;
		//#endif
	}

	/** Regler, der direkt eine Minecraft-Option liest und schreibt (options.txt speichert sie). */
	private static final class VanillaSlider extends SliderSetting {
		private final Supplier<Float> getter;
		private final Consumer<Float> setter;
		private final float fallback;

		VanillaSlider(String id, float fallback, float min, float max, float step, Function<Float, String> format,
				Supplier<Float> getter, Consumer<Float> setter) {
			super(id, fallback, min, max, step, format);
			this.fallback = fallback;
			this.getter = getter;
			this.setter = setter;
		}

		@Override
		public float value() {
			return getter.get();
		}

		@Override
		public Float get() {
			return getter.get();
		}

		@Override
		public void set(Float value) {
			setter.accept(value);
		}

		@Override
		public void reset() {
			setter.accept(fallback);
		}

		@Override
		public JsonElement write() {
			return new JsonPrimitive(value());
		}

		@Override
		public void read(JsonElement json) {
			// Minecraft ist die Quelle: nichts aus modules.json zurückschreiben
		}
	}

	private static final class VanillaToggle extends BoolSetting {
		private final Supplier<Boolean> getter;
		private final Consumer<Boolean> setter;
		private final boolean fallback;

		VanillaToggle(String id, boolean fallback, Supplier<Boolean> getter, Consumer<Boolean> setter) {
			super(id, fallback);
			this.fallback = fallback;
			this.getter = getter;
			this.setter = setter;
		}

		@Override
		public boolean on() {
			return getter.get();
		}

		@Override
		public Boolean get() {
			return getter.get();
		}

		@Override
		public void set(Boolean value) {
			setter.accept(value);
			options().save();
		}

		@Override
		public void toggle() {
			set(!on());
		}

		@Override
		public void reset() {
			set(fallback);
		}

		@Override
		public JsonElement write() {
			return new JsonPrimitive(on());
		}

		@Override
		public void read(JsonElement json) {
			// Minecraft ist die Quelle: nichts aus modules.json zurückschreiben
		}
	}
}
