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

- Her profilin kendi klasörü var: `%AppData%\.lowclient\instances\<profil-id>`.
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
- **Oyun kayıtları:** Her oyun oturumu `%AppData%\.lowclient\sessions.json` içine başlangıç ve bitiş zamanıyla yazılır (en fazla 5000 kayıt, 2 saniyeden kısa oturumlar atlanır).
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

## Ek: HUD-Editor nur bis 1.13 (Legacy)

- Der HUD-Editor (rechte Shift-Taste und Knopf „HUD bearbeiten“ im Mods-Menü) ist im Fabric-Build (`mod/`, 1.14 und neuer) ausgeschaltet: `EzClient.HUD_EDITOR = false`.
- Im Legacy-Build (`mod-legacy/`, 1.8.9–1.13.2) bleibt er aktiv, wie gewünscht auch für 1.8.9.
- Um ihn für die Fabric-Versionen wieder einzuschalten, `HUD_EDITOR` auf `true` setzen.

## Ek: HUD-Editor auf allen Versionen

- `EzClient.HUD_EDITOR = true`: der HUD-Editor (rechte Shift-Taste und „HUD bearbeiten“ im Mods-Menü) ist auf allen unterstützten Versionen aktiv, Legacy und Fabric.

## Ek: Client-Sekmen mit Versionsbereich (wie bei Lunar)

- Der Profil-Dialog zeigt Sekmen: Fabric, PvP, Forge, Quilt. Die Versionsliste zeigt nur Versionen im Bereich des gewählten Clients mit LOW-CLIENT-Mod.
- Bereiche in `launcher/src/shared/client-ranges.ts`: Fabric 1.14 bis 1.16.5; PvP 1.8.9; Forge bis 1.12.2 und Quilt 1.12.2 bis 1.20.1 (deaktiviert, „Yakında“, bis der Motor da ist).

## Ek: Keine Versionsgrenzen mehr

- Alle Clients haben keine Obergrenze mehr (`NO_LIMIT` in `client-ranges.ts`). Angezeigt wird jede Version, für die der Loader und ein LOW-CLIENT-Build vorhanden sind.
- Forge, NeoForge und Quilt bleiben „Yakında“, bis dafür ein Startmotor vorhanden ist.

## Ek: Quilt

- Quilt ist eine eigene Loader-Art (`quilt`). Die Quilt-Sekme im Profil-Dialog ist aktiv; ein Profil speichert seinen Loader (`profile.loader`). Ältere Profile ohne Loader werden aus der Version abgeleitet.
- Versionen kommen aus dem Quilt-Meta (`meta.quiltmc.org/v3`). Fällt die Abfrage aus, bleiben Fabric und Legacy verfügbar.
- Modrinth-Suche und Mods für Quilt: Quilt-Builds und Fabric-Builds (Quilt lädt Fabric-Mods). Standard-Pakete: `quilted-fabric-api`, Sodium, Lithium, FerriteCore, Mod Menu, Iris.
- Forge ist weiterhin deaktiviert (kein Startmotor).

## Ek: Fabric mit allen Versionen, HUD-Editor ab 1.14.4

- Die Fabric-Sekme zeigt alle Versionen mit Fabric oder Legacy Fabric, auch ohne LOW-CLIENT-Mod. Spielbar sind sie trotzdem.
- Das Profil speichert den Loader der gewählten Version (Legacy-Versionen starten mit Legacy Fabric).
- HUD-Editor: nur auf Fabric-Builds ab 1.14.4 (`mod/`, `HUD_EDITOR = true`). Legacy-Builds (`mod-legacy/`, `HUD_EDITOR = false`) haben keinen HUD-Editor, sind aber spielbar.
- PvP (1.8.9) bleibt als eigene Sekme bestehen.

## Ek: RAM-Hinweis und FPS-Erklärung

- Im Profil-Dialog erscheint ab 8 GB RAM ein Hinweis: mehr RAM bedeutet nicht automatisch mehr FPS, die Java-Speicherbereinigung (GC) kann bei großem Speicher ruckeln.
- Die Beschreibung von FPS Boost (Einstellungen) erklärt, was die Option tut: FPS-Mods, GC-Optimierung und Prozesspriorität.
- Nicht umgesetzt: „Max FPS im Hintergrund / im Hauptmenü“. Das braucht Code im Mod (Fenster-Fokus und Menüstatus), der Launcher kann es nicht setzen.

## Ek: Skin-Bibliothek

- Im Kozmetik-Bereich gibt es „Skin“: einen Spielernamen eingeben, Ergebnis mit Vorschau anzeigen, speichern.
- Gespeicherte Skins liegen in `%AppData%\.lowclient\skins\` (PNG je UUID, Liste in `index.json`).
- „Hesabıma uygula“ lädt den Skin mit dem aktiven Microsoft-Konto hoch (Minecraft-Services). Offline-Konten werden abgelehnt.
- Die Skin-Suche ist unabhängig von der Kosmetik-Wartung.
- Datenquellen: Mojang-API (Name zu UUID), Session-Server (Skin-Textur), Minecraft-Services (Upload). Nicht gegen die echten Server getestet.

## Ek: Kozmetik ohne Wartung, Skin-Vorschau in 3D

- Der Kozmetik-Bereich ist wieder aktiv (`COSMETICS_MAINTENANCE = false`). Pelerinwahl und Vorschau funktionieren.
- Im Skin-Bereich gibt es eine eigene 3D-Vorschau. Gesuchte Skins und gespeicherte Skins (Klick auf die Karte) werden dort gezeigt. „Zurück zu meinem Skin“ stellt den eigenen Skin wieder her.
- Pelerin- und Kosmetikwechsel werden in beiden Vorschauen gezeigt.

## Ek: Eigenes Namensschild mit LC (nur Fabric)

- Im Fabric-Build (`mod/`, HUD-Editor-Versionen 1.14.4 bis 26.3) wird das eigene Namensschild immer angezeigt und bekommt ein goldenes „LC“ davor.
- Umsetzung: `mod/.../mixin/NameTagMixin.java` (`shouldShowName` und `renderNameTag`), mit `require = 0`: findet eine Version die Methode nicht, bleibt das Spiel unverändert.
- Nicht getestet: Die Methodennamen stammen aus den Mojang-Mappings und müssen in der CI-Derlemesi bzw. im Spiel geprüft werden.

## Ek: Kozmetik wieder in Wartung

- `COSMETICS_MAINTENANCE = true`: Kozmetik-Auswahl und Pelerinwahl sind wieder gesperrt („Bakımda“). Die Skin-Suche und -Verwaltung ist davon nicht betroffen.
