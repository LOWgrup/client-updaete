# LOW CLIENT — Kış Güncellemesi v39

## Son ekleme: Oyun başlatma öncesi akıllı mod kontrolü

- LOW CLIENT, profilin mod klasörünü oyun başlamadan önce tekrar tarar.
- Aynı mod kimliğini taşıyan birden fazla etkin JAR, eksik zorunlu bağımlılık ve modların kendi metadata dosyalarında açıkça beyan ettiği çakışmalar tespit edilirse oyun başlatılmaz.
- Tespit edilen sorunlar kullanıcıya listelenir; düzeltmeler Modlar bölümünden yapılabilir.
- Metadata'sı okunamayan dosyalar kesin uyumsuzluk kabul edilmez ve uyarı olarak bırakılır. Bu kontrol tüm olası oyun içi uyumsuzlukları garantiyle tespit ettiğini iddia etmez.

## Kozmetik bölümü

- Kozmetik sayfasındaki skin kütüphanesi, 3D önizleme, kategori sekmeleri, arama ve kozmetik kartları görünümden kaldırıldı.
- Sayfa; bakım rozeti, yeniden tasarım metni ve LOW CLIENT markası bulunan tek bir özel bakım ekranına dönüştürüldü.
- Ayarlardaki kozmetik sunucusu alanı da bakım süresince gizlendi.
- Bakım modu açıkken launcher, kozmetik sunucusuna bağlanma veya rastgele pelerin değiştirme işlemi başlatmaz.
- Türkçe, İngilizce, Almanca, Fransızca, İspanyolca ve Rusça bakım metinleri güncellendi.

## Doğrulama

- 51 TypeScript dosyası sözdizimi/transpile kontrolünden geçirildi.
- Altı dil dosyasındaki 441 çeviri anahtarının eşitliği kontrol edildi.
- Bakım ekranının gerekli HTML elemanları doğrulandı.
- Tam TypeScript derlemesi, çalışma ortamında `@types/node` ve `three` paketleri bulunmadığı için tamamlanamadı.
- Gerçek Minecraft başlatma testi henüz yapılmadı.
