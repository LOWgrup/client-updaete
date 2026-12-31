package eu.ezclient.module.client;

import eu.ezclient.module.Module;
import eu.ezclient.module.setting.BoolSetting;
import eu.ezclient.module.setting.SliderSetting;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import eu.ezclient.Ez;
import net.minecraft.item.ItemStack;
import net.minecraft.item.Items;

/** LOW CLIENT performance controls backed by Minecraft's own options. */
public final class FpsBoostModule extends Module {
	public FpsBoostModule() {
		super("fps_boost", Category.CLIENT, new ItemStack(Items.REDSTONE), true);
		add(new VanillaToggle("fps_clouds", false,
			() -> !readBooleanOption("cloudStatus", true), value -> writeOption("cloudStatus", !value)));
		add(new VanillaToggle("fps_entity_shadows", false,
			() -> readBooleanOption("entityShadows", true), value -> writeOption("entityShadows", value)));
		add(new VanillaSlider("fps_render_distance", 8, 2, 32, 1,
			v -> Math.round(v) + " chunks", () -> readNumberOption("renderDistance", 8),
			value -> writeOption("renderDistance", Math.round(value))));
		add(new VanillaSlider("fps_limit", 120, 30, 260, 5,
			v -> Math.round(v) + " FPS", () -> readNumberOption("framerateLimit", 120),
			value -> writeOption("framerateLimit", Math.round(value))));
		add(new VanillaToggle("fps_competitive_profile", false,
			FpsBoostModule::isCompetitiveProfile,
			FpsBoostModule::applyCompetitiveProfile));
		add(new VanillaToggle("fps_disable_vsync", true,
			() -> !readBooleanOption("enableVsync", false), value -> writeOption("enableVsync", !value)));
		add(new VanillaSlider("fps_simulation_distance", 6, 2, 12, 1,
			v -> Math.round(v) + " chunks", () -> readNumberOption("simulationDistance", 6),
			value -> writeOption("simulationDistance", Math.round(value))));
		add(new VanillaToggle("fps_minimal_particles", false,
			() -> "MINIMAL".equals(readEnumOption("particles", "ALL")),
			value -> writeEnumOption("particles", value ? "MINIMAL" : "ALL")));
		add(new VanillaSlider("fps_entity_distance", 0.75f, 0.5f, 1.0f, 0.05f,
			v -> Math.round(v * 100) + "%", () -> readNumberOption("entityDistanceScaling", 0.75f),
			value -> writeOption("entityDistanceScaling", value)));
		add(new VanillaSlider("fps_biome_blend", 0, 0, 7, 1,
			v -> Math.round(v) + " px", () -> readNumberOption("biomeBlendRadius", 0),
			value -> writeOption("biomeBlendRadius", Math.round(value))));
	}

	private static Object options() { return Ez.mc().options; }

	private static void saveOptions() {
		try { Ez.mc().options.getClass().getMethod("save").invoke(Ez.mc().options); }
		catch (Exception ignored) { }
	}


	/**
	 * Applies a conservative PvP profile using Minecraft's own options.
	 * This avoids invasive renderer hooks and works across preprocessed source sets.
	 */
	private static boolean isCompetitiveProfile() {
		return !readBooleanOption("cloudStatus", true)
			&& !readBooleanOption("entityShadows", true)
			&& !readBooleanOption("enableVsync", true)
			&& "MINIMAL".equals(readEnumOption("particles", "ALL"))
			&& readNumberOption("simulationDistance", 6) <= 6
			&& readNumberOption("biomeBlendRadius", 0) <= 1;
	}

	private static void applyCompetitiveProfile(boolean enabled) {
		if (enabled) {
			writeOption("cloudStatus", false);
			writeOption("entityShadows", false);
			writeOption("enableVsync", false);
			writeEnumOption("particles", "MINIMAL");
			writeOption("simulationDistance", 4);
			writeOption("biomeBlendRadius", 0);
			writeOption("entityDistanceScaling", 0.5f);
		} else {
			writeOption("cloudStatus", true);
			writeOption("entityShadows", true);
			writeOption("enableVsync", true);
			writeEnumOption("particles", "ALL");
			writeOption("simulationDistance", 6);
			writeOption("biomeBlendRadius", 0);
			writeOption("entityDistanceScaling", 1.0f);
		}
	}

	private static Object optionValue(String name) {
		Object opts = options();
		try {
			Object option = opts.getClass().getMethod(name).invoke(opts);
			try { return option.getClass().getMethod("get").invoke(option); }
			catch (NoSuchMethodException ignored) { return option; }
		} catch (Exception ignored) {
			try { return opts.getClass().getField(name).get(opts); }
			catch (Exception ignoredAgain) {
				if (name.equals("cloudStatus")) {
					try { return opts.getClass().getField("clouds").get(opts); }
					catch (Exception ignoredThird) { return null; }
				}
				return null;
			}
		}
	}

	private static boolean readBooleanOption(String name, boolean fallback) {
		Object value = optionValue(name);
		if (value instanceof Boolean) return (Boolean) value;
		if (value instanceof Enum<?>) return !((Enum<?>) value).name().equalsIgnoreCase("OFF");
		return fallback;
	}

	private static float readNumberOption(String name, float fallback) {
		Object value = optionValue(name);
		return value instanceof Number ? ((Number) value).floatValue() : fallback;
	}

	private static Object convert(Class<?> type, Object value) {
		if (type.isEnum() && value instanceof Boolean) {
			String wanted = (Boolean) value ? "FANCY" : "OFF";
			for (Object constant : type.getEnumConstants())
				if (((Enum<?>) constant).name().equalsIgnoreCase(wanted)) return constant;
			for (Object constant : type.getEnumConstants())
				if (((Enum<?>) constant).name().equalsIgnoreCase((Boolean) value ? "FAST" : "OFF")) return constant;
		}
		if (value instanceof Number && (type == int.class || type == Integer.class)) return ((Number) value).intValue();
		if (value instanceof Number && (type == float.class || type == Float.class)) return ((Number) value).floatValue();
		if (value instanceof Number && (type == double.class || type == Double.class)) return ((Number) value).doubleValue();
		return value;
	}

	private static String readEnumOption(String name, String fallback) {
		Object value = optionValue(name);
		return value instanceof Enum<?> ? ((Enum<?>) value).name() : fallback;
	}

	private static void writeEnumOption(String name, String wanted) {
		Object opts = options();
		try {
			Object option = opts.getClass().getMethod(name).invoke(opts);
			Object current = option.getClass().getMethod("get").invoke(option);
			if (current instanceof Enum<?>) {
				Class<?> enumType = current.getClass();
				for (Object constant : enumType.getEnumConstants()) {
					if (!((Enum<?>) constant).name().equalsIgnoreCase(wanted)) continue;
					for (Method method : option.getClass().getMethods()) {
						if (method.getName().equals("set") && method.getParameterCount() == 1
							&& method.getParameterTypes()[0].isAssignableFrom(enumType)) {
							method.invoke(option, constant);
							saveOptions();
							return;
						}
					}
				}
			}
		} catch (Exception ignored) { }
		try {
			Field field = opts.getClass().getField(name);
			if (field.getType().isEnum()) {
				for (Object constant : field.getType().getEnumConstants()) {
					if (((Enum<?>) constant).name().equalsIgnoreCase(wanted)) {
						field.set(opts, constant);
						saveOptions();
						return;
					}
				}
			}
		} catch (Exception ignored) {
			// Particle option is not present in this Minecraft version.
		}
	}

	/** OptionInstance erases its generic setter to Object; infer the real type from its current value. */
	private static Object adaptOptionValue(Object option, Object value) {
		try {
			Object current = option.getClass().getMethod("get").invoke(option);
			if (current != null) return convert(current.getClass(), value);
		} catch (Exception ignored) { }
		return value;
	}

	private static void writeOption(String name, Object value) {
		Object opts = options();
		try {
			Object option = opts.getClass().getMethod(name).invoke(opts);
			for (Method method : option.getClass().getMethods()) {
				if (method.getName().equals("set") && method.getParameterCount() == 1) {
					method.invoke(option, adaptOptionValue(option, convert(method.getParameterTypes()[0], value)));
					saveOptions();
					return;
				}
			}
		} catch (Exception ignored) { }
		try {
			Field field;
			try { field = opts.getClass().getField(name); }
			catch (NoSuchFieldException missing) {
				if (!name.equals("cloudStatus")) throw missing;
				field = opts.getClass().getField("clouds");
			}
			field.set(opts, convert(field.getType(), value));
			saveOptions();
		} catch (Exception ignored) {
			// This option is not available on this Minecraft version.
		}
	}

	private static final class VanillaSlider extends SliderSetting {
		private final java.util.function.Supplier<Float> getter;
		private final java.util.function.Consumer<Float> setter;
		private final float fallback;
		VanillaSlider(String id, float fallback, float min, float max, float step,
			java.util.function.Function<Float, String> format, java.util.function.Supplier<Float> getter,
			java.util.function.Consumer<Float> setter) {
			super(id, fallback, min, max, step, format);
			this.fallback = fallback; this.getter = getter; this.setter = setter;
		}
		@Override public float value() { return getter.get(); }
		@Override public Float get() { return getter.get(); }
		@Override public void set(Float value) { setter.accept(value); }
		@Override public void reset() { setter.accept(fallback); }
		@Override public com.google.gson.JsonElement write() { return new com.google.gson.JsonPrimitive(value()); }
		@Override public void read(com.google.gson.JsonElement json) { }
	}

	private static final class VanillaToggle extends BoolSetting {
		private final java.util.function.Supplier<Boolean> getter;
		private final java.util.function.Consumer<Boolean> setter;
		VanillaToggle(String id, boolean fallback, java.util.function.Supplier<Boolean> getter,
			java.util.function.Consumer<Boolean> setter) {
			super(id, fallback); this.getter = getter; this.setter = setter;
		}
		@Override public boolean on() { return getter.get(); }
		@Override public Boolean get() { return getter.get(); }
		@Override public void set(Boolean value) { setter.accept(value); }
		@Override public void toggle() { set(!on()); }
		@Override public void reset() { set(false); }
		@Override public com.google.gson.JsonElement write() { return new com.google.gson.JsonPrimitive(on()); }
		@Override public void read(com.google.gson.JsonElement json) { }
	}
}
