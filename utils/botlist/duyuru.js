const Sunucu = require('../../models/Sunucu');

function duyuruMetni(prefix = 'C!') {
  return [
    '🤖 **BOT LİST BAŞVURULARI**',
    '',
    'Botunu listeye ekletmek için bu kanala aşağıdaki komutu yaz:',
    `\`${prefix}botekle BOT_ID PREFIX BOT_TÜRÜ\``,
    '',
    '**Örnek:**',
    `\`${prefix}botekle 123456789012345678 ! Genel\``,
    '',
    '• `BOT_ID`: Botunun sayısal kullanıcı kimliği',
    '• `PREFIX`: Botunun komut öneki',
    '• `BOT_TÜRÜ`: Botunun kategorisi (Genel, Moderasyon, Müzik vb.)',
    '',
    'Başvurun yetkili ekibine iletilir. Sonucu bekleyebilirsin.'
  ].join('\n');
}

async function basvuruMesajiGonder(guild, botlist, prefix = 'C!') {
  const kanalId = botlist?.basvuruKanalId;
  if (!kanalId) throw new Error('Başvuru kanalı ayarlanmamış.');
  const kanal = guild.channels.cache.get(kanalId) || await guild.channels.fetch(kanalId).catch(() => null);
  if (!kanal || !kanal.isTextBased?.()) throw new Error(`Başvuru kanalı bulunamadı: ${kanalId}`);
  const mesaj = await kanal.send({ content: duyuruMetni(prefix), allowedMentions: { parse: [] } });
  return { kanal, mesaj };
}

async function panelMesajiniKaydet(guildId, messageId) {
  await Sunucu.updateOne({ guildId }, { $set: { 'botlist.panelMesajId': messageId } });
}

module.exports = { duyuruMetni, basvuruMesajiGonder, panelMesajiniKaydet };
