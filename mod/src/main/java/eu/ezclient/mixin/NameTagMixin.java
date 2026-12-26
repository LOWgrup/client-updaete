package eu.ezclient.mixin;

import eu.ezclient.compat.Mc;
import eu.ezclient.module.Modules;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.entity.LivingEntityRenderer;
import net.minecraft.world.entity.LivingEntity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Eigenes Namensschild in der Außenansicht (F5) immer sichtbar.
 * LivingEntityRenderer blendet die Kamera-Entity selbst aus, deshalb muss genau hier eingehakt werden.
 */
@Mixin(LivingEntityRenderer.class)
public abstract class NameTagMixin {

	//#if MC >= 1.21.2
	@Inject(method = "shouldShowName(Lnet/minecraft/world/entity/LivingEntity;D)Z", at = @At("HEAD"), cancellable = true, require = 0)
	private void ezclient$ownName(LivingEntity entity, double distanceSq, CallbackInfoReturnable<Boolean> cir) {
		if (ezclient$isOwnInThirdPerson(entity)) cir.setReturnValue(true);
	}
	//#else
	//$$ @Inject(method = "shouldShowName(Lnet/minecraft/world/entity/LivingEntity;)Z", at = @At("HEAD"), cancellable = true, require = 0)
	//$$ private void ezclient$ownName(LivingEntity entity, CallbackInfoReturnable<Boolean> cir) {
	//$$ 	if (ezclient$isOwnInThirdPerson(entity)) cir.setReturnValue(true);
	//$$ }
	//#endif

	private static boolean ezclient$isOwnInThirdPerson(LivingEntity entity) {
		Minecraft mc = Minecraft.getInstance();
		return Modules.CLIENT.ownName() && entity == mc.player && Mc.screen() == null && !Mc.firstPerson();
	}
}
