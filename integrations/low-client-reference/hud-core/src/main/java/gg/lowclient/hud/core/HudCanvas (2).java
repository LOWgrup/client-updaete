package gg.lowclient.hud.core;
/** Rendering boundary implemented separately by each Minecraft/Fabric version adapter. */
public interface HudCanvas {
    void text(String value, float x, float y, int argb, boolean shadow);
    void fill(float left, float top, float right, float bottom, int argb);
}
