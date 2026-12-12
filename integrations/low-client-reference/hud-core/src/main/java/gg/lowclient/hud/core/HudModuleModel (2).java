package gg.lowclient.hud.core;
/** Shared presentation state; Minecraft-specific drawing is deliberately excluded. */
public final class HudModuleModel {
    public final String id;
    public boolean enabled, background, shadow, chroma;
    public float x, y, scale;
    public int color;
    public HudModuleModel(String id, boolean enabled, float x, float y) {
        if (id==null || id.trim().isEmpty()) throw new IllegalArgumentException("id");
        this.id=id; this.enabled=enabled; this.x=x; this.y=y; this.scale=1.0f;
        this.color=0xFFE6EDF3; this.background=true; this.shadow=true;
    }
    public void setScale(float value) {
        if (Float.isNaN(value) || Float.isInfinite(value)) throw new IllegalArgumentException("scale");
        this.scale=Math.max(0.5f,Math.min(3.0f,value));
    }
}
