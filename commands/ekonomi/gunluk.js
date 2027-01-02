const { EmbedBuilder } = require('discord.js');
const Kullanici = require('../../models/Kullanici');
const eko = require('../../utils/ekonomi/ekonomi');
const gorev = require('../../utils/ekonomi/gorev');
const { ciz, BASAMAKLAR } = require('../../utils/ekonomi/gunlukKart');
const { dosyaliMesajGonder } = require('../../utils/tebhos/dosyaGonder');

const BEKLEME = 24 * 60 * 60 * 1000;

module.exports.run = async (client, message, args, config) => {
  const en = config.dil === 'en';
  const id = message.author.id;
  let hesap = await eko.hesapGetir(id);
  const simdi = Date.now();
  let miktar = 0;
  let haftalik = 0;

  if (!hesap.sonGunluk || simdi - new Date(hesap.sonGunluk).getTime() >= BEKLEME) {
    // Seri: önceki ödül 48 saat içindeyse devam eder, yoksa 1'den başlar
    const seri = eko.seriGetir(hesap, simdi) + 1;
    const basamak = BASAMAKLAR[(seri - 1) % 7] * (eko.premiumMu(hesap) ? 2 : 1);
    const bonus = seri % 7 === 0 ? gorev.HAFTALIK.odul : 0;
    // Aynı anda iki kez almayı engellemek için koşullu ve atomik güncelleme
    const yeni = await Kullanici.findOneAndUpdate(
      { userId: id, $or: [{ sonGunluk: null }, { sonGunluk: { $lt: new Date(simdi - BEKLEME) } }] },
      { $inc: { coin: basamak + bonus }, $set: { sonGunluk: new Date(simdi), seri } },
      { returnDocument: 'after' }
    );
    if (yeni) { hesap = yeni; miktar = basamak; haftalik = bonus; }
    else hesap = await eko.hesapGetir(id);
  }

  const seri = eko.seriGetir(hesap, simdi);
  const sonraki = Math.floor((new Date(hesap.sonGunluk).getTime() + BEKLEME) / 1000);
  const ilk = miktar
    ? `🪙 **+${eko.sayi(miktar)} coin** ${en ? 'added. Come back tomorrow!' : 'hesabında. Yarın da gel, serin büyüsün.'}${haftalik ? `\n🎉 ${en ? 'Weekly bonus' : 'Haftalık seri bonusu'}: **+${eko.sayi(haftalik)}**` : ''}`
    : `⏳ ${en ? "You already claimed today's reward." : 'Bugünkü ödülünü zaten aldın.'}`;
  const embed = new EmbedBuilder()
    .setColor(miktar ? '#2ECC71' : '#F1C40F')
    .setTitle(message.author.username)
    .setDescription(`${ilk}\n\n> 🔥 ${en ? 'Streak' : 'Seri'}: **${seri}** ${en ? 'days' : 'gün'} | 🪙 ${en ? 'Balance' : 'Bakiye'}: **${eko.sayi(hesap.coin)}**\n> 📅 ${en ? 'Next reward' : 'Günlük coin'}: <t:${sonraki}:R>`)
    .setImage('attachment://gunluk.png');

  const resim = await ciz({
    ad: message.author.username,
    avatarUrl: message.author.displayAvatarURL({ extension: 'png', size: 128 }),
    bakiye: hesap.coin, seri, gorevler: gorev.durum(hesap), dil: config.dil,
  });
  await dosyaliMesajGonder(message.channel, { embeds: [embed], allowedMentions: { parse: [] } }, [
    { attachment: resim, name: 'gunluk.png', contentType: 'image/png' },
  ]);
};
