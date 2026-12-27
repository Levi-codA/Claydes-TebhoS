// GEÇİCİ KOMUT: işin bitince "commands/gecici" klasörünü silmen yeterli.
const mongoose = require('mongoose');
const { sahipMi, hataEmbed, basariEmbed, uyariEmbed } = require('../../utils/core/yardimci');

const Kopya = mongoose.model('GeciciSunucuKopya', new mongoose.Schema({
  sahipId: String, tur: String, veri: mongoose.Schema.Types.Mixed,
}, { minimize: false }));

const indir = async (url) => {
  const cevap = await fetch(url);
  if (!cevap.ok) throw new Error(`resim indirilemedi (${cevap.status})`);
  return Buffer.from(await cevap.arrayBuffer()).toString('base64');
};

module.exports.run = async (client, message, args, config) => {
  const sahipId = message.author.id;
  if (!sahipMi(config, sahipId)) return message.reply({ embeds: [hataEmbed('Bu komutu sadece bot sahibi kullanabilir.')] });
  const guild = message.guild;
  await message.reply({ embeds: [uyariEmbed('⏳ Sunucu kopyalanıyor...')] });

  const roller = [...(await guild.roles.fetch()).values()]
    .filter((r) => r.id !== guild.id && !r.managed)
    .sort((a, b) => b.position - a.position) // yukarıdan aşağıya
    .map((r) => ({ id: r.id, name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable, permissions: r.permissions.bitfield.toString() }));
  const herkes = guild.roles.everyone.permissions.bitfield.toString();

  const kanallar = [...(await guild.channels.fetch()).values()].filter(Boolean)
    .sort((a, b) => a.rawPosition - b.rawPosition)
    .map((k) => ({
      id: k.id, name: k.name, type: k.type, parentId: k.parentId, position: k.rawPosition,
      topic: k.topic || undefined, nsfw: !!k.nsfw, rateLimitPerUser: k.rateLimitPerUser || undefined,
      bitrate: k.bitrate || undefined, userLimit: k.userLimit || undefined,
      // yalnızca rol izinleri (kişiye özel izinler taşınmaz)
      izinler: [...k.permissionOverwrites.cache.values()].filter((o) => o.type === 0)
        .map((o) => ({ id: o.id, allow: o.allow.bitfield.toString(), deny: o.deny.bitfield.toString() })),
    }));

  const dosyalar = [];
  const hatalar = [];
  const emojiler = await guild.emojis.fetch().catch((e) => { hatalar.push(`emojiler: ${e.message}`); return new Map(); });
  for (const e of emojiler.values()) {
    try { dosyalar.push({ sahipId, tur: 'emoji', veri: { name: e.name, resim: await indir(e.imageURL()), hareketli: e.animated } }); }
    catch (err) { hatalar.push(`emoji ${e.name}: ${err.message}`); }
  }
  const cikartmalar = await guild.stickers.fetch().catch((e) => { hatalar.push(`çıkartmalar: ${e.message}`); return new Map(); });
  for (const s of cikartmalar.values()) {
    try { dosyalar.push({ sahipId, tur: 'cikartma', veri: { name: s.name, tags: s.tags, description: s.description, resim: await indir(s.url) } }); }
    catch (err) { hatalar.push(`çıkartma ${s.name}: ${err.message}`); }
  }

  await Kopya.deleteMany({ sahipId });
  await Kopya.insertMany([...dosyalar, { sahipId, tur: 'yapi', veri: { guildId: guild.id, ad: guild.name, herkes, roller, kanallar } }]);

  const ozet = `✅ **${guild.name}** kopyalandı: ${roller.length} rol, ${kanallar.length} kanal, ${dosyalar.length} emoji/çıkartma.\nHedef sunucuda \`${config.prefix}sunucu-aktar\` yaz.`;
  const sorun = hatalar.length ? `\n\n⚠️ Alınamayanlar:\n${hatalar.slice(0, 10).join('\n')}` : '';
  return message.channel.send({ embeds: [basariEmbed(ozet + sorun)] });
};

module.exports.Kopya = Kopya;
