# LOW CLIENT v5: değişiklik notları

## Özet

- Hatalı Lunar güncellemesi geri alındı. Temel alınan kaynak `client-updaete-main-fpsboost-update`.
- BandırmaCraft ortağı geri eklendi (play.bandirmacraft.com). Logonun şeffaf arka planı siyaha çevrildi.
- Oyunda ve launcher'da görünen "EZ Client" / "ezclient" yazıları "LOW CLIENT" oldu.
- Profillere simge ve renk eklendi.
- Kozmetik seçildiğinde gerekli mod eksikse onay soruluyor. Onaylanırsa mod kurulur ve kozmetik uygulanır.

## 1. Lunar güncellemesinin geri alınması

Lunar sürümünde FPS Boost ayarı kaldırılmıştı. FPS modları ve grafik ayarları, kullanıcı istemese de her oyun açılışında uygulanıyordu. Bu sürüm fpsboost sürümünün davranışına döner: FPS Boost ayarı Ayarlar sayfasında yeniden görünür ve varsayılan olarak kapalıdır.

Lunar güncellemesindeki Lunar tarzı güncelleme penceresi bu sürümde yoktur. BandırmaCraft ortağı ise bölüm 5'te yeniden eklendi.

## 2. Marka: EZ Client -> LOW CLIENT

Değiştirilen görünen yazılar:

- Pencere başlığı: "LOW CLIENT | Minecraft ..."
- Başlık ekranı ve menüdeki sürüm yazısı: "LOW CLIENT 0.x.x"
- Mods ve Kozmetik sayfalarının başlığı
- Discord Rich Presence'ın büyük yazısı
- Dosya seçici başlığı
- Oyun günlüğündeki satırlar: `[LOW CLIENT]`
- Çeviri kaynağı `mod/lang/translations.mjs`: değerler düzeltildi, üretilen dosyalar değişmedi

Bilerek değiştirilmeyenler (mevcut kurulumlar bozulmasın diye): Java paketi `eu.ezclient`, mod kimliği `ezclient`, AppData klasörü `.ezclient`, mod ayar klasörü `config/ezclient`, varlık ad alanı `ezclient`, iş parçacığı adları.

HUD önizlemesindeki örnek sunucu adresi `play.ezclient.eu` yerine `play.lowclient.gg` yazılıyor. Gerçek adres farklıysa değiştirilmeli.

## 3. Profiller

- Her profil için 12 simge ve 8 renk arasından seçim yapılabilir. Simge seçilmezse profil adının ilk harfi gösterilir.
- Profil kartında renkli üst çizgi ve simge, profil seçicide simge ve ad görünür.
- Profil kopyalanırken simge ve renk de kopyalanır.
- Eski profiller alanlar boş (varsayılan) okunur, veri kaybı olmaz.
- Kaydedilen alanlar: `icon` (listedeki bir simge veya null), `color` (`#rrggbb` veya null). Listede olmayan simge ve geçersiz renk kaydedilmez.

## 4. Kozmetik

Kozmetik seçildiğinde (kart, pelerin, rastgele pelerin, pelerin yükleme) aktif profilde LOW CLIENT modu olup olmadığına bakılır.

- Mod hazırsa işlem doğrudan yapılır.
- Mod yoksa onay penceresi açılır. "Kur ve kullan" denirse:
  - Bu profilin Minecraft'ı açıksa önce kapatılır. En fazla 20 saniye beklenir.
  - LOW CLIENT modu profile kopyalanır. Modrinth'e erişilebiliyorsa launcher'ın standart modları da kurulur.
  - Kozmetik uygulanır. Oyun yeniden başlatıldığında görünür.
- Seçilen sürümde LOW CLIENT modu yoksa (ör. 1.20.1) kozmetik uygulanmaz ve açıklama gösterilir.

Kozmetik sayfası için sunucu adresi gerekir. `API_URL` şu an boş. Sunucu bu depodaki `backend/` klasöründeki Cloudflare Worker'dır ve içinde 96 kozmetik bulunur (`backend/cosmetics.json`). README'deki "Eğitim 2" adımına göre kurulup adresi `launcher/src/main/constants.ts` içinde `API_URL` olarak yazılmalıdır. Oyuncular da Ayarlar'dan kendi adreslerini girebilir.

## 5. Ortaklar

- Ana sayfadaki ortaklar listesine BandırmaCraft (`play.bandirmacraft.com`) geri eklendi. Craft Frostia'nın altında yer alır. Karta tıklanınca oyun açılır ve bu sunucuya bağlanır.
- Logo `launcher/assets/partners/bandirmacraft.png` olarak kaydedildi: 320x320, şeffaf arka plan siyaha çevrildi. Emblemin içindeki beyaz parçalar (panda, şapka, can simidi) olduğu gibi kaldı.
- Yeni ortak eklemek için `PARTNERS` listesine (`launcher/src/renderer/app.ts`) satır ekle ve logoyu `launcher/assets/partners/` içine koy.

## 6. Yayın

`main` dalına gönderilen kod değişiklikleri CI (`.github/workflows/release.yml`) tarafından `0.3.<çalışma numarası>` sürümü olarak derlenir ve yayınlanır. Sürüm numarası elle değiştirilmez. Yalnızca `docs/` ve `.md` dosyalarındaki değişiklikler yayın başlatmaz.

## 7. Doğrulama

- Launcher ana süreci TypeScript ile denetlendi. Node ve Electron tipleri olmadığı için taklit tanımlar kullanıldı. Orijinal sürümle karşılaştırıldığında gerçek yeni tip hatası yok.
- Renderer TypeScript denetimi: orijinal sürümle aynı, yalnızca eksik `three` modülü uyarısı var.
- Çalışma zamanı testi (ağ kapalı, Electron taklit edildi): 18/18 kontrol geçti. Kapsam: profil kaydetme, değiştirme, kopyalama, silme, eski profil, mod durumu, kurulum, onarım, desteklenmeyen sürüm ve 6 dilde metinler.
- Çeviri kaynağı üretici betikle çalıştırıldı. Üretilen JSON ve `.lang` dosyaları mevcut dosyalarla birebir aynı.
- Java değişiklikleri yalnızca metin ve yorumlardır. Derleme CI'daki `build-mod.bat` adımında doğrulanacak.
- Ortak logosu: 320x320, RGB, köşeleri siyah.

## 8. Doğrulanmayanlar

- Electron arayüzünün görünümü: profil kartı, simge ve renk seçici, onay penceresi, ortak kartı.
- Gerçek Minecraft: mod yükleme, kozmetiklerin oyunda görünmesi, oyunu kapatıp kurulumdan sonra yeniden açma.
- Modrinth indirmeleri ve kozmetik sunucusu.

## 9. Açık konular

- Kozmetik sunucu adresi (`API_URL`): projede hazır bir dış kozmetik sunucusu yok. Kozmetik sunucusu bu depodaki `backend/` klasöründeki Cloudflare Worker'dır. Kendi hesabında kurup adresini (`https://api.<alt-alan>.workers.dev`) verirsen `API_URL` ayarlanır.
- HUD önizlemesindeki `play.lowclient.gg` adresi.
- Dawn'daki profil özellikleri: hangileri profil başına olsun?
- `docs/launcher/` eski bir kopya. Hiçbir yapılandırma dosyası buna başvurmuyor, dokunulmadı.

## Değişen ana dosyalar

- `launcher/src/shared/profile-style.ts` (yeni): simge ve renk listeleri, doğrulama
- `launcher/src/shared/types.d.ts`, `launcher/src/shared/i18n/*.ts`
- `launcher/src/main/profiles.ts`, `launcher/src/main/game.ts`, `launcher/src/main/main.ts`, `launcher/src/preload/preload.ts`
- `launcher/src/core/instances.ts`, `launcher/src/core/http.ts`
- `launcher/src/renderer/app.ts` (profil editörü, kozmetik kapısı, `PARTNERS`), `launcher/src/renderer/index.html`, `launcher/src/renderer/low-theme.css`
- `launcher/assets/partners/bandirmacraft.png` (yeni): BandırmaCraft logosu
- `mod/` ve `mod-legacy/` içinde görünen metinler, `mod/lang/translations.mjs`
- `docs/LOW-CLIENT-v5.md` (bu dosya)
