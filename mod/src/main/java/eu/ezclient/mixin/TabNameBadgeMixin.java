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
        java.util.UUID profileId = LowRoleBadges.profileId(playerInfo.getProfile());
        net.minecraft.client.player.LocalPlayer me = net.minecraft.client.Minecraft.getInstance().player;
        boolean own = me != null && profileId != null && profileId.equals(me.getUUID());
        Component decorated = LowRoleBadges.decorate(name, original, own);
        if (decorated != original) cir.setReturnValue(decorated);
    }
}
