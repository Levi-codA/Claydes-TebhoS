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
  // Teşhis: emojileri kimin sildiğini görmek için
  if (paket?.t?.startsWith('MESSAGE_REACTION_REMOVE')) console.log(`[TEŞHİS] ${paket.t} kullanıcı=${paket.d?.user_id || '-'} emoji=${paket.d?.emoji?.name || '-'} mesaj=${paket.d?.message_id}`);
  if (paket?.t === 'MESSAGE_REACTION_ADD') {
    const e = paket.d?.emoji || {};
    const kod = [...(e.name || '')].map((c) => c.codePointAt(0).toString(16)).join('-');
    console.log(`[TEŞHİS] MESSAGE_REACTION_ADD kullanıcı=${paket.d?.user_id || '-'} emoji=${e.name || '-'} (${kod}) id=${e.id || '-'} sunucu=${paket.d?.guild_id || '-'} mesaj=${paket.d?.message_id}`);
  }
  // Tebhos emojilerde rol listesi göndermiyor; discord.js bunu bekliyor
  if (paket?.t === 'GUILD_EMOJIS_UPDATE') for (const emoji of paket.d?.emojis || []) emoji.roles ??= [];
  // discord.js giriş sırasında "application" bilgisini bekler; Tebhos göndermiyor
  if (paket?.t === 'READY' && paket.d && !paket.d.application) paket.d.application = { id: paket.d.user.id, flags: 0 };
  if (!paket || !['GUILD_CREATE', 'GUILD_UPDATE'].includes(paket.t)) return;
  if (paket.d?.properties) Object.assign(paket.d, { ...paket.d.properties, ...paket.d });
}

function davetLinki(botId, izin = '0') {
  const web = (process.env.TEBHOS_WEB || 'https://tebhos.com').replace(/\/$/, '');
  return `${web}/oauth2/authorize?client_id=${botId}&permissions=${izin}&scope=bot`;
}

// TEBHOS mesaj şemasında Discord bileşenleri belgelenmediğinden arayüzlerde tepki menüleri kullanılır.
function ozellikUyarisi() {
  // Eski sürümlerle geriye dönük uyumluluk için boş bırakıldı.
}

module.exports = { ozellikUyarisi, API, adresleriAl, clientAyarlari, paketDuzelt, davetLinki };
