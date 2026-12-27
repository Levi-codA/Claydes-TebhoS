const { EmbedBuilder } = require('discord.js');

// Bu sunucunun kurucusunu gösterir
module.exports.run = async (client, message) => {
  const id = message.guild.ownerId;
  const kurucu = id ? await client.users.fetch(id).catch(() => null) : null;
  const metin = id ? `👑 **${message.guild.name}** sunucusunun kurucusu: <@${id}>${kurucu ? ` (${kurucu.username})` : ''}` : 'Kurucu bilgisi alınamadı.';
  return message.reply({ embeds: [new EmbedBuilder().setColor('#F1C40F').setDescription(metin)], allowedMentions: { parse: [] } });
};
