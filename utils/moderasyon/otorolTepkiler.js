const { PermissionsBitField, ChannelType } = require('discord.js');
const Sunucu = require('../../models/Sunucu');
const { otorolPanel } = require('./otorolPanel');
const { tepkileriEkle } = require('../tebhos/tepkiMenu');

const EMOJILER = new Set(['➕', '📝', '🗑️']);

async function mesajIste(channel, userId, prompt, time = 60000) {
  const sent = await channel.send(prompt);
  const collected = await channel.awaitMessages({
    filter: (m) => m.author.id === userId,
    max: 1,
    time,
  }).catch(() => null);
  if (!collected?.size) {
    await sent.edit('⌛ Süre doldu. İşlem iptal edildi.').catch(() => {});
    return null;
  }
  const answer = collected.first();
  await sent.delete().catch(() => {});
  await answer.delete().catch(() => {});
  return answer;
}

async function isle(client, reaction, user) {
  let panelTepkisi = false; // yalnızca gerçek otorol panelinde tepki silinir
  try {
    if (user?.partial) user = await user.fetch();
    if (!user || user.bot) return;
    if (reaction?.partial) reaction = await reaction.fetch();
    if (reaction?.message?.partial) await reaction.message.fetch();

    const message = reaction.message;
    const guildId = message.guildId;
    const emoji = reaction.emoji.name;
    if (!guildId || !EMOJILER.has(emoji)) return;

    const sunucu = await Sunucu.findOne({ guildId, otorolPanelMesajId: message.id });
    if (!sunucu) return;
    panelTepkisi = true;

    const guild = client.guilds.cache.get(guildId);
    if (!guild) return;
    const member = await guild.members.fetch(user.id).catch(() => null);
    if (!member?.permissions?.has(PermissionsBitField.Flags.Administrator)) {
      await reaction.users.remove(user.id).catch(() => {});
      return;
    }

    if (emoji === '➕') {
      const answer = await mesajIste(message.channel, user.id, '➕ Eklemek istediğin rolleri etiketle. Birden fazla rol için aralarına boşluk koy. İptal için `iptal` yaz.');
      if (!answer) return;
      if (answer.content.trim().toLowerCase() === 'iptal') return;
      const ids = [...answer.mentions.roles.keys()];
      if (!ids.length) {
        await message.channel.send('❌ En az bir rol etiketlemelisin.').catch(() => {});
        return;
      }
      const botSirasi = guild.members.me?.roles.highest.position || 0;
      const uygun = ids.filter((id) => {
        const role = guild.roles.cache.get(id);
        return role && !role.managed && role.id !== guild.id && role.position < botSirasi;
      });
      const yeni = [...new Set([...(sunucu.otoRoller || []), ...uygun])];
      sunucu.otoRoller = yeni;
      await sunucu.save();
      await message.channel.send(uygun.length ? `✅ ${uygun.length} otomatik rol eklendi.` : '❌ Etiketlenen rollerin hiçbiri bot tarafından verilebilir durumda değil.').catch(() => {});
    } else if (emoji === '📝') {
      const answer = await mesajIste(message.channel, user.id, '📝 Log kanalını etiketle. İptal için `iptal` yaz.');
      if (!answer) return;
      if (answer.content.trim().toLowerCase() === 'iptal') return;
      const channel = answer.mentions.channels.first();
      if (!channel || ![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type)) {
        await message.channel.send('❌ Geçerli bir metin kanalı etiketlemelisin.').catch(() => {});
        return;
      }
      sunucu.otoRolLogKanalId = channel.id;
      await sunucu.save();
      await message.channel.send(`✅ Otorol log kanalı ${channel} olarak ayarlandı.`).catch(() => {});
    } else if (emoji === '🗑️') {
      const answer = await mesajIste(message.channel, user.id, '🗑️ Tüm otomatik rolleri kaldırmak için `EVET` yaz. İptal için `iptal` yaz.');
      if (!answer || answer.content.trim().toLocaleUpperCase('tr-TR') !== 'EVET') return;
      sunucu.otoRoller = [];
      await sunucu.save();
      await message.channel.send('✅ Otomatik rol listesi temizlendi.').catch(() => {});
    }

    await message.edit(otorolPanel(sunucu));
    await tepkileriEkle(message, [...EMOJILER]);
  } catch (error) {
    console.error('[OTOROL TEPKİ]', error);
  } finally {
    if (panelTepkisi) await reaction.users.remove(user.id).catch(() => {});
  }
}

module.exports = { isle };
