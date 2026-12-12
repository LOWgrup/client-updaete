package gg.lowclient.hud.core;
public final class HudCoreTest {
 public static void main(String[] args) {
  HudSnapshot s=new HudSnapshot(144,38,20,20,-1.2,64.9,3.1,90,"West","example.org",512,2048,7,2);
  eq("FPS: 144",HudCore.fps(s)); eq("PING: 38 ms",HudCore.ping(s));
  eq("XYZ: -2 / 64 / 3",HudCore.coordinates(s)); eq("CPS: 7 | 2",HudCore.cps(s));
  eq("RAM: 512 / 2048 MB",HudCore.memory(s)); eq(0x80112233,HudCore.clampAlpha(0xFF112233,128));
  eq(0xFF808080,HudCore.blend(0xFF000000,0xFFFFFFFF,0.5f));
  eq(0,HudCore.nonNegative(-5)); eq(-2,HudCore.coordinate(-1.2));
  eq(25,HudCore.percentage(512,2048)); eq(0,HudCore.percentage(-1,2048));
  eq(0,HudCore.percentage(50,0)); eq(100,HudCore.percentage(2049,2048));
  eq(100,HudCore.percentage(Long.MAX_VALUE - 1,Long.MAX_VALUE));
  eq("7 | 2 CPS",HudCore.cpsLine(7,2));
  HudModuleModel m=new HudModuleModel("fps",true,10,20); m.setScale(99); eq(3.0f,m.scale);
  m.setScale(0); eq(0.5f,m.scale);
  throwsIllegalArgument(() -> m.setScale(Float.NaN));
  throwsIllegalArgument(() -> new HudModuleModel(" ",true,0,0));
  System.out.println("HudCoreTest: 19 checks passed");
 }
 private static void eq(Object e,Object a) { if(!e.equals(a)) throw new AssertionError("expected "+e+", got "+a); }
 private static void throwsIllegalArgument(Runnable r) {
  try { r.run(); } catch (IllegalArgumentException expected) { return; }
  throw new AssertionError("expected IllegalArgumentException");
 }
}
