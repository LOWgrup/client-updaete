package gg.lowclient.hud.core;
/** Immutable, version-neutral values captured from the active Minecraft client. */
public final class HudSnapshot {
    public final int fps, ping, health, maxHealth;
    public final double x, y, z;
    public final float yaw;
    public final String direction, serverAddress;
    public final long usedMemoryMb, maxMemoryMb;
    public final int leftClicks, rightClicks;
    public HudSnapshot(int fps, int ping, int health, int maxHealth, double x, double y, double z,
            float yaw, String direction, String serverAddress, long usedMemoryMb, long maxMemoryMb,
            int leftClicks, int rightClicks) {
        this.fps=fps; this.ping=ping; this.health=health; this.maxHealth=maxHealth;
        this.x=x; this.y=y; this.z=z; this.yaw=yaw;
        this.direction=safe(direction); this.serverAddress=safe(serverAddress);
        this.usedMemoryMb=Math.max(0L,usedMemoryMb); this.maxMemoryMb=Math.max(0L,maxMemoryMb);
        this.leftClicks=Math.max(0,leftClicks); this.rightClicks=Math.max(0,rightClicks);
    }
    private static String safe(String s) { return s==null ? "" : s; }
}
