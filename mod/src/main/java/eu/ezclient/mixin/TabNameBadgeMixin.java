package eu.ezclient.mixin;

import eu.ezclient.badge.LowRoleBadges;
import net.minecraft.client.gui.components.PlayerTabOverlay;
import net.minecraft.client.multiplayer.PlayerInfo;
import net.minecraft.network.chat.Component;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/** LOW CLIENT role badges in the Tab player list. */
@Mixin(PlayerTabOverlay.class)
public abstract class TabNameBadgeMixin {
    @Inject(method = "getNameForDisplay", at = @At("RETURN"), cancellable = true, require = 0)
    private void ezclient$tabBadge(PlayerInfo playerInfo, CallbackInfoReturnable<Component> cir) {
        if (playerInfo == null || playerInfo.getProfile() == null) return;
        String name = LowRoleBadges.profileName(playerInfo.getProfile());
        Component original = cir.getReturnValue();
        Component decorated = LowRoleBadges.decorate(name, original);
        if (decorated != original) {
            cir.setReturnValue(decorated);
            return;
        }
        // Retain the existing LOW CLIENT mark for the local player only.
        java.util.UUID profileId = LowRoleBadges.profileId(playerInfo.getProfile());
        if (original != null && !original.getString().startsWith("LC ")
                && net.minecraft.client.Minecraft.getInstance().player != null
                && profileId != null
                && profileId.equals(net.minecraft.client.Minecraft.getInstance().player.getUUID())) {
            cir.setReturnValue(Component.literal("LC ").withStyle(net.minecraft.ChatFormatting.GOLD).append(original));
        }
    }
}
