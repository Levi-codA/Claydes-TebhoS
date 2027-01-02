const { PermissionsBitField } = require('discord.js');
const Sunucu = require('../../models/Sunucu');
const { hataEmbed, uyariEmbed, basariEmbed } = require('../../utils/core/yardimci');

// "sa" yazana otomatik cevap. Yazım farkları (nokta, boşluk, Türkçe harf) önemsizdir.
// Botun verdiği cevabı değiştirmek için aşağıdaki yazıyı değiştir:
const CEVAP = 'Aleyküm selam';

const KALIP = /^(s+a+|sea|slm|selam(lar)?|selam(in|un|u|n)?aleyk(u|i)m)$/;

function selamMi(metin) {
  const sade = String(metin || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ü/g, 'u')
    .replace(/â/g, 'a')
    .replace(/[^\p{L}\p{N}]/gu, '');
  return KALIP.test(sade);
}

// Kullanım: sa-as <aç|kapat>  (varsayılan: açık)
module.exports.run = async (client, message, args, config) => {
  if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    return message.reply({ embeds: [hataEmbed(config.t('err_admin'))] });
  }
  const durum = (args[0] || '').toLocaleLowerCase('tr-TR');
  const ac = ['aç', 'ac', 'on'].includes(durum);
  if (ac || ['kapat', 'off'].includes(durum)) {
    await Sunucu.findOneAndUpdate({ guildId: message.guild.id }, { $set: { saKapali: !ac } }, { upsert: true });
    return message.reply({ embeds: [basariEmbed(`Sa-as cevabı **${ac ? 'açıldı' : 'kapatıldı'}**.`)] });
  }
  const s = await Sunucu.findOne({ guildId: message.guild.id }).lean();
  return message.reply({ embeds: [uyariEmbed(`Sa-as şu an **${s?.saKapali ? 'kapalı' : 'açık'}**.\nKullanım: \`${config.prefix}sa-as <aç|kapat>\``)] });
};

module.exports.selamMi = selamMi;
module.exports.CEVAP = CEVAP;
