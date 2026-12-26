package eu.ezclient.mixin;

import eu.ezclient.badge.LowRoleBadges;
import eu.ezclient.compat.Mc;
import net.minecraft.ChatFormatting;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

/** Gelbes „LC“-Abzeichen vor dem eigenen Namen. */
@Mixin(EntityRenderer.class)
public abstract class NameBadgeMixin {

	//#if MC >= 1.21.2
	@org.spongepowered.asm.mixin.injection.Inject(method = "extract" + "RenderState(Lnet/minecraft/world/entity/Entity;Lnet/minecraft/client/renderer/entity/state/EntityRenderState;F)V", at = @At("TAIL"), require = 0)
	private void ezclient$lcBadge(Entity entity, net.minecraft.client.renderer.entity.state.EntityRenderState state, float partialTick, org.spongepowered.asm.mixin.injection.callback.CallbackInfo ci) {
		if (state.nameTag != null) {
            String name = LowRoleBadges.entityName(entity);
            Component roleBadge = LowRoleBadges.decorate(name, state.nameTag);
            if (roleBadge != state.nameTag) state.nameTag = roleBadge;
            else if (entity == net.minecraft.client.Minecraft.getInstance().player) state.nameTag = ezclient$badge(state.nameTag);
        }
	}
	//#else
	//$$ @ModifyVariable(method = "renderNameTag", at = @At("HEAD"), argsOnly = true, index = 2, require = 0)
	//$$ private Component ezclient$lcBadge(Component text) {
	//$$ 	String me = Mc.localPlayerName();
	//$$ 	return me != null && text.getString().equals(me) ? ezclient$badge(text) : text;
	//$$ }
	//#endif

	private static Component ezclient$badge(Component name) {
		return Component.literal("LC ").withStyle(ChatFormatting.GOLD).append(name);
	}
}
