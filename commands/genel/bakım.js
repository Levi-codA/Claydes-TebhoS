const bakim = require('../../utils/core/bakim');
const { sahipMi, normalize, hataEmbed, basariEmbed, uyariEmbed } = require('../../utils/core/yardimci');
const { ALIAS } = require('../../utils/core/alias');

// Sadece bot sahibi. Yardım panelinde bilerek yoktur.
module.exports.run = async (client, message, args, config) => {
  if (!sahipMi(config, message.author.id)) return message.reply({ embeds: [hataEmbed('Bu komutu sadece bot sahibi kullanabilir.')] });

  const p = config.prefix;
  const islem = normalize(args[0] || '');
  const d = await bakim.oku();
  const yaz = (metin, embed = basariEmbed) => message.reply({ embeds: [embed(metin)] });

  // yazılan adları gerçek komut adlarına çevir (takma adlar ve Türkçe karakterler dahil)
  const bulunan = [];
  const bulunamayan = [];
  for (const girilen of args.slice(1)) {
    const ham = girilen.toLowerCase();
    const ad = ALIAS[ham] || ham;
    const gercek = client.commands.has(ad) ? ad : client.komutIndeksi.get(normalize(ad));
    if (gercek && gercek !== 'bakım') bulunan.push(gercek); else bulunamayan.push(girilen);
  }
  const hata = bulunamayan.length ? `\nBulunamayan: ${bulunamayan.join(', ')}` : '';

  if (islem === 'ac') {
    if (args.length === 1) { await bakim.yaz({ genel: true }); return yaz('🛠️ Genel bakım modu **açıldı**.'); }
    const komutlar = [...new Set([...d.komutlar, ...bulunan])];
    await bakim.yaz({ komutlar });
    return yaz(`🛠️ Bakımdaki komutlar: **${komutlar.join(', ') || '-'}**${hata}`);
  }
  if (islem === 'kapat') {
    if (args.length === 1) { await bakim.yaz({ genel: false, komutlar: [] }); return yaz('✅ Tüm bakım **kapatıldı**.'); }
    const komutlar = d.komutlar.filter((k) => !bulunan.includes(k));
    await bakim.yaz({ komutlar });
    return yaz(`✅ Bakımdaki komutlar: **${komutlar.join(', ') || '-'}**${hata}`);
  }
  if (islem === 'kanal') {
    const id = /\d{15,25}/.exec(args[1] || '')?.[0];
    if (args[1] === 'sil') { await bakim.yaz({ kanalId: null }); return yaz('✅ Test kanalı kaldırıldı.'); }
    if (!id || !client.channels.cache.has(id)) return yaz(`Kullanım: \`${p}bakım kanal #kanal\` veya \`${p}bakım kanal sil\``, uyariEmbed);
    await bakim.yaz({ kanalId: id });
    return yaz(`✅ Test kanalı: <#${id}>`);
  }
  return yaz([
    `Genel bakım: **${d.genel ? 'açık' : 'kapalı'}**`,
    `Bakımdaki komutlar: **${d.komutlar.join(', ') || '-'}**`,
    `Test kanalı: ${d.kanalId ? `<#${d.kanalId}>` : '**ayarlanmadı**'}`,
    '',
    `\`${p}bakım aç\` • \`${p}bakım aç bj crash\` • \`${p}bakım kapat\` • \`${p}bakım kapat bj\` • \`${p}bakım kanal #kanal\``,
  ].join('\n'));
};
