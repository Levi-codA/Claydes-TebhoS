// "sa" yazana otomatik "Aleyküm selam" cevabı. Yazım farkları (nokta, boşluk, Türkçe harf) önemsizdir.
const KALIP = /^(s+a+|sea|slm|selam(lar)?|selam(in|un|u|n)?aleyk(u|i)m)$/;

function selamMi(metin) {
  const sade = String(metin || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ü/g, 'u')
    .replace(/â/g, 'a')
    .replace(/[^\p{L}\p{N}]/gu, '');
  return KALIP.test(sade);
}

module.exports = { selamMi, CEVAP: 'Aleyküm selam' };
