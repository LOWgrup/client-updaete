# LOW CLIENT v7: değişiklik notları

## Özet

- v6'nın güncelleme penceresi değişikliği geri alındı (orijinal metinler ve pencere).
- Kozmetik menüsü: menüde rozet yok; yalnızca kozmetik sekmesine tıklanınca sayfada „Bakımda“ yazar.
- Standart Modrinth modları: eksik veya silinmiş olanlar açılışta otomatik yeniden kurulur.
- Profillere dışarıdan mod (.jar) ve paket (.zip) eklenebilir: Mods sayfasında „Dosyadan ekle“.
- Oyun başlatıldıktan 3 saniye sonra launcher kapanma davranışı (Ayarlar → „Kapat (3 sn sonra)“) korundu.

## 1. Kozmetik: bakım

- `launcher/src/shared/flags.ts` içindeki `COSMETICS_MAINTENANCE` (`true` = bakımda).
- Kozmetik sekmesine tıklanınca sayfada yalnızca „Bakımda“ görünür.
- Ana süreçte tüm `cosmetics:*` işlemleri reddedilir; Kosmetik-Server'a istek gitmez.

## 2. Modrinth standart modları

- Fabric paketi: Fabric API, Sodium, Lithium, FerriteCore, Mod Menu, Iris.
- Açılışta her paket dosyasının diskte olup olmadığına bakılır. Eksikse (silinmişse veya paket listesi değiştiyse) Modrinth'ten yeniden indirilir.
- Devre dışı bırakılmış (.disabled) paket modları eksik sayılmaz; kullanıcı kararı korunur.
- Modrinth'e ulaşılamazsa mevcut dosyalarla başlatılır, bir sonraki açılışta tekrar denenir.
- FPS Boost modları (Entity Culling, ImmediatelyFast, Dynamic FPS) yalnızca FPS Boost açıkken kurulur.
- Modrinth proje adları bu ortamdan doğrulanamadı; ilk gerçek başlatmada kontrol edilmeli.

## 3. Dosyadan mod ekleme

- Mods sayfasında „Dosyadan ekle“: Mod sekmesinde `.jar`, Resourcepack/Shader sekmelerinde `.zip` seçilebilir (birden çok dosya).
- Mod için `fabric.mod.json` gerekir; Forge modları (mods.toml) reddedilir.
- Aynı adlı dosya zaten varsa import tamamen iptal edilir ve hangi dosyanın sorun olduğu gösterilir.
- Eklenen modlar „Kullanıcı“ olarak işaretlenir ve launcher tarafından silinmez.

## 4. Oyun başlatma

- „Oynarken başlatıcı“ ayarı: „Kapat (3 sn sonra)“ (değer `hide`). Minecraft başladıktan 3 saniye sonra launcher kapanır; Minecraft çalışmaya devam eder.

## Doğrulama

- `npm run build` (ana süreç + renderer) hatasız geçti.
- Dosya import testi: geçerli mod kopyalandı ve listelendi; tekrar eden, Forge, bozuk zip ve yanlış uzantılı dosyalar reddedildi.

## Doğrulanmayanlar

- Electron arayüzü (Mods sayfası düğmesi, bakım sayfası).
- Windows'ta 3 saniye sonra kapanma ve Minecraft'ın bu sırada çalışmaya devam etmesi.
- Modrinth indirmeleri ve gerçek Minecraft oturumu.

## Ek: Profil kartında „Mod ekle“

- Profiller sayfasında her profil kartında „Mod ekle“ düğmesi var. Mods sayfasındaki import ile aynı işi yapar (`.jar` dosyaları, birden çok seçilebilir).

## Ek: Profil klasörü ve kurulu modlar

- Her profilin kendi klasörü var: `%AppData%\.ezclient\instances\<profil-id>`.
- Profil kartına tıklanınca (veya „Modları görüntüle“ düğmesiyle) bölüm açılır: klasör yolu, „Klasörü aç“ düğmesi ve kurulu modların listesi.
- Devre dışı modlar soluk gösterilir; Pack modları ayrıca etiketlenir.
- „Klasörü aç“, klasör yoksa önce oluşturur.

## Ek: Ortaklar ve profil modları

- Ortak eklendi: BandırmaCraft (`play.bandirmacraft.com`), logo `launcher/assets/partners/bandirmacraft.png` (beyaz arka plan siyaha çevrildi).
- Profil bölümündeki her mod için aç/kapat ve sil düğmeleri var (ezclient modu hariç). Silmeden önce onay sorulur.

## Ek: Oyun açılmama düzeltmesi

- Modu „Kapat (3 sn sonra)“ iken launcher penceresi kapansa da launcher süreci, oyun çalıştığı sürece açık kalır. Önceden süreç de kapanıyordu.
- Oyun, launcher kapalıyken çökerse bir hata penceresi gösterilir (son satırlarla).
- Pencere kapalıyken launcher tekrar açılırsa yeni pencere açılır.

## Ek: Haberler, oyuncu istatistikleri, son oynananlar, performans widget'ı

- **Haberler** (üst menü): `backend/news.json` içeriği (güncelleme ve özellik listesi, 6 dilde) tarih sırasıyla, her haberde görsel ve etiketle gösterilir. Üstte LOW CLIENT banner'ı.
- **Oyun kayıtları:** Her oyun oturumu `%AppData%\.ezclient\sessions.json` içine başlangıç ve bitiş zamanıyla yazılır (en fazla 5000 kayıt, 2 saniyeden kısa oturumlar atlanır).
- **Oyuncu istatistikleri** (Hesap penceresi): toplam süre, oturum sayısı, profile göre süre, haftanın günlerine göre süre, giriş saatlerine göre oturum sayısı.
- **Son oynananlar** (Profiller sayfası): en son oynanan 4 profil; tıklanınca oyunu başlatır.
- **Performans widget'ı** (Ayarlar → Performans widget'ı): Ana sayfada CPU, bellek ve oyun durumunu 2 saniyede bir gösterir.

## Ek: Haberler (sürüm bazlı) ve Windows kurulum ekranı

- **Haberler:** Sayfa GitHub'daki tüm LOW-CLIENT sürümlerini (en yeni üstte) gösterir. Her sürüm için `backend/news.json` içinde aynı `version` değerine sahip bir haber varsa o gösterilir; yoksa „Bu sürüm için not eklenmedi“ yazar. `version` alanı olmayan eski haberler artık gösterilmez.
  - Yeni sürüm çıkınca `backend/news.json` dosyasına o sürümün `version` değeriyle yeni bir haber ekleyin (6 dil).
  - Backend (`/api/news`) kullanılıyorsa değişikliğin görünmesi için backend'i de yeniden yayınlamak gerekir.
- **Kurulum ekranı:** `launcher/build/installer-sidebar.bmp` (kenar çubuğu), `installer-header.bmp` (başlık), `installer.nsh` (koyu arka plan, „LOW CLIENT Kurulum“). Kurulum dili seçilebilir (Türkçe / İngilizce). Derleme NSIS ile test edildi.

## Ek: Discord-Durumu ve büyük pencere

- **Discord Rich Presence** (`launcher/src/main/discord.ts`): Launcher açıkken Discord'da „LOW CLIENT · Launcher’da“, oyun çalışırken „Minecraft oynuyor · Profil · Sürüm“ (oyun süresiyle) görünür.
  - Çalışması için `DISCORD_CLIENT_ID` değerine Discord Developer Portal'dan alınan Application ID yazılmalı. Boşsa hiçbir şey gönderilmez.
  - Büyük resim için Rich Presence → Art Assets bölümüne `logo` adıyla bir görsel yüklenebilir (zorunlu değil).
- **Pencere:** Büyük ekranlarda (1900×1000 ve üzeri) pencere 1680×1000 ve yazı %20 büyük; orta ekranlarda (1600×900) 1520×940 ve %10 büyük.

## Ek: Kurulum hatası ve Ana Sayfa

- **Kurulum (NSIS) hatası düzeltildi:** `build/installer.nsh` artık `MUI_BGCOLOR`/`MUI_TEXTCOLOR` tanımlarını önce `!undef` ile kaldırıyor. Önceden makensis „already defined“ hatasıyla duruyordu. Yerel NSIS 3.09 ile doğrulandı.
- **Ana Sayfa:** `launcher/src/renderer/home-polish.css` (`low-theme.css`'ten sonra yüklenir): karakter arkasında ışıltı, hap şeklinde etiket, altın üst kenarlı başlatma kartı, hafif nabız atan başlat düğmesi, düzenli performans widget'ı, ortak/sunucu kartlarında parlama efekti, giriş animasyonu. „Hareketi azalt“ tercihinde animasyonlar kapanır.
- Derleme scripti `home-polish.css` dosyasını da kopyalıyor (`scripts/build-renderer.mjs`).

## Ek: Discord „Oynuyor“

- Launcher açıkken Discord durumu „Oynuyor“ (Discord başlığında „Oynuyor LOW CLIENT“). Oyun çalışırken „Minecraft oynuyor · Profil · Sürüm“ ve süre.
- Discord Developer Portal'da uygulamanın adı „LOW CLIENT“ olmalı; başlıktaki uygulama adı oradan gelir.
