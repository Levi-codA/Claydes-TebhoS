const mongoose = require('mongoose');

// Butonlu mesajların kaydı: bot yeniden başlasa da tepkiler çalışmaya devam eder
module.exports = mongoose.model('TebhosButon', new mongoose.Schema({
  messageId: { type: String, required: true, unique: true },
  channelId: String,
  content: String,
  embeds: mongoose.Schema.Types.Mixed,
  rows: mongoose.Schema.Types.Mixed,
}, { minimize: false }));
