// GEÇİCİ KOMUT: işin bitince "commands/gecici" klasörünü silmen yeterli.
const { Kopya } = require('./sunucu-kopyala');
const { sahipMi, hataEmbed, uyariEmbed } = require('../../utils/core/yardimci');

let calisiyor = false;

module.exports.run = async (client, message, args, config) => {
  const sahipId = message.author.id;
  const hata = (m) => message.reply({ embeds: [hataEmbed(m)] });
  if (!sahipMi(config, sahipId)) return hata('Bu komutu sadece bot sahibi kullanabilir.');
  const guild = message.guild;
  if (guild.ownerId !== sahipId) return hata('Güvenlik için hedef sunucunun kurucusu sen olmalısın.');

  const yapi = (await Kopya.findOne({ sahipId, tur: 'yapi' }).lean())?.veri;
  if (!yapi) return hata(`Kayıtlı kopya yok. Önce kaynak sunucuda \`${config.prefix}sunucu-kopyala\` yaz.`);
  if (yapi.guildId === guild.id) return hata('Kopyayı aldığın sunucuya aktaramazsın.');
  if (calisiyor) return hata('Şu an zaten bir aktarma sürüyor.');
  calisiyor = true;

  try {
    await message.reply({ embeds: [uyariEmbed(`⚠️ **${guild.name}** sunucusundaki kanallar, roller, emojiler ve çıkartmalar **kalıcı olarak silinecek** ve yerine **${yapi.ad}** kopyası gelecek.\n\nOnaylıyorsan 60 saniye içinde sunucunun adını aynen yaz:\n\`${guild.name}\``)] });
    const cevap = await message.channel.awaitMessages({ filter: (m) => m.author.id === sahipId, max: 1, time: 60000 });
    if (cevap.first()?.content.trim() !== guild.name) return await hata('Onay alınamadı, hiçbir şey değiştirilmedi.');
    await message.channel.send('⏳ Aktarılıyor... Sonuç sana DM olarak gelecek.');
    await aktar(guild, yapi, sahipId, message.author);
  } finally {
    calisiyor = false;
  }
};

async function aktar(guild, yapi, sahipId, sahip) {
  const hatalar = [];
  const dene = async (ne, is) => { try { return await is(); } catch (e) { hatalar.push(`${ne}: ${e.message}`); return null; } };

  // Eskilerin listesi yeni bir şey oluşturmadan ÖNCE alınır
  const eskiKanallar = [...(await guild.channels.fetch()).values()].filter(Boolean);
  const eskiRoller = [...(await guild.roles.fetch()).values()].filter((r) => r.id !== guild.id && !r.managed);
  const eskiEmojiler = [...((await dene('emoji listesi', () => guild.emojis.fetch()))?.values() || [])];
  const eskiCikartmalar = [...((await dene('çıkartma listesi', () => guild.stickers.fetch()))?.values() || [])];

  // 1) Yeni roller ve kanallar
  const rolMap = new Map([[yapi.guildId, guild.id]]);
  const yeniler = [];
  let eksik = 0;
  for (const r of yapi.roller) {
    const yeni = await dene(`rol ${r.name}`, () => guild.roles.create({ name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable, permissions: BigInt(r.permissions) }));
    if (yeni) { rolMap.set(r.id, yeni.id); yeniler.push(yeni); } else eksik++;
  }

  const kanalMap = new Map();
  const sirali = [...yapi.kanallar].sort((a, b) => (b.type === 4) - (a.type === 4) || a.position - b.position); // önce kategoriler
  for (const k of sirali) {
    const yeni = await dene(`kanal ${k.name}`, () => guild.channels.create({
      name: k.name, type: k.type, parent: kanalMap.get(k.parentId), topic: k.topic, nsfw: k.nsfw,
      rateLimitPerUser: k.rateLimitPerUser, bitrate: k.bitrate, userLimit: k.userLimit,
      permissionOverwrites: k.izinler.filter((o) => rolMap.has(o.id)).map((o) => ({ id: rolMap.get(o.id), type: 0, allow: BigInt(o.allow), deny: BigInt(o.deny) })),
    }));
    if (yeni) { kanalMap.set(k.id, yeni.id); yeniler.push(yeni); } else eksik++;
  }

  // Eksik kaldıysa eskileri SİLME: yeni açılanları geri al
  if (eksik) {
    for (const y of yeniler) await dene(`geri alma ${y.name}`, () => y.delete());
    return rapor(sahip, `❌ ${eksik} rol/kanal oluşturulamadı. **Eski sunucun silinmedi.**`, hatalar);
  }

  // 2) Eskileri sil
  for (const k of eskiKanallar) await dene(`silme #${k.name}`, () => k.delete());
  for (const r of eskiRoller) await dene(`silme @${r.name}`, () => r.delete());
  for (const e of eskiEmojiler) await dene(`silme emoji ${e.name}`, () => e.delete());
  for (const s of eskiCikartmalar) await dene(`silme çıkartma ${s.name}`, () => s.delete());
  await dene('@everyone izinleri', () => guild.roles.everyone.setPermissions(BigInt(yapi.herkes)));

  // 3) Emoji ve çıkartmalar
  for await (const d of Kopya.find({ sahipId, tur: { $in: ['emoji', 'cikartma'] } }).lean().cursor()) {
    const v = d.veri;
    const dosya = Buffer.from(v.resim, 'base64');
    if (d.tur === 'emoji') await dene(`emoji ${v.name}`, () => guild.emojis.create({ attachment: dosya, name: v.name }));
    else await dene(`çıkartma ${v.name}`, () => guild.stickers.create({ file: dosya, name: v.name, tags: v.tags || v.name, description: v.description }));
  }

  return rapor(sahip, `✅ **${yapi.ad}** kopyası **${guild.name}** sunucusuna aktarıldı.`, hatalar);
}

function rapor(sahip, baslik, hatalar) {
  const liste = hatalar.length ? `\n\n⚠️ ${hatalar.length} sorun:\n${hatalar.slice(0, 15).join('\n')}` : '';
  console.log(`[AKTARMA] ${baslik}`, hatalar);
  return sahip.send(`${baslik}${liste}`.slice(0, 1900)).catch(() => {});
}
