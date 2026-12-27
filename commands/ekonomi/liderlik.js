const { EmbedBuilder } = require('discord.js');
const Kullanici = require('../../models/Kullanici');
const eko = require('../../utils/ekonomi/ekonomi');
const { normalize } = require('../../utils/core/yardimci');
const { tepkileriEkle, menuKaydet } = require('../../utils/tebhos/tepkiMenu');

const TURLER = {
  coin: { alan: 'coin', ad: 'Coin Zenginleri', emoji: '🪙', filtre: { coin: { $gt: 0 } }, yaz: (k) => `${eko.sayi(k.coin)} 🪙` },
  seviye: { alan: 'seviye', ad: 'Seviye Liderleri', emoji: '⭐', filtre: { seviye: { $gt: 1 } }, yaz: (k) => `Seviye ${eko.sayi(k.seviye)} • ${eko.sayi(k.xp || 0)} XP` },
  xp: { alan: 'xp', ad: 'XP Liderleri', emoji: '✨', filtre: { xp: { $gt: 0 } }, yaz: (k) => `${eko.sayi(k.xp)} XP` },
  populerlik: { alan: 'populerlik', ad: 'Popülerlik Liderleri', emoji: '🦋', filtre: { populerlik: { $gt: 0 } }, yaz: (k) => `${eko.sayi(k.populerlik)} 🦋` },
  seri: { alan: 'seri', ad: 'Günlük Seri Liderleri', emoji: '🔥', filtre: { seri: { $gt: 0 } }, yaz: (k) => `${eko.sayi(k.seri)} gün 🔥` },
};
const TUR_ESLE = {
  para: 'coin', zengin: 'coin', coins: 'coin', level: 'seviye', seviye: 'seviye',
  populer: 'populerlik', popular: 'populerlik', popularity: 'populerlik', pop: 'populerlik',
  experience: 'xp', tecrube: 'xp', tecrübe: 'xp', streak: 'seri', gunluk: 'seri', günlük: 'seri',
};
const ILK_KAC = 10;
const MADALYALAR = ['🥇', '🥈', '🥉'];
const NAV = { '🪙': 'coin', '⭐': 'seviye', '✨': 'xp', '🦋': 'populerlik', '🔥': 'seri' };

function turBul(girdi) {
  const normal = normalize(girdi || 'coin');
  return TURLER[TUR_ESLE[normal] || normal] || TURLER.coin;
}

async function siralamaVerisi(client, tur) {
  const sort = { [tur.alan]: -1 };
  if (tur.alan !== 'xp') sort.xp = -1;
  sort.userId = 1;

  const kayitlar = await Kullanici.find(tur.filtre).sort(sort).limit(ILK_KAC).lean();

  const satirlar = await Promise.all(kayitlar.map(async (k, i) => {
    const user = await client.users.fetch(k.userId).catch(() => null);
    const ad = user?.globalName || user?.username || `Kullanıcı-${String(k.userId).slice(-5)}`;
    const rozet = MADALYALAR[i] || `**${i + 1}.**`;
    return `${rozet} **${ad}** — ${tur.yaz(k)}`;
  }));

  return new EmbedBuilder()
    .setColor(0xF1C40F)
    .setTitle(`${tur.emoji} ${tur.ad}`)
    .setDescription(satirlar.join('\n') || 'Bu kategoride henüz sıralamaya giren kullanıcı yok.');
}

module.exports.run = async (client, message, args) => {
  const embed = await siralamaVerisi(client, turBul(args[0]));
  const panel = await message.reply({ embeds: [embed], allowedMentions: { parse: [] } });
  const emojiler = Object.keys(NAV);

  menuKaydet(panel, {
    ownerId: message.author.id,
    sure: 15 * 60 * 1000,
    emojiler,
    handler: async ({ emoji }) => {
      if (!NAV[emoji]) return;
      await panel.edit({ embeds: [await siralamaVerisi(client, TURLER[NAV[emoji]])] });
    },
  });

  const eklenen = await tepkileriEkle(panel, emojiler);
  const basarisiz = eklenen.filter((x) => !x.ok);
  if (basarisiz.length) {
    await message.channel.send(`⚠️ Sıralama tepkileri eklenemedi: ${basarisiz.map((x) => `${x.emoji} (${x.error?.message || 'hata'})`).join(', ')}`);
  }
};

module.exports._test = { turBul, TURLER };
