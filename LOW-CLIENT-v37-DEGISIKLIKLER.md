# LOW CLIENT v37 – Güncelleme Notları

## Arayüz
- Ana ekran sadeleştirildi; merkezde siyah/sarı temalı FPS Boost kartı gösterilir.
- FPS Boost ana ekrana taşındı. Mevcut `fps-boost` kontrol kimliği ve `app.ts` kaydetme olayı korundu; ayar değişikliği otomatik kaydedilir.
- Ana ekranda gezinme menüsü, hesap ve dil kontrolleri gizlendi. Pencere küçült/kapat kontrolleri korundu.
- Diğer sayfaların kaynak kodu silinmedi; mevcut özellikleri ve renderer olaylarını gereksiz yere kaldırmamak için saklandı.

## Fabric API bağımlılığı
- `fabric-api` bağımlılığı bilerek kaldırılmadı veya isteğe bağlı yapılmadı.
- Mod kaynak kodu doğrudan Fabric API sınıflarını kullanıyor (ör. `ClientTickEvents`, `ClientLifecycleEvents`, `KeyMappingHelper`, `HudElementRegistry`, `AttackEntityCallback`). API olmadan bu modun derlenmesi/çalışması beklenmez.
- `fabric.mod.json` içindeki `${fabric_api_id}` değişkeni Gradle yapılandırmasında Minecraft 1.18+ için `fabric-api` olarak çözülür. Eksik bağımlılık için doğru çözüm, seçili Minecraft profiline uygun Fabric API JAR'ını aynı profilin `mods` klasörüne kurmaktır.
- `fabric_loader_dependencies.json` ile zorunlu bağımlılığı bastırmak önerilmez; bu, API'yi kurmaz ve modun API çağrılarını çalıştırmaz.

## Doğrulama
- Kaynak değişiklikleri yapıldı ve ZIP arşivi yeniden oluşturuldu.
- Bu ortamda `npm ci` zaman aşımına uğradığı için Electron/TypeScript derlemesi tamamlanamadı. Bu nedenle bu arşiv kaynak güncellemesidir; test edilmiş bir Windows kurulum EXE'si değildir.
