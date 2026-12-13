# LOW CLIENT v6: değişiklik notları

## Özet

- Kozmetik menüsü „Bakımda“ olarak askıya alındı.
- Güncelleme penceresi yeniden yazıldı: mevcut ve yeni sürüm yan yana, net açıklama, „Neler değişti?“ bölümü.
- Standart Modrinth modlarına Iris eklendi. Mod listesi değişince mevcut profiller de hemen güncellenir.
- „Gizle“ modu: Minecraft başladıktan sonra launcher 3 saniye açık kalır, sonra kapanır. Oyun çalışmaya devam eder.

## 1. Kozmetik menüsü: bakım modu

- `launcher/src/shared/flags.ts` içindeki `COSMETICS_MAINTENANCE` ile açılıp kapanır (`true` = bakımda).
- Menüde „Bakımda“ rozeti görünür. Sayfada bakım mesajı çıkar, kozmetik alanı gizlenir.
- Hauptprozess tarafında tüm `cosmetics:*` işlemleri (anziehen, Pelerin, Hochladen, Mod-Installation) bu modda reddedilir. Launcher dolayısıyla Kosmetik-Server'a bu işlemler için istek göndermez.
- Oyun içindeki kozmetik gösterimi bu değişiklikten etkilenmez.

## 2. Güncelleme penceresi

- Başlık, kısa açıklama ve sürüm bilgisi (`0.2.0 → 0.3.5`) gösterilir.
- Sürüm notları „Neler değişti?“ başlığıyla ayrı bir bölümde listelenir.
- Düğmeler: „Şimdi indir“ / „Neler değişti?“ / „Daha sonra“ ve indirme sonrası „Kur ve yeniden aç“ / „Kapanınca kur“.
- `UpdatePrompt` tipine `current` alanı eklendi (`LAUNCHER_VERSION` değerinden gelir; CI bunu her sürümde yazar).

## 3. Modrinth standart modları

- Standart paket (Fabric): Fabric API, Sodium, Lithium, FerriteCore, Mod Menu ve Iris.
- FPS Boost'a bağlı modlar (Entity Culling, ImmediatelyFast, Dynamic FPS) hâlâ yalnızca FPS Boost açıkken kurulur. FPS Boost varsayılan olarak kapalıdır.
- Paket bir saat içinde yalnızca bir kez kontrol ediliyordu. Artık paket listesi değiştiğinde (`packKey`) hemen yeniden kontrol edilir. Bir mod Modrinth'e ulaşılamadığında bir sonraki açılışta tekrar denenir.
- Modrinth proje adları (slug) bu ortamdan doğrulanamadı; ilk gerçek başlatmada `ezclient-index.json` içindeki kayıtlara bakılmalı.

## 4. Oyun başlatma: launcher 3 saniye sonra kapanır

- Ayar „Oynarken başlatıcı“: `Kapat (3 sn sonra)` (eski: „Gizle“). Değer `hide` olarak kalır, eski ayarlar çalışmaya devam eder.
- Minecraft başlatıldıktan 3 saniye sonra launcher kapanır. Minecraft bağımsız olarak çalışmaya devam eder.
- „Açık bırak“ seçeneği değişmedi.

## Doğrulama

- `launcher`: `npm run build` ve TypeScript denetimi (ana süreç + renderer) hatasız geçti.
- Altı dilde tüm yeni ve değişen anahtarlar mevcut (derleyici kontrol eder).

## Doğrulanmayanlar

- Electron penceresinin görünümü (güncelleme penceresi, bakım kartı, rozet).
- 3 saniye sonra kapanma: Windows'ta gerçek başlatma ile test edilmeli. Kapanınca Minecraft'ın konsol çıktısı (stdout) bağlantısı kopar; Minecraft bunu normalde kaldırır, ama bir kez gözle kontrol edilmeli.
- Modrinth indirmeleri (Iris dahil) ve gerçek Minecraft oturumu.
