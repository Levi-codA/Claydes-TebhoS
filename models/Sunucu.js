const mongoose = require('mongoose');

// Yer kazanmak için boş/null alanlar kaydedilmez, tarih damgası ve __v yoktur.
const sunucuSchema = new mongoose.Schema({
    guildId: { type: String, required: true, unique: true },

    // Yoksa config.json'daki prefix kullanılır
    prefix: String,

    // Sunucu dili: 'tr' veya 'en' (yoksa Türkçe)
    dil: String,

    otoRoller: [String],
    otoRolLogKanalId: String,
    otorolPanelMesajId: String,

    logKanalId: String,
    hayaletPingKanalId: String,

    hosgeldinKanalId: String,
    baybayKanalId: String,
    engel: {
        kufur: Boolean,
        link: Boolean,
        spam: Boolean,
        caps: Boolean
    },

    saKapali: Boolean,            // yoksa sa-as cevabı açık

    autoResponses: [
        {
            trigger: { type: String, required: true },
            response: { type: String, required: true },
            _id: false
        }
    ],

    botlist: {
        basvuruKanalId: String,
        yetkiliKanalId: String,
        gelistiriciRolId: String,
        botlarRolId: String,
        panelMesajId: String,
        prefix: String,
        aktifMi: Boolean            // yoksa açık sayılır
    },

}, { versionKey: false, minimize: true });

module.exports = mongoose.model('Sunucu', sunucuSchema);
