// Küfür, link, spam ve büyük harf / toplu etiket engelleri.
// Ceza: mesaj silinir + kısa uyarı; 10 dakikada 3 ihlal olursa üye 10 dakika susturulur.
const { EmbedBuilder } = require('discord.js');

// Sayıları değiştirmek istersen burası yeterli
const AYAR = {
  spamAdet: 5, spamSure: 5000,      // 5 saniyede 5'ten fazla mesaj
  capsEnAz: 10, capsOran: 0.7,      // en az 10 harf ve %70'i büyük
  etiketEnFazla: 4,                 // 5 ve üzeri etiket engellenir
  ihlalSayisi: 3, ihlalSure: 10 * 60 * 1000, susturma: 10 * 60 * 1000,
};

// Tam kelime olarak engellenenler ("götür", "sıkıldım", "amaç" gibi kelimeler takılmaz)
const KELIMELER = new Set(['amk', 'amq', 'aq', 'amına', 'amina', 'amcık', 'amcik', 'göt', 'götü', 'götün', 'sik', 'sikim', 'sikin', 'siki',
  'siktim', 'piç', 'piçler', 'oç', 'orospu', 'yarak', 'yarrak', 'kahpe', 'puşt', 'ibne', 'gavat', 'pezevenk',
  'fuck', 'fucking', 'bitch', 'motherfucker', 'asshole']);
// Bu köklerle başlayan her kelime engellenir
const KOKLER = ['siktir', 'siktiğ', 'siktig', 'sikey', 'sikeri', 'sikik', 'sikiş', 'orospu', 'amınako', 'aminako', 'amınak', 'yarrağ', 'yarrak', 'pezevenk', 'götveren', 'amcığ'];

function kufurVar(metin) {
  const kelimeler = String(metin || '').toLocaleLowerCase('tr-TR').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return kelimeler.some((k) => [k, k.replace(/(.)\1{2,}/gu, '$1'), k.replace(/(.)\1+/gu, '$1')]
    .some((v) => KELIMELER.has(v) || KOKLER.some((kok) => v.startsWith(kok))));
}

const LINK = /(https?:\/\/\S+)|(\bwww\.\S+)|(\b[a-z0-9-]+\.(com|net|org|gg|io|me|xyz|tr|app|dev|co|tv|ru|info|online|site|shop|ly|link|chat)(?![a-z0-9çğıöşü]))/i;
const linkVar = (metin) => LINK.test(String(metin || ''));

function capsVar(metin) {
  const sade = String(metin || '').replace(/<[^>]*>/g, '').replace(/https?:\/\/\S+/g, '');
  const harfler = sade.match(/\p{L}/gu) || [];
  if (harfler.length < AYAR.capsEnAz) return false;
  return harfler.filter((h) => h !== h.toLocaleLowerCase('tr-TR')).length / harfler.length >= AYAR.capsOran;
}

const topluEtiket = (metin) => (String(metin || '').match(/<@[!&]?\d+>|@everyone|@here/g) || []).length > AYAR.etiketEnFazla;

const mesajlar = new Map(); // sunucu:üye -> mesaj zamanları
const ihlaller = new Map(); // sunucu:üye -> ihlal zamanları

function spamVar(anahtar, simdi = Date.now()) {
  const liste = (mesajlar.get(anahtar) || []).filter((z) => simdi - z < AYAR.spamSure);
  liste.push(simdi);
  mesajlar.set(anahtar, liste);
  if (mesajlar.size > 5000) mesajlar.clear();
  return liste.length > AYAR.spamAdet;
}

const SEBEPLER = {
  kufur: ['küfür yasak', 'swearing is not allowed'],
  link: ['link paylaşmak yasak', 'links are not allowed'],
  spam: ['çok hızlı mesaj atma', 'stop spamming'],
  caps: ['büyük harf / toplu etiket yasak', 'no all caps or mass mentions'],
};

const muafMi = (message) => Boolean(message.member?.permissions?.has('ManageMessages'));

// Mesaj bir engele takıldıysa gereğini yapar ve true döner
async function denetle(message, ayarlar, dil = 'tr', duzenleme = false) {
  const e = ayarlar?.engel;
  if (!e || !(e.kufur || e.link || e.spam || e.caps) || muafMi(message)) return false;
  const anahtar = `${message.guild.id}:${message.author.id}`;
  const metin = message.content || '';
  let sebep = null;
  if (e.spam && !duzenleme && spamVar(anahtar)) sebep = 'spam';
  if (e.kufur && kufurVar(metin)) sebep = 'kufur';
  else if (e.link && linkVar(metin)) sebep = 'link';
  else if (e.caps && (capsVar(metin) || topluEtiket(metin))) sebep = 'caps';
  if (!sebep) return false;

  const en = dil === 'en';
  await message.delete().catch((err) => console.error('[ENGEL] Mesaj silinemedi ("Mesajları Yönet" izni?):', err.message));

  const simdi = Date.now();
  const liste = (ihlaller.get(anahtar) || []).filter((z) => simdi - z < AYAR.ihlalSure);
  liste.push(simdi);
  let uyari = `<@${message.author.id}>, ${SEBEPLER[sebep][en ? 1 : 0]}! (${liste.length}/${AYAR.ihlalSayisi})`;
  if (liste.length >= AYAR.ihlalSayisi) {
    liste.length = 0;
    try {
      await message.member.timeout(AYAR.susturma, `Engel: ${sebep}`);
      uyari = en ? `<@${message.author.id}> has been timed out for 10 minutes.` : `<@${message.author.id}> kuralları tekrar tekrar ihlal ettiği için 10 dakika susturuldu.`;
    } catch (err) {
      console.error('[ENGEL] Susturma yapılamadı:', err.message);
      uyari += en ? ' (could not time out the member)' : ' (susturma yapılamadı)';
    }
  }
  ihlaller.set(anahtar, liste);
  if (ihlaller.size > 5000) ihlaller.clear();

  const gonderilen = await message.channel
    .send({ embeds: [new EmbedBuilder().setColor('#ED4245').setDescription(uyari)], allowedMentions: { parse: [] } })
    .catch(() => null);
  if (gonderilen) setTimeout(() => gonderilen.delete().catch(() => {}), 5000).unref?.();
  return true;
}

module.exports = { AYAR, denetle, kufurVar, linkVar, capsVar, topluEtiket };
