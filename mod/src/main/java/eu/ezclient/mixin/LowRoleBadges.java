package eu.ezclient.mixin;

import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import java.lang.reflect.Method;
import java.util.UUID;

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

    /**
     * Authlib changed GameProfile accessors in newer Minecraft releases:
     * older versions expose getName()/getId(), newer releases expose name()/id().
     * Reflection keeps this shared source compatible across both API shapes.
     */
    public static String profileName(Object profile) {
        Object value = invokeNoArg(profile, "getName", "name");
        return value instanceof String ? (String) value : null;
    }

    public static UUID profileId(Object profile) {
        Object value = invokeNoArg(profile, "getId", "id");
        return value instanceof UUID ? (UUID) value : null;
    }

    private static Object invokeNoArg(Object target, String first, String second) {
        if (target == null) return null;
        for (String methodName : new String[] { first, second }) {
            try {
                Method method = target.getClass().getMethod(methodName);
                return method.invoke(target);
            } catch (ReflectiveOperationException ignored) {
                // Try the accessor name used by the other Minecraft/Authlib generation.
            }
        }
        return null;
    }

    public static String entityName(Entity entity) {
        return entity == null ? null : entity.getName().getString();
    }
}
