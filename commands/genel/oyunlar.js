const { EmbedBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');
const Oyun = require('../../models/Oyun');
const ekOyunlar = require('../../utils/oyun/ekOyunlar');
const { tepkileriEkle, menuKaydet } = require('../../utils/tebhos/tepkiMenu');

const GAMES = [
  { key: 'sayi', label: 'Sayı Saymaca', emoji: '🔢', description: 'Üyeler sırayla bir sonraki sayıyı yazar.' },
  { key: 'bom', label: 'Bom Oyunu', emoji: '💣', description: 'Beşin katlarında sayı yerine bom yazılır.' },
  { key: 'kelime', label: 'Kelime Türetme', emoji: '🔤', description: 'Her kelime öncekinin son harfiyle başlar.' },
  { key: 'tuttu', label: 'Tuttu / Tutmadı', emoji: '🎯', description: 'Üyeler sırayla tuttu veya tutmadı yazar.' },
  { key: 'sayiTahmini', label: 'Sayı Tahmini', emoji: '🎲', description: 'Botun tuttuğu sayıyı bulmaya çalış.' },
  { key: 'hizliYaz', label: 'Hızlı Yaz', emoji: '⚡', description: 'Kelimeyi en hızlı yazan kazanır.' },
  { key: 'adamAsmaca', label: 'Adam Asmaca', emoji: '🪢', description: 'Gizli kelimeyi harfleri tahmin ederek bul.' },
];
const GAME_BY_EMOJI = new Map(GAMES.map((g) => [g.emoji, g]));
const COLORS = { sayi: 0x3498db, kelime: 0xe67e22, bom: 0xed4245, tuttu: 0xeb459e, sayiTahmini: 0xf0b232, hizliYaz: 0x26d9ff, adamAsmaca: 0x9b7bff };
const channelOk = (c) => c && [ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(c.type);
const chLabel = (guild, id) => id ? (guild.channels.cache.has(id) ? `<#${id}>` : 'Kanal bulunamadı') : 'Ayarlanmadı';

async function panelEmbed(guild, notice = '', listMode = false) {
  const records = await Oyun.find({ guildId: guild.id }).lean();
  const byType = new Map(records.map((r) => [r.type, r]));
  const lines = GAMES.map((g) => {
    const r = byType.get(g.key);
    return `${r ? '🟢' : '⚪'} ${g.emoji} **${g.label}** — ${chLabel(guild, r?.channelId)}`;
  });
  const description = listMode
    ? `**Kurulu oyunlar (${records.length}/${GAMES.length})**\n${lines.join('\n')}`
    : `Bu panelde bir oyun emojisine tepki ver. Ardından kanalını etiketleyerek seçebilirsin.\n\n**Kurulu oyunlar (${records.length}/${GAMES.length})**\n${lines.join('\n')}`;
  const embed = new EmbedBuilder()
    .setColor(records.length ? 0x57f287 : 0x5865f2)
    .setTitle('🎮 Oyun Sistemleri')
    .setDescription(`${description}\n\n📋 Kurulu oyunları listele\n🗑️ Tüm oyun ayarlarını sıfırla${notice ? `\n\n${notice}` : ''}`)
    .setFooter({ text: 'Tepki menüsü • Yalnızca paneli açan yönetici işlem yapabilir.' });
  return embed;
}

async function kanalAta(guild, channel, type) {
  const game = GAMES.find((g) => g.key === type);
  if (!game || !channelOk(channel)) throw new Error('Geçerli bir metin kanalı etiketlemelisin.');
  const occupied = await Oyun.findOne({ guildId: guild.id, channelId: channel.id }).lean();
  if (occupied && occupied.type !== type) throw new Error('Bu kanal başka bir oyun için zaten kullanılıyor.');

  const data = { guildId: guild.id, type, channelId: channel.id, state: {} };
  if (type === 'sayi') data.sayi = { mevcutSayi: 1, sonKullaniciId: null };
  if (type === 'kelime') data.kelime = { sonKelime: 'elma', sonKullaniciId: null, kullanilanKelimeler: ['elma'], sayac: 0 };

  const saved = await Oyun.findOneAndUpdate(
    { guildId: guild.id, type },
    { $set: data },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  if (['bom', 'tuttu', 'sayiTahmini', 'hizliYaz', 'adamAsmaca'].includes(type)) {
    await ekOyunlar.kurulumBaslat(channel, saved, { dil: 'tr' });
  } else {
    const text = type === 'sayi'
      ? 'Oyun bu kanalda başlatıldı. İlk sayı: **1**'
      : 'Oyun bu kanalda başlatıldı. İlk kelime: **ELMA** — devam harfi: **A**';
    await channel.send({ embeds: [new EmbedBuilder().setColor(COLORS[type]).setTitle(`${game.emoji} ${game.label}`).setDescription(text)] });
  }
  return game;
}

module.exports.run = async (client, message) => {
  if (!message.member?.permissions?.has(PermissionFlagsBits.Administrator)) {
    return message.reply('❌ Bu komutu kullanmak için Yönetici yetkisi gerekiyor.');
  }

  const panel = await message.reply({ embeds: [await panelEmbed(message.guild)], allowedMentions: { parse: [] } });
  const emojis = [...GAME_BY_EMOJI.keys(), '📋', '🗑️'];
  let busy = false;
  menuKaydet(panel, {
    ownerId: message.author.id,
    sure: 15 * 60 * 1000,
    emojiler: emojis,
    handler: async ({ emoji }) => {
    if (busy) return;
    busy = true;
    try {
      if (GAME_BY_EMOJI.has(emoji)) {
        const game = GAME_BY_EMOJI.get(emoji);
        await panel.edit({ embeds: [await panelEmbed(message.guild, `${game.emoji} ${game.label} seçildi. Kanalı belirlemek için aşağıdaki mesajı yanıtla.`)] });
        const prompt = await message.channel.send(`${game.emoji} **${game.label}** için oyun kanalını etiketle.\nÖrnek: #oyun-sohbet\n60 saniyen var; iptal etmek için iptal yaz.`);
        const collected = await message.channel.awaitMessages({
          filter: (m) => m.author.id === message.author.id,
          max: 1,
          time: 60000,
          errors: ['time'],
        }).catch(() => null);
        const answer = collected?.first();
        const raw = answer?.content.trim() || '';
        const iptal = ['iptal', 'cancel'].includes(raw.toLocaleLowerCase('tr-TR'));
        const id = answer?.mentions.channels.first()?.id || (raw.match(/^\d{15,25}$/) || [])[0];
        let sonuc;
        try {
          if (!answer) sonuc = '⌛ Kanal seçimi zaman aşımına uğradı. Panelden yeniden deneyebilirsin.';
          else if (iptal) sonuc = 'İşlem iptal edildi.';
          else {
            const channel = id ? (message.guild.channels.cache.get(id) || await message.guild.channels.fetch(id).catch(() => null)) : null;
            const perms = channelOk(channel) ? channel.permissionsFor(message.guild.members.me) : null;
            if (!channelOk(channel)) sonuc = '❌ Geçerli bir metin kanalı etiketlenmedi. Panelden tekrar deneyebilirsin.';
            else if (!perms?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
              sonuc = '❌ Botun bu kanalda Görüntüle, Mesaj Gönder ve Bağlantı Yerleştir izinleri olmalı.';
            } else {
              await kanalAta(message.guild, channel, game.key);
              sonuc = `✅ ${game.label} oyunu ${channel} kanalına kuruldu.`;
            }
          }
        } finally {
          // Kurulum mesajları kanalda kalmasın (başkasının mesajını silmek "Mesajları Yönet" izni ister)
          await prompt.delete().catch(() => {});
          if (answer && (id || iptal)) {
            await answer.delete().catch((err) => console.warn('[OYUN PANELİ] Cevap mesajı silinemedi:', err.message));
          }
        }
        await panel.edit({ embeds: [await panelEmbed(message.guild, sonuc)] });
      } else if (emoji === '📋') {
        await panel.edit({ embeds: [await panelEmbed(message.guild, '', true)] });
      } else if (emoji === '🗑️') {
        const confirm = await message.channel.send('⚠️ Bu sunucudaki tüm oyun-kanal ayarları silinecek. Onaylamak için ✅, vazgeçmek için ❌ tepkisine bas.');
        await tepkileriEkle(confirm, ['✅', '❌']);
        const confirmation = await confirm.awaitReactions({
          filter: (r, u) => !u.bot && u.id === message.author.id && ['✅', '❌'].includes(r.emoji.name),
          max: 1,
          time: 30000,
        }).catch(() => null);
        const selected = confirmation?.first()?.emoji.name;
        let sonuc = 'İşlem iptal edildi veya zaman aşımına uğradı.';
        if (selected === '✅') {
          await Oyun.deleteMany({ guildId: message.guild.id });
          sonuc = '✅ Tüm oyun ayarları sıfırlandı.';
        }
        await confirm.delete().catch(() => {});
        await panel.edit({ embeds: [await panelEmbed(message.guild, sonuc)] });
      }
    } catch (err) {
      console.error('[OYUN PANELİ] Tepki işlemi başarısız:', err);
      await message.channel.send(`❌ İşlem tamamlanamadı: ${String(err.message || err).slice(0, 250)}`).catch(() => {});
    } finally {
      busy = false;
    }
    },
  });

  const eklenenler = await tepkileriEkle(panel, emojis);
  const basarisiz = eklenenler.filter((x) => !x.ok);
  if (basarisiz.length) {
    const detay = basarisiz.map((x) => `${x.emoji}: ${x.error?.message || 'bilinmeyen hata'}`).join('\n');
    await message.channel.send(`⚠️ Oyun panelinde eklenemeyen tepkiler:\n\`\`\`\n${detay.slice(0, 1200)}\n\`\`\``);
  }
};
