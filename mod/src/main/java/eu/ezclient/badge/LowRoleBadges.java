package eu.ezclient.badge;

import eu.ezclient.module.Modules;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import java.lang.reflect.Method;
import java.util.UUID;
//#if MC >= 1.16
import eu.ezclient.EzClient;
import net.minecraft.network.chat.TextColor;
//#endif
//#if MC >= 1.21.11
import net.minecraft.network.chat.FontDescription;
//#endif

/** LOW CLIENT logo badge: white = player, red = founder, purple = YouTuber. */
public final class LowRoleBadges {
    private LowRoleBadges() {}

    //#if MC >= 1.16
    private static final String ICON = "\uE000";
    //#else
    //$$ private static final String ICON = "LC";
    //#endif

    public static String role(String name) {
        if (name == null) return null;
        if (name.equalsIgnoreCase("FNC_EXCUIZI") || name.equalsIgnoreCase("Yokedicibiler")) return "founder";
        if (name.equalsIgnoreCase("NotSytex")) return "youtuber";
        return null;
    }

    /** Adds the logo if the player has a role or is the local LOW CLIENT user. */
    public static Component decorate(String name, Component original, boolean own) {
        String role = role(name);
        if (original == null || (role == null && !own) || original.getString().startsWith(ICON)) return original;
        // Empty parent: the name must not inherit the badge font or colour.
        String plan = own ? System.getProperty("lowclient.plan", "") : "";
        String mark = plan.equals("plus") ? "+" : plan.equals("ultra") ? "++" : plan.equals("ultimate") ? "\u2726" : "";
        ChatFormatting color = own ? Modules.PLAN.nameColor() : null;
        Component shown = color == null ? original : Component.literal("").withStyle(color).append(original);
        return Component.literal("").append(icon(role)).append(mark).append(" ").append(shown);
    }

    private static Component icon(String role) {
        //#if MC >= 1.16
        int rgb = "founder".equals(role) ? 0xFF3B3B : "youtuber".equals(role) ? 0xA855F7 : 0xFFFFFF;
        //#if MC >= 1.21.11
        return Component.literal(ICON).withStyle(style -> style.withColor(TextColor.fromRgb(rgb))
                .withFont(new FontDescription.Resource(EzClient.id("badge"))));
        //#else
        //$$ return Component.literal(ICON).withStyle(style -> style.withColor(TextColor.fromRgb(rgb)).withFont(EzClient.id("badge")));
        //#endif
        //#else
        //$$ ChatFormatting color = "founder".equals(role) ? ChatFormatting.RED : "youtuber".equals(role) ? ChatFormatting.DARK_PURPLE : ChatFormatting.WHITE;
        //$$ return Component.literal(ICON).withStyle(color);
        //#endif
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
