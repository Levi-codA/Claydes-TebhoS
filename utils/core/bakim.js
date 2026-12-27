const Bakim = require('../../models/Bakim');

const oku = async () => (await Bakim.findById('bakim').lean()) || { genel: false, komutlar: [], kanalId: null };
const yaz = (degisiklik) => Bakim.updateOne({ _id: 'bakim' }, { $set: degisiklik }, { upsert: true });

// Bakım yüzünden engellenecekse gösterilecek yazıyı, yoksa null döndürür
async function engel(komutAdi, kanalId) {
  if (komutAdi === 'bakım') return null; // bakımı kapatabilmek için
  const d = await oku();
  if (d.kanalId === kanalId) return null;
  if (d.genel) return '🛠️ Bot şu anda bakımda.';
  if (d.komutlar.includes(komutAdi)) return '🛠️ Bu komut bakımda.';
  return null;
}

module.exports = { oku, yaz, engel };
