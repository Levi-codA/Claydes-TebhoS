const { PermissionsBitField } = require('discord.js');
const Sunucu = require('../../models/Sunucu');
const { hataEmbed, uyariEmbed, basariEmbed } = require('../../utils/core/yardimci');

const TURLER = { kufur: 'Küfür', link: 'Link / davet', spam: 'Spam / flood', caps: 'Büyük harf / toplu etiket' };
const ESLE = { küfür: 'kufur', kufur: 'kufur', link: 'link', davet: 'link', spam: 'spam', flood: 'spam', caps: 'caps', büyükharf: 'caps', etiket: 'caps' };

// Kullanım: engel <küfür|link|spam|caps|hepsi> <aç|kapat>
module.exports.run = async (client, message, args, config) => {
  if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    return message.reply({ embeds: [hataEmbed(config.t('err_admin'))] });
  }
  const p = config.prefix;
  const tur = (args[0] || '').toLocaleLowerCase('tr-TR');
  const durum = (args[1] || '').toLocaleLowerCase('tr-TR');
  const secilen = ['hepsi', 'all'].includes(tur) ? Object.keys(TURLER) : ESLE[tur] ? [ESLE[tur]] : null;
  const ac = ['aç', 'ac', 'on'].includes(durum);
  const kapat = ['kapat', 'off'].includes(durum);

  if (secilen && (ac || kapat)) {
    const set = Object.fromEntries(secilen.map((k) => [`engel.${k}`, ac]));
    await Sunucu.findOneAndUpdate({ guildId: message.guild.id }, { $set: set }, { upsert: true });
    return message.reply({ embeds: [basariEmbed(`${secilen.map((k) => TURLER[k]).join(', ')} engeli **${ac ? 'açıldı' : 'kapatıldı'}**.`)] });
  }

  const s = await Sunucu.findOne({ guildId: message.guild.id }).lean();
  const liste = Object.entries(TURLER).map(([k, ad]) => `${s?.engel?.[k] ? '🟢' : '⚪'} ${ad}`).join('\n');
  return message.reply({ embeds: [uyariEmbed(`**Engeller**\n${liste}\n\nKullanım: \`${p}engel <küfür|link|spam|caps|hepsi> <aç|kapat>\``)] });
};
