// Hoşgeldin / baybay: yazı + avatarlı resim kartı
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { PermissionsBitField } = require('discord.js');
const Sunucu = require('../../models/Sunucu');
const { dosyaliMesajGonder } = require('../tebhos/dosyaGonder');
const { hataEmbed, uyariEmbed, basariEmbed } = require('../core/yardimci');

const TURLER = {
  hosgeldin: { alan: 'hosgeldinKanalId', ad: 'Hoşgeldin', baslik: 'HOŞ GELDİN', renk: '#3DDC97' },
  baybay: { alan: 'baybayKanalId', ad: 'Baybay', baslik: 'GÜLE GÜLE', renk: '#FF6B6B' },
};

async function kart(member, tur) {
  const t = TURLER[tur];
  const W = 1100, H = 500;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const zemin = ctx.createLinearGradient(0, 0, W, H);
  zemin.addColorStop(0, '#0B1020'); zemin.addColorStop(1, '#1F1B45');
  ctx.fillStyle = zemin; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.12; ctx.fillStyle = t.renk;
  for (const [x, y, r] of [[110, 90, 150], [990, 420, 190], [930, 60, 70], [190, 440, 60]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = t.renk; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(20, 20, W - 40, H - 40, 28); ctx.stroke();

  const ad = member.user.globalName || member.user.username || 'Üye';
  let avatar = null;
  try { avatar = await loadImage(member.user.displayAvatarURL({ extension: 'png', size: 256 })); } catch {}
  ctx.save();
  ctx.beginPath(); ctx.arc(W / 2, 160, 105, 0, Math.PI * 2); ctx.clip();
  if (avatar) ctx.drawImage(avatar, W / 2 - 105, 55, 210, 210);
  else {
    ctx.fillStyle = '#2B2F55'; ctx.fillRect(W / 2 - 105, 55, 210, 210);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 100px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText([...ad][0].toLocaleUpperCase('tr-TR'), W / 2, 195);
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(W / 2, 160, 108, 0, Math.PI * 2); ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = t.renk; ctx.font = 'bold 44px sans-serif'; ctx.fillText(t.baslik, W / 2, 335);
  let boyut = 58;
  do { ctx.font = `bold ${boyut}px sans-serif`; boyut -= 2; } while (ctx.measureText(ad).width > 950 && boyut > 24);
  ctx.fillStyle = '#fff'; ctx.fillText(ad, W / 2, 405);
  ctx.fillStyle = '#B9C0E0'; ctx.font = '28px sans-serif';
  const sayi = member.guild.memberCount;
  ctx.fillText(tur === 'hosgeldin' ? `${sayi}. üyemiz` : `${sayi} kişi kaldık`, W / 2, 450);
  return canvas.toBuffer('image/png');
}

async function gonder(channel, member, tur) {
  const ad = member.user.username;
  const sayi = member.guild.memberCount;
  const content = tur === 'hosgeldin'
    ? `<@${member.id}> **${member.guild.name}** sunucusuna hoş geldin! Seninle ${sayi} kişi olduk.`
    : `**${ad}** aramızdan ayrıldı, artık ${sayi} kişiyiz.`;
  const resim = await kart(member, tur);
  return dosyaliMesajGonder(channel, { content, allowedMentions: { parse: [], users: tur === 'hosgeldin' ? [member.id] : [] } }, [
    { attachment: resim, name: `${tur}.png`, contentType: 'image/png' },
  ]);
}

// Üye girdiğinde / çıktığında çağrılır
async function uyeOlayi(member, tur) {
  try {
    const s = await Sunucu.findOne({ guildId: member.guild.id }).lean();
    const kanalId = s?.[TURLER[tur].alan];
    const kanal = kanalId && member.guild.channels.cache.get(kanalId);
    if (kanal) await gonder(kanal, member, tur);
  } catch (err) {
    console.error(`[${tur.toUpperCase()}] Mesaj gönderilemedi:`, err.message);
  }
}

// Ayar komutu: <komut> #kanal | kapat | test
async function komut(tur, client, message, args, config) {
  if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    return message.reply({ embeds: [hataEmbed(config.t('err_admin'))] });
  }
  const t = TURLER[tur];
  const ilk = (args[0] || '').toLocaleLowerCase('tr-TR');

  if (['kapat', 'off'].includes(ilk)) {
    await Sunucu.findOneAndUpdate({ guildId: message.guild.id }, { $set: { [t.alan]: null } }, { upsert: true });
    return message.reply({ embeds: [basariEmbed(`${t.ad} mesajı kapatıldı.`)] });
  }
  if (ilk === 'test') {
    try { return await gonder(message.channel, message.member, tur); }
    catch (err) {
      console.error(`[${tur.toUpperCase()}] Test:`, err);
      return message.reply({ embeds: [hataEmbed(`Gönderilemedi: ${String(err.message).slice(0, 200)}`)] });
    }
  }
  const id = message.mentions.channels.first()?.id || (ilk.match(/^\d{15,25}$/) || [])[0];
  if (!id || !message.guild.channels.cache.has(id)) {
    return message.reply({ embeds: [uyariEmbed(`Kullanım: \`${config.prefix}${tur === 'hosgeldin' ? 'hoşgeldin' : 'baybay'} #kanal\` • \`kapat\` • \`test\``)] });
  }
  await Sunucu.findOneAndUpdate({ guildId: message.guild.id }, { $set: { [t.alan]: id } }, { upsert: true });
  return message.reply({ embeds: [basariEmbed(`${t.ad} mesajları artık <#${id}> kanalına gönderilecek.`)] });
}

module.exports = { uyeOlayi, komut, kart };
