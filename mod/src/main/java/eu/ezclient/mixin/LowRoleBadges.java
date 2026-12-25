package eu.ezclient.mixin;

import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;

/** LOW CLIENT role styling for the three explicitly configured accounts. */
public final class LowRoleBadges {
    private LowRoleBadges() {}

    public static String role(String name) {
        if (name == null) return null;
        if (name.equalsIgnoreCase("FNC_EXCUIZI") || name.equalsIgnoreCase("Yokedicibiler")) return "founder";
        if (name.equalsIgnoreCase("NotSytex")) return "youtuber";
        return null;
    }

    public static Component decorate(String name, Component original) {
        String role = role(name);
        if (role == null || original == null) return original;
        if (role.equals("founder")) {
            return Component.literal("[KURUCU] ").withStyle(ChatFormatting.GOLD, ChatFormatting.BOLD).append(original);
        }
        return Component.literal("[YOUTUBER] ").withStyle(ChatFormatting.RED, ChatFormatting.BOLD).append(original);
    }

    public static String entityName(Entity entity) {
        return entity == null ? null : entity.getName().getString();
    }
}
