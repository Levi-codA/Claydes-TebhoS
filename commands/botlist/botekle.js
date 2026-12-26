const { EmbedBuilder } = require('discord.js');
const Sunucu = require('../../models/Sunucu');
const Basvuru = require('../../models/Basvuru');
const B = require('../../utils/botlist/botlistMesaj');
const { tepkileriEkle } = require('../../utils/tebhos/tepkiMenu');

module.exports.run = async (client, message, args, config) => {
  const tr = config.t;
  const sunucu = await Sunucu.findOne({ guildId: message.guild.id }).lean();
  if (!sunucu?.botlist?.basvuruKanalId || !sunucu?.botlist?.yetkiliKanalId) {
    return message.reply('❌ Botlist sistemi henüz kurulmamış.');
  }
  if (message.channel.id !== sunucu.botlist.basvuruKanalId) {
    return message.reply(`❌ Bu komutu yalnızca <#${sunucu.botlist.basvuruKanalId}> kanalında kullanabilirsin.`);
  }
  if (sunucu.botlist.aktifMi === false) return message.reply('🔒 Botlist başvuruları şu anda kapalı.');

  const [botId, prefix, ...turParcalari] = args;
  const tur = turParcalari.join(' ').trim() || tr('bl_type_default');
  if (!botId || !prefix || !/^\d{15,25}$/.test(botId) || prefix.length > 10 || tur.length > 30) {
    return message.reply([
      '❌ **Kullanım:**',
      `\`${config.prefix}botekle BOT_ID PREFIX BOT_TÜRÜ\``,
      '**Örnek:**',
      `\`${config.prefix}botekle 123456789012345678 ! Genel\``
    ].join('\n'));
  }

  const mevcut = await Basvuru.findOne({ botId, guildId: message.guild.id }).lean();
  if (mevcut?.durum === 'bekliyor') return message.reply('⏳ Bu bot için zaten bekleyen bir başvuru var.');
  if (mevcut?.durum === 'onaylandi') return message.reply('✅ Bu bot daha önce onaylanmış.');

  const yetkiliKanal = message.guild.channels.cache.get(sunucu.botlist.yetkiliKanalId)
    || await message.guild.channels.fetch(sunucu.botlist.yetkiliKanalId).catch(() => null);
  if (!yetkiliKanal || !yetkiliKanal.isTextBased?.()) return message.reply('❌ Yetkili kanalı bulunamadı. Yöneticiye haber ver.');

  const embed = B.basvuruEmbed({ guild: message.guild, botId, sahipId: message.author.id, prefix, tur, tr });
  let gonderilen;
  try {
    gonderilen = await yetkiliKanal.send({
      content: `<@${message.author.id}>${sunucu.botlist.gelistiriciRolId ? ` | <@&${sunucu.botlist.gelistiriciRolId}>` : ''}\n👍 Onayla • ❌ Reddet`,
      embeds: [embed],
      allowedMentions: { users: [message.author.id], roles: sunucu.botlist.gelistiriciRolId ? [sunucu.botlist.gelistiriciRolId] : [] }
    });
    await tepkileriEkle(gonderilen, ['👍', '❌']);
  } catch (err) {
    console.error('[BOTLİST] Başvuru yetkili kanalına gönderilemedi:', err);
    return message.reply('❌ Başvuru yetkili kanalına iletilemedi. Botun o kanalda mesaj gönderme ve tepki ekleme izinlerini kontrol edin.');
  }

  try {
    await Basvuru.findOneAndUpdate(
      { botId, guildId: message.guild.id },
      { sahipId: message.author.id, durum: 'bekliyor', mesajId: gonderilen.id, prefix, botTur: tur },
      { upsert: true, new: true }
    );
  } catch (err) {
    console.error('[BOTLİST] Başvuru veritabanına kaydedilemedi:', err);
    await gonderilen.delete().catch(() => {});
    return message.reply('❌ Başvuru kaydedilemedi. Biraz sonra tekrar dene.');
  }

  return message.reply('✅ Bot başvurun yetkili ekibine gönderildi. Sonucu bekleyebilirsin.');
};
