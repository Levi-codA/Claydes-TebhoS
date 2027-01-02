// Bot yeni bir sunucuya eklenince: ekleyen kişiye ve sunucu sahibine DM
const { EmbedBuilder, AuditLogEvent } = require('discord.js');
const { createCanvas } = require('@napi-rs/canvas');
const { dosyaliMesajGonder } = require('../utils/tebhos/dosyaGonder');

const DESTEK = 'https://tebhos.com/invite/k83W336V';

function afis(botAdi, sunucuAdi) {
  const canvas = createCanvas(1100, 400);
  const ctx = canvas.getContext('2d');
  const zemin = ctx.createLinearGradient(0, 0, 1100, 400);
  zemin.addColorStop(0, '#1A1230'); zemin.addColorStop(1, '#3B2A1E');
  ctx.fillStyle = zemin; ctx.fillRect(0, 0, 1100, 400);
  ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 60px sans-serif';
  ctx.fillText(`${botAdi} sunucunda`, 60, 120, 980);
  ctx.fillStyle = '#C7CCDA'; ctx.font = '32px sans-serif';
  ctx.fillText(sunucuAdi, 60, 175, 980);
  [['1. adım', 'yardım yaz'], ['2. adım', 'hoşgeldin kur']].forEach(([ust, alt], i) => {
    const x = 60 + i * 370;
    ctx.beginPath(); ctx.roundRect(x, 240, 340, 105, 20); ctx.fillStyle = '#1D1B2E'; ctx.fill();
    ctx.strokeStyle = '#8B5CF6'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#A78BFA'; ctx.font = '22px sans-serif'; ctx.fillText(ust, x + 28, 280);
    ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 30px sans-serif'; ctx.fillText(alt, x + 28, 320);
  });
  return canvas.toBuffer('image/png');
}

// Botu ekleyeni denetim kaydından bulur (Tebhos desteklemiyorsa ya da izin yoksa null)
async function ekleyenBul(client, guild) {
  try {
    const kayit = await guild.fetchAuditLogs({ type: AuditLogEvent.BotAdd, limit: 5 });
    const satir = kayit.entries.find((e) => (e.targetId || e.target?.id) === client.user.id);
    return satir?.executorId ? await client.users.fetch(satir.executorId) : null;
  } catch (err) {
    console.log('[KARŞILAMA DM] Botu ekleyen bulunamadı:', err.message);
    return null;
  }
}

module.exports = {
  name: 'guildCreate',
  async execute(client, guild, config) {
    // Bot yeniden bağlanınca eski sunuculara tekrar mesaj gitmesin
    if (guild.joinedTimestamp && Date.now() - guild.joinedTimestamp > 10 * 60 * 1000) return;
    const p = config.prefix;
    const botAdi = client.user.username;
    const sahip = await guild.fetchOwner().then((m) => m.user).catch((err) => { console.log('[KARŞILAMA DM] Sahip bulunamadı:', err.message); return null; });
    const ekleyen = await ekleyenBul(client, guild);
    const kisiler = [...new Map([ekleyen, sahip].filter((u) => u && !u.bot).map((u) => [u.id, u])).values()];

    const embed = new EmbedBuilder()
      .setColor('#8B5CF6')
      .setTitle(`${botAdi}'i eklediğin için teşekkürler!`)
      .setDescription([
        `**${guild.name}** artık ${botAdi} ile ekonomi, oyun ve moderasyon kullanabilir.`,
        `**🧩 1. Komutlara bak**\nSunucunda \`${p}yardım\` yaz.`,
        `**🛡️ 2. Sunucunu ayarla**\n\`${p}hoşgeldin #kanal\` karşılama mesajı\n\`${p}engel hepsi aç\` küfür, link ve spam engeli\n\`${p}oyunlar\` oyun kanalları`,
        `**⭐ İşine yarayacaklar**\n> \`${p}günlük\` Günlük coin ve görevler\n> \`${p}otomesaj\` Otomatik cevap\n> \`${p}prefix-değiştir\` Prefix ayarı`,
        `Takıldığın yerde [destek sunucumuza](${DESTEK}) yaz.`,
      ].join('\n\n'))
      .setImage('attachment://karsilama.png');

    for (const kisi of kisiler) {
      try {
        const dm = await kisi.createDM();
        await dosyaliMesajGonder(dm, { embeds: [embed] }, [{ attachment: afis(botAdi, guild.name), name: 'karsilama.png', contentType: 'image/png' }]);
      } catch (err) {
        console.log(`[KARŞILAMA DM] ${kisi.id} kişisine gönderilemedi:`, err.message);
      }
    }
  },
};
