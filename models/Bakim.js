const mongoose = require('mongoose');

// Bot genelinde tek kayıt: bakım ayarları
module.exports = mongoose.model('Bakim', new mongoose.Schema({
  _id: { type: String, default: 'bakim' },
  genel: { type: Boolean, default: false },
  komutlar: { type: [String], default: [] },
  kanalId: String, // bakımdayken komutların çalıştığı test kanalı
}));
