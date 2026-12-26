const { EmbedBuilder } = require('discord.js');
const M = require('../../utils/oyun/oyunMantik');
const { baslik, yazar } = require('../../utils/core/stil');
const { E } = require('../../utils/core/emojiler');
const { tepkileriEkle, menuKaydet } = require('../../utils/tebhos/tepkiMenu');

// Taş, Kağıt, Makas: C!tkm (bahissiz, bota karşı)
const SECENEKLER = [E.tas, E.kagit, E.makas];
const SURE_MS = 30000;
const RENK = { kazandi: '#2ECC71', kaybetti: '#E74C3C', berabere: '#FFFFFF' };
const TERS = { kazandi: 'kaybetti', kaybetti: 'kazandi', berabere: 'berabere' };

function panel({ client, tr, sen, bot, sonuc, durum }) {
  const senMetin = sen === null ? tr('tkm_choose') : `${SECENEKLER[sen]} ${tr({ kazandi: 'tkm_win', kaybetti: 'tkm_lose', berabere: 'tkm_draw' }[sonuc])}`;
  const botMetin = bot === null ? '❓' : `${SECENEKLER[bot]} ${tr({ kazandi: 'tkm_bot_win', kaybetti: 'tkm_bot_lose', berabere: 'tkm_draw' }[TERS[sonuc]])}`;
  const embed = new EmbedBuilder()
    .setColor(sonuc ? RENK[sonuc] : '#FFFFFF')
    .setAuthor(yazar(client, tr('t_tkm')))
    .setDescription([baslik(tr('tkm_title'), 2), '', baslik(`• ${tr('tkm_you')}`, 3), senMetin, baslik(`• ${tr('tkm_bot')}`, 3), botMetin].join('\n'));
  if (durum) embed.setFooter({ text: durum });
  return embed;
}

module.exports.run = async (client, message, args, config) => {
  const tr = config.t;
  const msg = await message.reply({ embeds: [panel({ client, tr, sen: null, bot: null })], allowedMentions: { repliedUser: false } });
  const menuEmojileri = [...SECENEKLER, '❌'];

  let bitti = false;
  let kapatMenu = () => {};
  kapatMenu = menuKaydet(msg, {
    ownerId: message.author.id,
    sure: SURE_MS,
    emojiler: menuEmojileri,
    handler: async ({ emoji }) => {
      if (bitti) return;
      if (emoji === '❌') {
        bitti = true;
        kapatMenu();
        await msg.edit({ embeds: [panel({ client, tr, sen: null, bot: null, durum: 'Oyun iptal edildi.' })] });
        return;
      }
      const sen = SECENEKLER.indexOf(emoji);
      if (sen < 0) return;
      bitti = true;
      kapatMenu();
      const bot = M.rastgeleSayi(0, 3);
      const sonuc = M.tkmSonuc(sen, bot);
      await msg.edit({ embeds: [panel({ client, tr, sen, bot, sonuc, durum: 'Oyun tamamlandı.' })] });
    },
    bitince: async () => {
      if (!bitti) {
        bitti = true;
        await msg.edit({ embeds: [panel({ client, tr, sen: null, bot: null, durum: 'Süre doldu. Yeni oyun için komutu tekrar kullan.' })] }).catch(() => {});
      }
    },
  });
  await tepkileriEkle(msg, menuEmojileri);
};
