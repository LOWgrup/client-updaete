package eu.ezclient.mixin;

import net.minecraft.ChatFormatting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.components.PlayerTabOverlay;
import net.minecraft.client.multiplayer.PlayerInfo;
import net.minecraft.network.chat.Component;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/** Shows the LOW CLIENT badge next to the local player's name in the Tab player list. */
@Mixin(PlayerTabOverlay.class)
public abstract class TabNameBadgeMixin {
    @Inject(method = "getNameForDisplay", at = @At("RETURN"), cancellable = true, require = 0)
    private void ezclient$tabBadge(PlayerInfo playerInfo, CallbackInfoReturnable<Component> cir) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || playerInfo == null || playerInfo.getProfile() == null) return;
        if (!playerInfo.getProfile().getId().equals(mc.player.getUUID())) return;
        Component original = cir.getReturnValue();
        if (original == null || original.getString().startsWith("LC ")) return;
        cir.setReturnValue(Component.literal("LC ").withStyle(ChatFormatting.GOLD).append(original));
    }
}
