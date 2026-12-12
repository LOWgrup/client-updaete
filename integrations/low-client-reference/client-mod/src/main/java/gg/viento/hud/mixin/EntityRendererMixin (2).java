package gg.viento.hud.mixin;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.render.entity.EntityRenderer;
import net.minecraft.entity.Entity;
import net.minecraft.text.Text;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * F5 (third person): the local player's own name tag is shown, followed by a gold "LC".
 * Vanilla does not draw the name tag of the entity the camera follows, so only that case is changed.
 * Method names: Yarn 1.21.4 (EntityRenderer.hasLabel / getDisplayName). require = 0: if a target
 * moves, the name tag is simply not changed and the game still starts.
 */
@Mixin(EntityRenderer.class)
public abstract class EntityRendererMixin {
    private static final int LC_GOLD = 0xF5C400;

    @Inject(
            method = "hasLabel(Lnet/minecraft/entity/Entity;D)Z",
            at = @At("RETURN"), cancellable = true, require = 0)
    private void viento$ownLabel(Entity entity, double squaredDistanceToCamera, CallbackInfoReturnable<Boolean> cir) {
        MinecraftClient mc = MinecraftClient.getInstance();
        if (mc.player != null && entity == mc.player && !mc.options.getPerspective().isFirstPerson()) {
            cir.setReturnValue(true);
        }
    }

    @Inject(
            method = "getDisplayName(Lnet/minecraft/entity/Entity;)Lnet/minecraft/text/Text;",
            at = @At("RETURN"), cancellable = true, require = 0)
    private void viento$lcTag(Entity entity, CallbackInfoReturnable<Text> cir) {
        MinecraftClient mc = MinecraftClient.getInstance();
        if (mc.player == null || entity != mc.player) return;
        Text name = cir.getReturnValue();
        if (name == null) return;
        cir.setReturnValue(Text.empty().append(name).append(Text.literal(" LC").withColor(LC_GOLD)));
    }
}
