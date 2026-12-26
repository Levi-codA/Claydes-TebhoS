const { t } = require('../dil');
const { EmbedBuilder } = require('discord.js');

function otorolPanel(sunucu, tr = (k, v) => t('tr', k, v)) {
  const otoRoller = (sunucu && sunucu.otoRoller) || [];
  const logKanal = sunucu && sunucu.otoRolLogKanalId ? `<#${sunucu.otoRolLogKanalId}>` : tr('mod_not_set');

  const embed = new EmbedBuilder()
    .setColor('#2b2d31')
    .setTitle(tr('mod_or_title', { n: otoRoller.length }))
    .setDescription(otoRoller.length > 0
      ? otoRoller.map((id) => `• <@&${id}>`).join('\n')
      : tr('mod_or_empty'))
    .addFields(
      { name: tr('mod_or_f_log'), value: logKanal, inline: false },
      { name: 'Tepki menüsü', value: '➕ Otomatik rol ekle\n📝 Log kanalını ayarla\n🗑️ Otomatik rolleri temizle', inline: false }
    )
    .setFooter({ text: 'Yalnızca sunucu yöneticileri kullanabilir.' });

  return { embeds: [embed], allowedMentions: { parse: [] } };
}

module.exports = { otorolPanel };
