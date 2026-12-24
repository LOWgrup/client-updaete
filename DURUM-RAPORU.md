# LOW CLIENT v37 – Durum Raporu

## Yapıldı
- F5'te kendi ismin + altın "LC" rozeti (mod/: NameTagMixin, NameBadgeMixin). Eski kod EntityRenderer'a bağlanıyordu; oyuncuyu gizleyen LivingEntityRenderer olduğu için çalışmıyordu.
- Kütüphaneler: cloth-config, yacl, architectury-api, fabric-language-kotlin. Modlar: AppleSkin, Mouse Tweaks, Shulker Box Tooltip.
- FPS Boost açıkken ek: BadOptimizations, Enhanced Block Entities, Cull Leaves, ScalableLux.
- Ana ekranda hızlı kartlar: FPS Boost anahtarı, Mods, Cosmetics, Profiller.
- Ana ekrana 3 adımlı başlangıç rehberi, klavye odak çerçevesi.
- Ayarlar > "Oynama süresini göster" aç/kapat.

## Test durumu
- Launcher: TypeScript kontrolü ve `npm run build` başarılı. Arayüz ekranda açılıp denenmedi.
- Mod (Java): DERLENMEDİ, oyunda denenmedi. Önce build-mod.bat çalıştır.
- Yeni modların her sürümde uyumlu olduğu denenmedi.

## Yapılacaklar
1. Modu derle, F5'i 26.3, 1.21.11 ve 1.20.6'da dene.
2. 1.8.9 (mod-legacy) için F5 ismi ve rozet: henüz yok.
3. FPS ölçümü: aynı dünya, aynı ayarlarda Lunar ile karşılaştır. Lunar'ı geçtiği iddia edilemez.
4. Kendi FPS modu ancak ölçümde darboğaz bulunursa yazılmalı; Sodium zaten en ağır işi yapıyor.
5. Büyük arayüz yenilemesi (ana sayfa, Mods, Profiller).

## Güzel olur
- Rozeti diğer LOW CLIENT oyuncularında da göstermek (sunucu: backend/).
- Tek tıkla "PvP / FPS / Görsel" hazır mod profilleri.
- Profilde mod aç/kapat ve çakışma uyarısı.
