# Claydes - TEBHOS uyum güncellemesi

Bu paket, önceki Claydes projesinin tam kaynak kodudur. Yama değildir; proje klasörünün tamamını içerir.

## Yapılanlar

- TEBHOS mesajlarında desteklenmeyen Discord bileşenleri yerine emoji tepkileri kullanan menüler eklendi veya güncellendi.
- Yardım menüsü, oyun kurulum paneli, dil seçimi, liderlik/sıralama, taş-kağıt-makas, botlist yönetim paneli, botlist başvuru onayı ve otomatik rol paneli tepki akışları kullanır.
- Rol menüsü kurulumunda yalnızca emoji tepkisi seçeneği kullanılır.
- `C!sıralama` ve `C!siralama`, `C!liderlik` komutuna yönlendirilir.
- Liderlik listesi 10'ar kayıtla sayfalanır; coin, seviye ve popülerlik kategorileri emoji tepkileriyle değiştirilebilir. Kullanıcının kendi sırası da gösterilir.
- Tepki ekleme TEBHOS'un belgelenmiş HTTP API uç noktasından yapılır. Gateway `MESSAGE_REACTION_ADD` olayı menü işlemlerini yürütür.
- Önceki bileşen uyarısı kaldırıldı; bileşen desteği varmış gibi davranan yanıltıcı konsol mesajı artık gösterilmez.
- Botlist kurulumunun sonundaki yönerge paneli tepkileri de TEBHOS HTTP API üzerinden eklenir.

## Önemli TEBHOS koşulları

Tepkilerin eklenmesi için botta `ADD_REACTIONS` izni bulunmalı ve TEBHOS hesabının e-posta doğrulaması tamamlanmış olmalıdır. Kullanıcıların aynı emojiyle tekrar seçim yapabilmesi için menü tepkisini temizlemek üzere botta `MANAGE_MESSAGES` izni de bulunmalıdır.

## Çalıştırma

- Node.js 22 veya üzeri gerekir.
- `BOT_TOKEN` ve `MONGO_URI` ortam değişkenleri hosting panelinde tanımlı olmalıdır.
- `npm install` ardından `node index.js` ile çalıştırılır.

## Not


## Tepki menüleri ve liderlik iyileştirmesi (V5)
- Menü seçimlerinde kullanıcının tepkisi varsayılan olarak otomatik silinmez; seçilen emoji anında kaybolmaz.
- Menü mesajı düzenlendikten sonra aktif menü emojileri yeniden eklenir. Bu, API mesaj düzenleme sırasında tepkileri temizlerse menünün kaybolmasını önler.
- Yardım, oyunlar, market, dil, taş-kağıt-makas, liderlik ve mini oyunların tepki menüleri menü kaydını tepkiler eklenmeden önce oluşturur.
- Tepki olayları artık sırayla işlenir; menü hataları konsolda görünür ve aynı tepkinin birden fazla sisteme eşzamanlı gönderilmesi engellenir.
- Liderlik: coin, seviye, XP, popülerlik ve günlük seri kategorileri; 10 kişilik sayfalar, ilk üç madalyaları, kullanıcının global sırası ve emojiyle kategori/sayfa seçimi.
- Micup/miçup referansı kaynak kodda bulunmadı; TEBHOS uyum kodu korunmuştur.
