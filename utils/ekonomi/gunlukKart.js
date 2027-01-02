// Daily resim kartı: üstte kullanıcı ve bakiye, ortada 7 günlük ödül, altta görevler
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { GOREVLER, HAFTALIK } = require('./gorev');

const BASAMAKLAR = [1000, 1200, 1400, 1600, 1800, 2000, 3000];
const yaz = (n) => Number(n || 0).toLocaleString('tr-TR');

async function ciz({ ad, avatarUrl, bakiye, seri, gorevler, dil }) {
  const en = dil === 'en';
  const W = 1100, H = 700;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const kutu = (x, y, w, h, renk, cizgi) => {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fillStyle = renk; ctx.fill();
    if (cizgi) { ctx.strokeStyle = cizgi; ctx.lineWidth = 3; ctx.stroke(); }
  };
  const metin = (s, x, y, boyut, renk, hiza = 'left', kalin = true) => {
    ctx.font = `${kalin ? 'bold ' : ''}${boyut}px sans-serif`; ctx.fillStyle = renk; ctx.textAlign = hiza; ctx.fillText(s, x, y);
  };

  const zemin = ctx.createLinearGradient(0, 0, W, H);
  zemin.addColorStop(0, '#0D1B2A'); zemin.addColorStop(0.55, '#101322'); zemin.addColorStop(1, '#24183D');
  ctx.fillStyle = zemin; ctx.fillRect(0, 0, W, H);

  let avatar = null;
  try { avatar = await loadImage(avatarUrl); } catch {}
  ctx.save(); ctx.beginPath(); ctx.arc(90, 90, 52, 0, Math.PI * 2); ctx.clip();
  if (avatar) ctx.drawImage(avatar, 38, 38, 104, 104);
  else { ctx.fillStyle = '#2B2F55'; ctx.fillRect(38, 38, 104, 104); }
  ctx.restore();
  metin(String(ad).slice(0, 22), 165, 85, 38, '#FFFFFF');
  metin(en ? `${seri} day streak` : `${seri} günlük seri`, 165, 122, 24, '#AAB3C5', 'left', false);
  kutu(820, 45, 240, 95, '#1B1F2E', '#8A6D2B');
  metin(yaz(bakiye), 940, 95, 38, '#FFC83D', 'center');
  metin('coin', 940, 125, 20, '#AAB3C5', 'center', false);

  metin(en ? 'Daily reward' : 'Günlük ödül', 40, 200, 28, '#FFFFFF');
  const sira = seri > 0 ? (seri - 1) % 7 : -1; // -1: henüz alınmadı
  BASAMAKLAR.forEach((odul, i) => {
    const x = 40 + i * 147, secili = i === sira;
    kutu(x, 220, 138, 150, secili ? '#2E2358' : '#181B2A', secili ? '#A78BFA' : '#2B2F40');
    metin(secili ? (en ? 'Today' : 'Bugün') : (en ? `Day ${i + 1}` : `${i + 1}. gün`), x + 69, 255, 20, '#C7CCDA', 'center');
    metin(yaz(odul), x + 69, 310, 34, secili ? '#C4B5FD' : '#FFFFFF', 'center');
    metin(i < sira || secili ? '✓' : 'coin', x + 69, 350, 22, i <= sira ? '#4ADE80' : '#7B8296', 'center');
  });

  metin(en ? 'Quests' : 'Görevler', 40, 420, 28, '#FFFFFF');
  const satirlar = [
    ...Object.entries(GOREVLER).map(([k, g]) => ({ ...g, yapilan: Math.min(gorevler[k] || 0, g.hedef), donem: en ? 'Daily' : 'Günlük' })),
    { ...HAFTALIK, yapilan: seri > 0 ? sira + 1 : 0, donem: en ? 'Weekly' : 'Haftalık' },
  ];
  satirlar.forEach((g, i) => {
    const x = 40 + (i % 2) * 515, y = 440 + Math.floor(i / 2) * 105, bitti = g.yapilan >= g.hedef;
    kutu(x, y, 505, 92, '#181B2A', bitti ? '#4ADE80' : '#2B2F40');
    metin(g.ad[en ? 1 : 0], x + 22, y + 38, 23, '#FFFFFF');
    metin(`${g.donem} · ${g.yapilan}/${g.hedef}`, x + 22, y + 68, 19, bitti ? '#4ADE80' : '#8C93A8', 'left', false);
    metin(`+${yaz(g.odul)}`, x + 483, y + 55, 26, '#5EEAD4', 'right');
    ctx.fillStyle = bitti ? '#4ADE80' : '#8B5CF6';
    ctx.fillRect(x + 18, y + 82, 470 * (g.yapilan / g.hedef), 4);
  });
  metin(en ? 'Quests reset every day at 00:00' : "Görevler her gece 00.00'da yenilenir", W - 40, 680, 20, '#7B8296', 'right', false);
  return canvas.toBuffer('image/png');
}

module.exports = { ciz, BASAMAKLAR };
