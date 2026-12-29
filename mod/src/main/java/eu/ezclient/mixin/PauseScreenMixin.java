package eu.ezclient.mixin;

import eu.ezclient.compat.Mc;
import eu.ezclient.module.Modules;
import eu.ezclient.module.client.PlanModule;
import eu.ezclient.ui.screen.ModsScreen;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.PauseScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** LOW-CLIENT-Knopf oben links im ESC-Menü. */
@Mixin(PauseScreen.class)
public abstract class PauseScreenMixin extends Screen {
	protected PauseScreenMixin(Component title) {
		super(title);
	}

	@Inject(method = "init", at = @At("TAIL"), require = 0)
	private void ezclient$settingsButton(CallbackInfo ci) {
		// F3+Esc pausiert ohne Menü: dort keinen Knopf zeigen
		if (children().size() < 3) return;
		//#if MC >= 1.19.4
		addRenderableWidget(Button.builder(Component.literal("LOW CLIENT"),
				button -> Mc.setScreen(new ModsScreen(this, PlanModule.RANK > 0 ? Modules.PLAN : Modules.CLIENT))).bounds(8, 8, 98, 20).build());
		//#elseif MC >= 1.16
		//$$ addRenderableWidget(new Button(8, 8, 98, 20, Component.literal("LOW CLIENT"),
		//$$ 		button -> Mc.setScreen(new ModsScreen(this, PlanModule.RANK > 0 ? Modules.PLAN : Modules.CLIENT))));
		//#else
		//$$ addRenderableWidget(new Button(8, 8, 98, 20, "LOW CLIENT",
		//$$ 		button -> Mc.setScreen(new ModsScreen(this, PlanModule.RANK > 0 ? Modules.PLAN : Modules.CLIENT))));
		//#endif
	}
}
