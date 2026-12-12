package gg.lowclient.hud.core;
import java.util.Locale;
/** Pure Java helpers shared by all LOW CLIENT Fabric HUD adapters. */
public final class HudCore {
    private HudCore() {}
    public static String coordinates(HudSnapshot s) {
        return String.format(Locale.ROOT,"XYZ: %d / %d / %d",(int)Math.floor(s.x),(int)Math.floor(s.y),(int)Math.floor(s.z));
    }
    public static String fps(HudSnapshot s) { return "FPS: "+Math.max(0,s.fps); }
    public static String ping(HudSnapshot s) { return s.ping<0 ? "PING: --" : "PING: "+s.ping+" ms"; }
    public static String cps(HudSnapshot s) { return "CPS: "+s.leftClicks+" | "+s.rightClicks; }
    public static String memory(HudSnapshot s) { return "RAM: "+s.usedMemoryMb+" / "+s.maxMemoryMb+" MB"; }
    /** Shared numeric helpers used by version-specific Fabric HUD adapters. */
    public static int nonNegative(int value) { return Math.max(0, value); }
    public static int coordinate(double value) { return (int)Math.floor(value); }
    public static int percentage(long used, long max) {
        if (max <= 0L || used <= 0L) return 0;
        // Compare before multiplying: used * 100 can overflow for large long values.
        if (used >= max) return 100;
        return (int)((used * 100.0d) / max);
    }
    public static String cpsLine(int left, int right) {
        return nonNegative(left) + " | " + nonNegative(right) + " CPS";
    }
    public static int clampAlpha(int argb,int alpha) { return (Math.max(0,Math.min(255,alpha))<<24)|(argb&0x00FFFFFF); }
    public static int blend(int a,int b,float amount) {
        float t=Math.max(0f,Math.min(1f,amount));
        return (mix(a>>>24,b>>>24,t)<<24)|(mix((a>>>16)&255,(b>>>16)&255,t)<<16)
             |(mix((a>>>8)&255,(b>>>8)&255,t)<<8)|mix(a&255,b&255,t);
    }
    private static int mix(int a,int b,float t) { return Math.round(a+(b-a)*t); }
}
