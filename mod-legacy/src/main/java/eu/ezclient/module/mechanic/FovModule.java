package eu.ezclient.module.mechanic;

import eu.ezclient.module.Module;
import eu.ezclient.module.setting.SliderSetting;
import net.minecraft.item.ItemStack;
import net.minecraft.item.Items;

/** Optional fixed field-of-view override, configured from the LOW CLIENT Mods menu. */
public final class FovModule extends Module {
    public final SliderSetting fieldOfView = add(new SliderSetting("field_of_view", 70f, 30f, 110f, 1f, v -> Math.round(v) + "°"));

    public FovModule() {
        super("fov", Category.MECHANIC, new ItemStack(Items.COMPASS), false);
    }

    public float apply(float vanillaFov) {
        return enabled() ? fieldOfView.value() : vanillaFov;
    }
}
