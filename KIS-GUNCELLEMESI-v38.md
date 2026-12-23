# LOW CLIENT – Kış Güncellemesi v38

Bu paket, v37 kaynaklarının üzerine beş ek geliştirme ve ilgili oyun içi ölçüm altyapısını ekler.

## Yeni özellikler

### FPS Benchmark
- Ayarlar bölümünden 60 saniyelik test başlatılır.
- Minecraft içinde çalışan LOW CLIENT modu, oyun FPS değerini saniyede bir örnekleyerek yerel JSONL dosyasına yazar.
- Launcher ortalama, en düşük ve en yüksek FPS değerlerini; ayrıca saniyelik örneklerden hesaplanan yaklaşık düşük FPS göstergesini sunar.
- Bu ölçüm gerçek zamanlı oyun FPS verisidir; CPU/RAM kullanımından FPS tahmini yapılmaz.
- Test, ilgili Minecraft sürümünde desteklenen LOW CLIENT modunun yüklü olmasını gerektirir.

### Mod çakışma denetimi
- Etkin Fabric/Quilt JAR dosyalarının metadata kayıtlarını inceler.
- Yinelenen mod kimliklerini, eksik zorunlu bağımlılıkları ve modların açıkça beyan ettiği çakışmaları gösterir.
- Bu denetim metadata tabanlıdır; Minecraft sürüm aralığı veya çalışma zamanı uyumluluğunu kesin olarak kanıtlamaz.

### FPS Boost geri alma
- FPS Boost ilk uygulandığında mevcut `options.txt` için orijinal ayar yedeği saklanır.
- FPS Boost kapatılıp oyun yeniden başlatıldığında önceki grafik ayarları geri yüklenir.
- Orijinal ayarlar bulunmadıysa, geri yükleme sonrasında dosya da önceki durumuna döndürülür.

### Profil yedekleme ve geri yükleme
- Modlar, config, kaynak paketleri, shader paketleri, dünyalar, ekran görüntüleri, sunucu listesi ve ilgili oyun ayarları ZIP yedeğine eklenir.
- Profil adı, Minecraft sürümü, RAM, loader, ikon ve renk ayarları da yedekte saklanır.
- Geri yükleme, aynı Minecraft sürümündeki profile yapılır. Geri yüklenen içerik ilgili profil klasöründeki yedek kapsamındaki mevcut içeriklerin yerini alır.
- Arşiv yolları denetlenir; yol taşması ve 800 MB üzerindeki genişletilmiş içerik reddedilir.

### Otomatik çökme raporu
- Minecraft beklenmedik biçimde kapandığında yerel JSON raporu oluşturulur.
- Rapor; launcher/Minecraft sürümü, profil, işletim sistemi bilgileri, çıkış kodu ve son 300 log satırını içerir.
- Son raporun bağlantısı launcher yeniden başlatıldığında da korunur.

## Derleme / doğrulama notu

Bu ZIP kaynak kodudur; hazır EXE değildir. Renderer TypeScript sözdizimi kontrolü ve altı dilde çeviri anahtarlarının eşitliği doğrulanmıştır. Tam launcher TypeScript derlemesi için npm bağımlılıkları gerekir. Fabric modlarını derlemek için Gradle wrapper dağıtımının ve mod bağımlılıklarının indirilmesi gerekir. Bu çalışma ortamında ağ/DNS erişimi olmadığından tam Electron/Java derlemesi ve oyun içi FPS karşılaştırması tamamlanamadı.

Lunar Client ile performans üstünlüğü iddiası, aynı bilgisayar, Minecraft sürümü, dünya/alan, görüş mesafesi ve mod ayarlarıyla yapılacak gerçek testlerden sonra değerlendirilebilir.
