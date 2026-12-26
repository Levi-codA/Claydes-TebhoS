const { davetLinki } = require('../../utils/tebhos/uyum');
const { EmbedBuilder } = require('discord.js');

module.exports.run = async (client, message, args, config) => {
  const tr = config.t;
  const link = (perm) => davetLinki(client.user.id, perm);
  const embed = new EmbedBuilder()
    .setColor('#3498DB')
    .setAuthor({ name: `${client.user.username} | ${tr('inv_title')}`, iconURL: client.user.displayAvatarURL() })
    .setThumbnail(client.user.displayAvatarURL({ size: 256 }))
    .setDescription(`${tr('inv_desc')}

🔗 **8 Perm:** ${link(8)}

🔗 **0 Perm:** ${link(0)}`)
    .setFooter({ text: tr('used_footer', { tag: message.author.tag }) });
  return message.reply({ embeds: [embed], allowedMentions: { repliedUser: false } });
};
