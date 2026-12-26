const { EmbedBuilder, PermissionsBitField } = require('discord.js');
const Sunucu = require('../../models/Sunucu');
const Basvuru = require('../../models/Basvuru');
const B = require('./botlistMesaj');
const { basvuruMesajiGonder } = require('./duyuru');
const { dilAl } = require('../dil');

const EMOJILER = new Set(['📩', '🔴', '🟢', '👍', '❌']);

function yoneticiVeyaYetkili(member, botlist) {
  if (member?.permissions?.has(PermissionsBitField.Flags.Administrator)) return true;
  const rolId = botlist?.gelistiriciRolId;
  return Boolean(rolId && member?.roles?.cache?.has(rolId));
}

async function partialTamamla(reaction, user) {
  if (user?.partial) user = await user.fetch();
  if (reaction?.partial) reaction = await reaction.fetch();
  if (reaction?.message?.partial) await reaction.message.fetch();
  return { reaction, user };
}

async function panelTepkisi(client, reaction, user, sunucu) {
  const emoji = reaction.emoji.name;
  const guild = client.guilds.cache.get(reaction.message.guildId);
  if (!guild) return true;
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!yoneticiVeyaYetkili(member, sunucu.botlist)) return true;

  const tr = await dilAl(guild.id);
  try {
    if (emoji === '📩') {
      const prefix = sunucu.prefix || sunucu.botlist.prefix || 'C!';
      const { kanal } = await basvuruMesajiGonder(guild, sunucu.botlist, prefix);
      await reaction.message.channel.send(`📩 Başvuru yönergesi ${kanal} kanalına yeniden gönderildi.`);
    } else if (emoji === '🔴') {
      await Sunucu.updateOne({ guildId: guild.id }, { $set: { 'botlist.aktifMi': false } });
      await reaction.message.channel.send('🔴 Botlist başvuruları kapatıldı.');
    } else if (emoji === '🟢') {
      await Sunucu.updateOne({ guildId: guild.id }, { $set: { 'botlist.aktifMi': true } });
      await reaction.message.channel.send('🟢 Botlist başvuruları yeniden açıldı.');
    }
  } catch (err) {
    console.error('[BOTLİST-PANEL] Tepki işlemi başarısız:', err);
    await reaction.message.channel.send('❌ İşlem yapılamadı. Kanal izinlerini ve botlist ayarlarını kontrol edin.').catch(() => {});
  }
  // Aynı yönetici aynı işlemi tekrar yapabilsin; yetki yoksa da tepkisini temizlemeyi dene.
  await reaction.users.remove(user.id).catch(() => {});
  return true;
}

async function basvuruTepkisi(client, reaction, user, basvuru) {
  const emoji = reaction.emoji.name;
  if (!['👍', '❌'].includes(emoji) || basvuru.durum !== 'bekliyor') return true;

  const guild = client.guilds.cache.get(reaction.message.guildId);
  if (!guild) return true;
  const sunucu = await Sunucu.findOne({ guildId: guild.id }).lean();
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!yoneticiVeyaYetkili(member, sunucu?.botlist)) {
    await reaction.users.remove(user.id).catch(() => {});
    return true;
  }

  const tr = await dilAl(guild.id);
  if (emoji === '👍') {
    basvuru.durum = 'onaylandi';
    await basvuru.save();
    const embed = B.onayEmbed({
      guild,
      botId: basvuru.botId,
      sahipId: basvuru.sahipId,
      tur: basvuru.botTur,
      yetkili: `${user}`,
      tr,
    });
    await reaction.message.edit({ content: `✅ Başvuru onaylandı • Yetkili: ${user}`, embeds: [embed] });

    if (sunucu?.botlist?.botlarRolId) {
      const botMember = await guild.members.fetch(basvuru.botId).catch(() => null);
      if (botMember) await botMember.roles.add(sunucu.botlist.botlarRolId).catch((err) => console.error('[BOTLİST] Bot rolü verilemedi:', err.message));
    }
    const owner = await client.users.fetch(basvuru.sahipId).catch(() => null);
    if (owner) await owner.send(`✅ ${guild.name} sunucusundaki botlist başvurun onaylandı.`).catch(() => {});
  } else {
    basvuru.durum = 'reddedildi';
    await basvuru.save();
    const embed = new EmbedBuilder()
      .setColor('Red')
      .setTitle('Botlist başvurusu reddedildi')
      .setDescription(`**Bot ID:** \`${basvuru.botId}\`\n**Geliştirici:** <@${basvuru.sahipId}>\n**Reddeden yetkili:** ${user}\n\nBaşvurun yetkili ekip tarafından reddedildi.`)
      .setTimestamp();
    await reaction.message.edit({ content: `❌ Başvuru reddedildi • Yetkili: ${user}`, embeds: [embed] });
    const owner = await client.users.fetch(basvuru.sahipId).catch(() => null);
    if (owner) await owner.send(`❌ ${guild.name} sunucusundaki botlist başvurun reddedildi.`).catch(() => {});
  }

  await reaction.users.remove(user.id).catch(() => {});
  return true;
}

async function isle(client, reaction, user) {
  try {
    ({ reaction, user } = await partialTamamla(reaction, user));
    if (!user || user.bot) return;
    const message = reaction.message;
    const guildId = message.guildId;
    if (!guildId) return;
    const emoji = reaction.emoji.name;
    if (!EMOJILER.has(emoji)) return;

    const panel = await Sunucu.findOne({ guildId, 'botlist.panelMesajId': message.id }).lean();
    if (panel) return await panelTepkisi(client, reaction, user, panel);

    if (emoji === '👍' || emoji === '❌') {
      const basvuru = await Basvuru.findOne({ guildId, mesajId: message.id });
      if (basvuru) return await basvuruTepkisi(client, reaction, user, basvuru);
    }
  } catch (err) {
    console.error('[BOTLİST-TEPKİ] İşlem hatası:', err);
  }
}

module.exports = { isle };
