// Botun kendi günlük görevleri. Her gece 00.00'da (Türkiye saati) sıfırlanır, bitince ödül otomatik yatar.
const Kullanici = require('../../models/Kullanici');

const GOREVLER = {
  maden: { emoji: '⛏️', ad: ['5 kez maden kaz', 'Mine 5 times'], hedef: 5, odul: 500 },
  agac: { emoji: '🪓', ad: ['5 kez ağaç kes', 'Chop trees 5 times'], hedef: 5, odul: 500 },
  oyun: { emoji: '🃏', ad: ['3 kez bj / rulet oyna', 'Play bj / roulette 3 times'], hedef: 3, odul: 300 },
};
const HAFTALIK = { emoji: '🔥', ad: ['7 gün üst üste daily al', 'Claim daily 7 days in a row'], hedef: 7, odul: 1500 };

const bugun = (simdi = Date.now()) => new Date(simdi + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Bugünkü ilerleme (eski güne ait sayaçlar sıfır sayılır)
const durum = (hesap) => (hesap?.gorev?.gun === bugun() ? hesap.gorev : {});

// Sayacı artırır; görev tam bu adımda bittiyse ödülü verir ve kanala yazar
async function ilerle(userId, tur, channel) {
  try {
    const g = GOREVLER[tur];
    const gun = bugun();
    await Kullanici.updateOne({ userId, 'gorev.gun': { $ne: gun } }, { $set: { gorev: { gun } } });
    const k = await Kullanici.findOneAndUpdate({ userId, 'gorev.gun': gun }, { $inc: { [`gorev.${tur}`]: 1 } }, { returnDocument: 'after' });
    if (k?.gorev?.[tur] !== g.hedef) return;
    await Kullanici.updateOne({ userId }, { $inc: { coin: g.odul } });
    await channel?.send({ content: `✅ <@${userId}> görev tamamlandı: **${g.ad[0]}** (+${g.odul} 🪙)`, allowedMentions: { parse: [] } });
  } catch (err) {
    console.error('[GÖREV]', err.message);
  }
}

module.exports = { GOREVLER, HAFTALIK, durum, ilerle };
