const { PermissionsBitField } = require('discord.js');
const Sunucu = require('../../models/Sunucu');
const { hataEmbed } = require('../../utils/core/yardimci');
const { otorolPanel } = require('../../utils/moderasyon/otorolPanel');
const { tepkileriEkle } = require('../../utils/tebhos/tepkiMenu');

module.exports.run = async (client, message, args, config) => {
  if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    return message.reply({ embeds: [hataEmbed(config.t('err_admin'))] });
  }

  const sunucu = (await Sunucu.findOne({ guildId: message.guild.id }).lean()) || { otoRoller: [], otoRolLogKanalId: null };
  const panel = await message.reply(otorolPanel(sunucu, config.t));
  await Sunucu.updateOne({ guildId: message.guild.id }, { $set: { otorolPanelMesajId: panel.id } }, { upsert: true });
  await tepkileriEkle(panel, ['➕', '📝', '🗑️']);
  return panel;
};
