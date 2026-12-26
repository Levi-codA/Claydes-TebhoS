const { EmbedBuilder } = require('discord.js');
const eko = require('../../utils/ekonomi/ekonomi');
const orman = require('../../utils/ekonomi/orman');
const { katalog } = require('../../utils/ekonomi/market');
const { baslik, yazar } = require('../../utils/core/stil');
const { E, MARKET_GORSEL } = require('../../utils/core/emojiler');
const { tepkileriEkle, menuKaydet } = require('../../utils/tebhos/tepkiMenu');

function anaEmbed(client, tr, kategoriler) {
  const secimler = kategoriler.map((k) => `${k.emoji} **${tr(k.ad)}**`).join('  ·  ');
  const e = new EmbedBuilder()
    .setColor('#5865F2')
    .setAuthor(yazar(client, tr('t_market')))
    .setDescription(`${baslik(tr('mk_menu_title'), 2)}
${tr('mk_menu_desc')}

${secimler}

🏠 Ana menüye dönmek için tepki ver.`);
  if (MARKET_GORSEL && /^https?:\/\//.test(MARKET_GORSEL)) e.setImage(MARKET_GORSEL);
  return e;
}

function satirlar(urun, tr, dil, sayi) {
  const ad = eko.urunAdi(urun, dil);
  if (urun.tur === 'kazma') {
    const k = urun.kazma;
    return `**${urun.no}** • ${urun.emoji} **${ad}**\n> 💰 ${tr('mk_price')}: **${sayi(urun.fiyat)}** ${E.coin} • 🔧 ${tr('mk_uses')}: **${k.hak}**\n> ⛏️ ${tr('mk_earn')}: ${sayi(k.kazanc[0])} – ${sayi(k.kazanc[1])} ${E.coin} • 🔮 XP: ${k.xp[0]}–${k.xp[1]}`;
  }
  if (urun.tur === 'balta') {
    const b = urun.balta;
    return `**${urun.no}** • ${urun.emoji} **${ad}**\n> 💰 ${tr('mk_price')}: **${sayi(urun.fiyat)}** ${E.coin} • 🔧 ${tr('mk_uses')}: **${b.hak}**\n> 🪵 ${tr('mk_wood')}: ${sayi(b.odun[0])} – ${sayi(b.odun[1])} • 🔮 XP: ${b.xp[0]}–${b.xp[1]}`;
  }
  if (urun.tur === 'kasa') {
    const sans = Object.entries(urun.kasa.sans).filter(([, v]) => v > 0).map(([n, v]) => `${orman.NADIRLIK[n].emoji} %${v}`).join(' • ');
    return `**${urun.no}** • ${urun.emoji} **${ad}**\n> 💰 ${tr('mk_price')}: **${sayi(urun.fiyat)}** ${E.coin}\n> 🎲 ${tr('mk_chance')}: ${sans}`;
  }
  return `**${urun.no}** • ${urun.emoji} **${ad}**\n> 💰 ${tr('mk_price')}: **${sayi(urun.fiyat)}** ${E.coin} • 🦋 +${urun.puan} ${tr('mk_pop')}`;
}

function kategoriEmbed(client, kategori, tr, config, bakiye) {
  const liste = kategori.urunler.map((u) => satirlar(u, tr, config.dil, eko.sayi)).join('\n\n');
  const ipucu = tr(kategori.id === 'pop' ? 'mk_hint_pop' : kategori.id === 'kasa' ? 'mk_hint_crate' : 'mk_hint', { p: config.prefix }) + (kategori.id === 'kasa' ? `\n${tr('mk_crate_note')}` : '');
  return new EmbedBuilder()
    .setColor('#5865F2')
    .setAuthor(yazar(client, tr('t_market')))
    .setDescription(`${baslik(`${kategori.emoji} • ${tr(kategori.ad)}`, 2)}\n\n${liste}\n\n${ipucu}\n\n🏠 Ana menü`)
    .setFooter({ text: tr('mk_balance', { coin: eko.sayi(bakiye) }) });
}

module.exports.run = async (client, message, args, config) => {
  const tr = config.t;
  const kategoriler = katalog();
  const emojiMap = new Map(kategoriler.map((k) => [k.emoji, k]));
  const msg = await message.reply({ embeds: [anaEmbed(client, tr, kategoriler)], allowedMentions: { repliedUser: false } });
  const menuEmojileri = [...emojiMap.keys(), '🏠'];
  menuKaydet(msg, {
    ownerId: message.author.id,
    sure: 15 * 60 * 1000,
    emojiler: menuEmojileri,
    handler: async ({ emoji }) => {
      if (emoji === '🏠') {
        await msg.edit({ embeds: [anaEmbed(client, tr, kategoriler)] });
        return;
      }
      const kategori = emojiMap.get(emoji);
      if (!kategori) return;
      const hesap = await eko.hesapGetir(message.author.id);
      await msg.edit({ embeds: [kategoriEmbed(client, kategori, tr, config, hesap.coin)] });
    },
  });
  await tepkileriEkle(msg, menuEmojileri);
};

module.exports._test = { kategoriEmbed, anaEmbed };
