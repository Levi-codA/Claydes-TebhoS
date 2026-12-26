// discord.js'i Tebhos'a uyduran ayarlar
const API = process.env.TEBHOS_API || 'https://api.tebhos.com';

// Tebhos'un adres listesi (resim sunucusu, web adresi vb.)
async function adresleriAl() {
  try {
    const cevap = await fetch(`${API}/.well-known/tebhos`);
    const veri = await cevap.json();
    return veri.endpoints || {};
  } catch (err) {
    console.error('[TEBHOS] Adres listesi alınamadı:', err.message);
    return {};
  }
}

function clientAyarlari(adresler) {
  const rest = { api: API, version: '1' };
  const resim = adresler.media || adresler.static_cdn;
  if (resim) rest.cdn = resim.replace(/\/$/, '');
  return { rest, ws: { version: 1 } };
}

// Tebhos sunucu bilgisini "properties" içinde gönderir; discord.js üst seviyede bekler
function paketDuzelt(paket) {
  // discord.js giriş sırasında "application" bilgisini bekler; Tebhos göndermiyor
  if (paket?.t === 'READY' && paket.d && !paket.d.application) paket.d.application = { id: paket.d.user.id, flags: 0 };
  if (paket?.t === 'INTERACTION_CREATE') console.log('[TEBHOS] Buton/menü tıklaması geldi.');
  if (!paket || !['GUILD_CREATE', 'GUILD_UPDATE'].includes(paket.t)) return;
  if (paket.d?.properties) Object.assign(paket.d, { ...paket.d.properties, ...paket.d });
}

function davetLinki(botId, izin = '0') {
  const web = (process.env.TEBHOS_WEB || 'https://tebhos.com').replace(/\/$/, '');
  return `${web}/oauth2/authorize?client_id=${botId}&permissions=${izin}&scope=bot`;
}

// Buton/menü içeren mesajlarda Tebhos desteklemiyorsa konsola yazar (mesajın kendisine dokunmaz)
function ozellikUyarisi(client) {
  const istek = client.rest.request.bind(client.rest);
  const uyar = (ek) => console.warn(`[TEBHOS] Tebhos'da buton/menü özelliği yok. ${ek}`);
  client.rest.request = async (secenek) => {
    const bilesenli = secenek.body?.components?.length > 0;
    let cevap;
    try {
      cevap = await istek(secenek);
    } catch (err) {
      if (bilesenli) uyar(`Mesaj gönderilemedi: ${err.message}`);
      throw err;
    }
    // Tebhos dönen mesajda butonları/menüleri geri vermiyorsa göstermiyor demektir
    if (bilesenli && !cevap?.components?.length) uyar('Mesaj gitti ama butonlar/menüler görünmüyor.');
    return cevap;
  };
}

module.exports = { ozellikUyarisi, API, adresleriAl, clientAyarlari, paketDuzelt, davetLinki };
