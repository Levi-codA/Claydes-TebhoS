const { EmbedBuilder, PermissionsBitField } = require('discord.js');
const Sunucu = require('../../models/Sunucu');
const { DILLER, t } = require('../../utils/dil');
const { hataEmbed } = require('../../utils/core/yardimci');
const { tepkileriEkle, menuKaydet } = require('../../utils/tebhos/tepkiMenu');

const DIL_EMOJILERI = { tr: '🇹🇷', en: '🇬🇧' };

function panel(client, user, dil) {
  const tr = (k, v) => t(dil, k, v);
  const embed = new EmbedBuilder()
    .setColor('#5865F2')
    .setTitle(`🌐 ${tr('lang_title', { bot: client.user.username })}`)
    .setDescription(`${tr('lang_desc', { user: user.username, bot: client.user.username })}

${tr('lang_current', { dil: `${DILLER[dil].emoji} ${DILLER[dil].ad}` })}

🇹🇷 Türkçe seç
🇬🇧 English seç`)
    .setFooter({ text: tr('lang_note') });
  return { embeds: [embed] };
}

module.exports.run = async (client, message, args, config) => {
  if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    return message.reply({ embeds: [hataEmbed(config.t('err_admin'))] });
  }

  const mevcut = (await Sunucu.findOne({ guildId: message.guild.id }).lean())?.dil || 'tr';
  const aktifDil = DILLER[mevcut] ? mevcut : 'tr';
  const msg = await message.reply(panel(client, message.author, aktifDil));
  const menuEmojileri = Object.values(DIL_EMOJILERI);
  menuKaydet(msg, {
    ownerId: message.author.id,
    sure: 15 * 60 * 1000,
    emojiler: menuEmojileri,
    handler: async ({ emoji }) => {
      const secilen = Object.keys(DIL_EMOJILERI).find((kod) => DIL_EMOJILERI[kod] === emoji);
      if (!secilen || !DILLER[secilen]) return;
      await Sunucu.findOneAndUpdate({ guildId: message.guild.id }, { $set: { dil: secilen } }, { upsert: true, setDefaultsOnInsert: true });
      await msg.edit(panel(client, message.author, secilen));
      await message.channel.send(t(secilen, 'lang_set', { dil: `${DILLER[secilen].emoji} ${DILLER[secilen].ad}` }));
    },
  });
  const eklenen = await tepkileriEkle(msg, menuEmojileri);
  if (eklenen.some((x) => !x.ok)) {
    await message.channel.send('⚠️ Dil seçim tepkileri eklenemedi. Botun Tepki Ekle iznini kontrol edin.');
  }
};
