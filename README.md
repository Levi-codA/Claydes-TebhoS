# Claydes Bot (TEBHOS)

Node.js 22+ ve MongoDB ile çalışan Claydes bot projesi.

## Kurulum

1. `npm install` çalıştırın.
2. Hosting ortam değişkenlerine `BOT_TOKEN` ve `MONGO_URI` ekleyin.
3. İsteğe bağlı olarak `TEBHOS_API` değişkenini tanımlayın; varsayılan adres `https://api.tebhos.com` olur.
4. `config.json` içindeki prefix ve bot sahibi kimliklerini düzenleyin.
5. `node index.js` ile başlatın.

## TEBHOS notları

- Proje, TEBHOS Gateway ve HTTP API'siyle konuşmak için `discord.js` istemci katmanını kullanır.
- Menü seçimleri için TEBHOS'un desteklediği mesaj tepkileri kullanılır; Discord mesaj bileşenlerine (buton/seçim menüsü) dayanılmaz.
- Tepkiler için `ADD_REACTIONS` ve doğrulanmış TEBHOS hesabı gerekir. Tekrarlanan seçimlerin temizlenmesi için `MANAGE_MESSAGES` önerilir.
- Yardım menüsündeki TEBHOS bağlantısı: https://docs.tebhos.com/tr/

Daha ayrıntılı değişiklikler için `GUNCELLEME_NOTLARI.md` dosyasına bakın.
