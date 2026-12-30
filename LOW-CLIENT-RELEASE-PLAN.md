# LOW CLIENT – Yayın Öncesi Geliştirme

## FPS Boost
- Launcher tarafında Competitive, Balanced ve Low-End profilleri eklendi. Profil, FPS Boost açıkken oyunun `options.txt` dosyasına oyun başlangıcında uygulanır; diğer ayarlar korunur.
- FPS Boost açıkken Fabric/Quilt profillerine Sodium ekosistemi ve ek culling/optimizasyon modları kurulur. Bir modun sürüme uygun dosyası yoksa atlanır ve loga yazılır.
- Legacy Fabric sürümlerinde uyumlu performans modları ayrıca doğrulanmalıdır; yeni Fabric modları eski sürümlere zorla yüklenmez.

## Ücretsiz pelerinler
- 11 LOW CLIENT hediye pelerini launcher varlıklarıyla birlikte gelir ve Premium gerektirmeden seçilebilir.
- Seçim yerel olarak kaydedilir ve desteklenen profilde oyun açılırken Minecraft örneğine kopyalanır.
- Kozmetik sunucusu ve Microsoft hesabı ayarlıysa seçim diğer LOW CLIENT oyuncularına da senkronize edilmeye çalışılır. Sunucu bağlantısı başarısız olsa bile yerel seçim korunur.

## HUD
- Oyun içi HUD editörü ve mod menüsü zaten FPS, CPS, Ping, koordinat, saat, sunucu, bellek, Keystrokes, zırh, iksir, Toggle Sprint, Combo, Reach, Speed, pusula ve eşya sayacı modüllerini içerir.
- Modüller ayrı ayrı açılıp kapatılabilir; konum ve ölçekleri HUD editöründe ayarlanabilir. Legacy sürümlerinde de sağ Shift ile HUD editörü açılacak şekilde etkinleştirildi.

## İlk kurulum ve güncelleme
- Release workflow her yayında sürümlü setup yanında sabit `LOW-CLIENT-Setup.exe` varlığını da yayınlar. Web sitesindeki ilk indirme butonu `https://github.com/LOWgrup/client-updaete/releases/latest/download/LOW-CLIENT-Setup.exe` adresini kullanmalıdır.
- En güncel setup ile ilk kurulumda sürüm zaten güncel olduğu için başlangıç güncellemesi çıkmaz. Eski setup kullanılırsa otomatik güncelleme kapalıyken kullanıcı güncellemeyi şimdi yapabilir veya mevcut sürümle devam edebilir.

## Test durumu
- Kaynak değişiklikleri yapıldı; launcher TypeScript derlemesi ve tüm Minecraft sürümleri için Gradle derlemesi bu ortamda henüz doğrulanmadı. Yayın öncesi `.github/workflows/release.yml` Windows runner üzerinde modları ve launcher'ı derlemeli.
