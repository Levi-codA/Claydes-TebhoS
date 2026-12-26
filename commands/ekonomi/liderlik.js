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
const SAYFA_BOYUTU = 10;
const MADALYALAR = ['🥇', '🥈', '🥉'];
const NAV = { '🪙': 'coin', '⭐': 'seviye', '✨': 'xp', '🦋': 'populerlik', '🔥': 'seri' };

function turBul(girdi) {
  const normal = normalize(girdi || 'coin');
  return TURLER[TUR_ESLE[normal] || normal] || TURLER.coin;
}

function siralamaFiltresi(tur, kayit) {
  const alan = tur.alan;
  const deger = Number(kayit?.[alan] || 0);
  const xp = Number(kayit?.xp || 0);
  const userId = String(kayit?.userId || '');
  if (!deger) return null;
  const esitlik = [{ [alan]: { $gt: deger } }];
  if (alan !== 'xp') {
    esitlik.push({ [alan]: deger, xp: { $gt: xp } });
    esitlik.push({ [alan]: deger, xp, userId: { $lt: userId } });
  } else {
    esitlik.push({ [alan]: deger, userId: { $lt: userId } });
  }
  return { $and: [tur.filtre, { $or: esitlik }] };
}

async function siralamaVerisi(client, tur, sayfa, prefix, userId) {
  const toplam = await Kullanici.countDocuments(tur.filtre);
  const toplamSayfa = Math.max(1, Math.ceil(toplam / SAYFA_BOYUTU));
  const aktifSayfa = Math.min(Math.max(1, Number(sayfa) || 1), toplamSayfa);
  const sort = { [tur.alan]: -1 };
  if (tur.alan !== 'xp') sort.xp = -1;
  sort.userId = 1;

  const kayitlar = await Kullanici.find(tur.filtre)
    .sort(sort)
    .skip((aktifSayfa - 1) * SAYFA_BOYUTU)
    .limit(SAYFA_BOYUTU)
    .lean();

  const satirlar = await Promise.all(kayitlar.map(async (k, i) => {
    const sira = (aktifSayfa - 1) * SAYFA_BOYUTU + i + 1;
    const user = await client.users.fetch(k.userId).catch(() => null);
    const ad = user?.globalName || user?.username || `Kullanıcı-${String(k.userId).slice(-5)}`;
    const rozet = sira <= 3 ? MADALYALAR[sira - 1] : `**${sira}.**`;
    const isaret = k.userId === userId ? ' ◀️ **Sen**' : '';
    return `${rozet} **${ad}** — ${tur.yaz(k)}${isaret}`;
  }));

  const benimHesabim = await Kullanici.findOne({ userId }).select(`userId ${tur.alan} xp`).lean();
  let benimSiram = null;
  if (benimHesabim && Number(benimHesabim[tur.alan] || 0) > 0) {
    const usttekiler = await Kullanici.countDocuments(siralamaFiltresi(tur, benimHesabim));
    benimSiram = usttekiler + 1;
  }

  const baslangic = toplam ? (aktifSayfa - 1) * SAYFA_BOYUTU + 1 : 0;
  const bitis = Math.min(aktifSayfa * SAYFA_BOYUTU, toplam);
  const aciklama = satirlar.length ? satirlar.join('\n') : 'Bu kategoride henüz sıralamaya giren kullanıcı yok.';
  const embed = new EmbedBuilder()
    .setColor(0xF1C40F)
    .setAuthor({ name: `${tur.emoji} Claydes • Global Liderlik`, iconURL: client.user.displayAvatarURL() })
    .setTitle(tur.ad)
    .setDescription(`${aciklama}\n\n**${baslangic}-${bitis} / ${eko.sayi(toplam)}** kullanıcı gösteriliyor.`)
    .addFields(
      { name: '📍 Senin konumun', value: benimSiram ? `**#${eko.sayi(benimSiram)}** sıradasın.` : 'Bu kategoride henüz puanın bulunmuyor.', inline: true },
      { name: '📄 Sayfa', value: `**${aktifSayfa} / ${toplamSayfa}**`, inline: true },
      { name: '🏆 İlk üç', value: '🥇 1. • 🥈 2. • 🥉 3.', inline: true },
    )
    .addFields({ name: '📚 Kategoriler', value: '🪙 Coin  •  ⭐ Seviye  •  ✨ XP  •  🦋 Popülerlik  •  🔥 Günlük seri', inline: false })
    .setFooter({ text: `${prefix}sıralama [coin/seviye/xp/popülerlik/seri] [sayfa] • Kategori ve sayfa için tepkileri kullan.` })
    .setTimestamp();
  return { embed, aktifSayfa, toplamSayfa };
}

module.exports.run = async (client, message, args, config) => {
  const trType = turBul(args[0]);
  let tur = trType;
  let sayfa = Math.max(1, Number(args[1]) || 1);
  const ilk = await siralamaVerisi(client, tur, sayfa, config.prefix, message.author.id);
  sayfa = ilk.aktifSayfa;
  let toplamSayfa = ilk.toplamSayfa;
  const panel = await message.reply({ embeds: [ilk.embed], allowedMentions: { parse: [] } });

  menuKaydet(panel, {
    ownerId: message.author.id,
    sure: 15 * 60 * 1000,
    emojiler: [...Object.keys(NAV), '◀️', '▶️'],
    handler: async ({ emoji }) => {
      if (NAV[emoji]) {
        tur = TURLER[NAV[emoji]];
        sayfa = 1;
      } else if (emoji === '◀️') sayfa = Math.max(1, sayfa - 1);
      else if (emoji === '▶️') sayfa = Math.min(toplamSayfa, sayfa + 1);
      else return;

      const yeni = await siralamaVerisi(client, tur, sayfa, config.prefix, message.author.id);
      sayfa = yeni.aktifSayfa;
      toplamSayfa = yeni.toplamSayfa;
      await panel.edit({ embeds: [yeni.embed] });
    },
  });

  const eklenen = await tepkileriEkle(panel, [...Object.keys(NAV), '◀️', '▶️']);
  const basarisiz = eklenen.filter((x) => !x.ok);
  if (basarisiz.length) {
    await message.channel.send(`⚠️ Sıralama tepkileri eklenemedi: ${basarisiz.map((x) => `${x.emoji} (${x.error?.message || 'hata'})`).join(', ')}`);
  }
};

module.exports._test = { turBul, siralamaFiltresi, TURLER };
