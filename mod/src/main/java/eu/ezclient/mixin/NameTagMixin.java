package eu.ezclient.mixin;

import eu.ezclient.compat.Mc;
import net.minecraft.ChatFormatting;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.ModifyVariable;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Eigenes Namensschild: immer sichtbar und mit gelbem „LC“ davor (wie bei Lunar).
 * Nur im Fabric-Build (HUD-Editor-Versionen). require = 0: findet eine Version die Methode nicht,
 * bleibt das Spiel unverändert.
 */
@Mixin(EntityRenderer.class)
public abstract class NameTagMixin {

	@Inject(method = "shouldShowName", at = @At("HEAD"), cancellable = true, require = 0)
	private void ezclient$ownNameAlwaysVisible(Entity entity, CallbackInfoReturnable<Boolean> cir) {
		if (isLocalPlayer(entity)) cir.setReturnValue(true);
	}

	@ModifyVariable(method = "renderNameTag", at = @At("HEAD"), argsOnly = true, index = 1, require = 0)
	private Component ezclient$lcBadge(Component text) {
		String me = Mc.localPlayerName();
		if (me == null || !text.getString().equals(me)) return text;
		return Component.literal("LC ").withStyle(ChatFormatting.GOLD).append(text);
	}

	private static boolean isLocalPlayer(Entity entity) {
		String me = Mc.localPlayerName();
		return me != null && entity.getName().getString().equals(me);
	}
}
