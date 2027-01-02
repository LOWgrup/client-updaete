//#if MC >= 1.21.11
package eu.ezclient.mixin;

import eu.ezclient.cosmetics.Emotes;
import eu.ezclient.module.Modules;
import net.minecraft.client.Minecraft;
import net.minecraft.client.model.player.PlayerModel;
import net.minecraft.client.renderer.entity.state.AvatarRenderState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(PlayerModel.class)
public class EmotePoseMixin {
	@Inject(method = "setupAnim(Lnet/minecraft/client/renderer/entity/state/AvatarRenderState;)V", at = @At("TAIL"), require = 0)
	private void ezclient$emote(AvatarRenderState state, CallbackInfo ci) {
		Minecraft mc = Minecraft.getInstance();
		if (mc.player == null || mc.player.getId() != state.id || !Emotes.playing()) return;
		PlayerModel m = (PlayerModel) (Object) this;
		float s = (float) Math.sin(state.ageInTicks * 0.6f);
		switch (Modules.PLAN.emote()) {
			case "emote_wave" -> { m.rightArm.xRot = -2.8f; m.rightArm.zRot = s * 0.5f; }
			case "emote_dance" -> { m.rightArm.xRot = -1.5f + s; m.leftArm.xRot = -1.5f - s; m.head.zRot = s * 0.3f; }
			case "emote_clap" -> { m.rightArm.xRot = -1.4f; m.leftArm.xRot = -1.4f; m.rightArm.yRot = -0.4f - s * 0.3f; m.leftArm.yRot = 0.4f + s * 0.3f; }
			case "emote_zombie" -> { m.rightArm.xRot = -1.57f + s * 0.1f; m.leftArm.xRot = -1.57f - s * 0.1f; }
			case "emote_salute" -> { m.rightArm.xRot = -2.2f; m.rightArm.yRot = -0.7f; }
			default -> { m.head.xRot = s * 0.6f; m.rightArm.xRot = -2.6f; }
		}
	}
}
//#endif
