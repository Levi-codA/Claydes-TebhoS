const { EmbedBuilder } = require('discord.js');
const { baslik } = require('../../utils/core/stil');


// Gerçek oy doğrulaması sağlayan bir servis/webhook bağlı olmadığı için ödül butonu kapalıdır.
// Kullanıcı sadece config.json içindeki oy.link adresine yönlendirilir; doğrudan coin verilmez.
module.exports.run = async (client, message, args, config) => {
  const tr = config.t;
  const link = config.oy?.link;
  const embed = new EmbedBuilder()
    .setColor('#5865F2')
    .setTitle(`${client.user.username} | ${tr('vote_title')}`)
    .setThumbnail(client.user.displayAvatarURL({ size: 256 }))
    .setDescription(`${tr('vote_desc')}\n\n${tr(link ? 'vote_link_ready' : 'vote_link_missing')}`)
    .addFields({
      name: baslik(tr('vote_status'), 3),
      value: tr('vote_verification_disabled'),
      inline: false,
    });

  if (typeof link === 'string' && /^https?:\/\/\S+$/i.test(link)) embed.addFields({ name: '🔗 ' + tr('vote_open'), value: link, inline: false });

  return message.reply({ embeds: [embed], allowedMentions: { repliedUser: false } });
};
