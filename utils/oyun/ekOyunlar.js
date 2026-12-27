const { EmbedBuilder } = require('discord.js');
const { createCanvas } = require('@napi-rs/canvas');
const { dosyaliMesajGonder } = require('../tebhos/dosyaGonder');
const { tepkiEkle, tepkileriEkle, menuKaydet } = require('../tebhos/tepkiMenu');

const QUICK_MS = 10000;
const QUICK_WORDS = ['bilgisayar', 'kelebek', 'gökkuşağı', 'macera', 'gezegen', 'papatya', 'kütüphane', 'fırtına', 'mühendis', 'karanlık', 'denizaltı', 'çikolata', 'yazılım', 'şemsiye', 'astronomi', 'lavanta', 'kaplumbağa', 'fotoğraf', 'teknoloji', 'orman'];
const HANGMAN = [
  ['Şehir', ['ankara', 'istanbul', 'şırnak', 'izmir', 'antalya', 'diyarbakır', 'eskişehir', 'gaziantep', 'trabzon', 'konya']],
  ['Hayvan', ['kaplan', 'kelebek', 'zürafa', 'penguen', 'kaplumbağa', 'ahtapot', 'kanguru', 'timsah', 'yunus', 'sincap']],
  ['Eşya', ['bilgisayar', 'kulaklık', 'televizyon', 'şemsiye', 'buzdolabı', 'mikrofon', 'klavye', 'merdiven']],
  ['Yiyecek', ['lahmacun', 'baklava', 'makarna', 'çikolata', 'karpuz', 'menemen', 'patates', 'dondurma']],
  ['Doğa', ['gökkuşağı', 'şelale', 'yanardağ', 'okyanus', 'orman', 'deprem', 'gökyüzü', 'günbatımı']],
  ['Meslek', ['öğretmen', 'mühendis', 'fotoğrafçı', 'veteriner', 'yazılımcı', 'astronom', 'gazeteci']],
];
const COLORS = { bom: '#ED4245', tuttu: '#EB459E', sayiTahmini: '#F0B232', hizliYaz: '#26D9FF', adamAsmaca: '#9B7BFF' };
const isEn = (tr) => tr && tr.dil === 'en';
const pick = (array) => array[Math.floor(Math.random() * array.length)];
const norm = (value) => String(value || '').trim().toLocaleLowerCase('tr-TR').normalize('NFC');
const embed = (title, description, color) => new EmbedBuilder().setColor(color).setTitle(title).setDescription(description);
const timers = new Map();

function quickImage(word, tr) {
  const english = isEn(tr);
  const canvas = createCanvas(1100, 520);
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 1100, 520);
  gradient.addColorStop(0, '#081225');
  gradient.addColorStop(0.55, '#172554');
  gradient.addColorStop(1, '#30104b');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1100, 520);
  ctx.fillStyle = 'rgba(255,255,255,.07)';
  ctx.beginPath(); ctx.roundRect(35, 35, 1030, 450, 30); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#26D9FF'; ctx.font = 'bold 28px sans-serif';
  ctx.fillText(english ? 'CLAYDES • QUICK TYPING' : 'CLAYDES • HIZLI YAZ', 550, 105);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 58px sans-serif';
  ctx.fillText(english ? 'TYPE THE WORD FIRST' : 'KELİMEYİ İLK SEN YAZ', 550, 190);
  ctx.fillStyle = '#07111F'; ctx.beginPath(); ctx.roundRect(105, 235, 890, 145, 24); ctx.fill();
  let size = 94;
  const upper = word.toLocaleUpperCase('tr-TR');
  do { ctx.font = `bold ${size}px sans-serif`; size -= 2; } while (ctx.measureText(upper).width > 850 && size > 34);
  ctx.fillStyle = '#fff'; ctx.font = `bold ${size}px sans-serif`; ctx.fillText(upper, 550, 330);
  ctx.fillStyle = '#C7D2FE'; ctx.font = '24px sans-serif';
  ctx.fillText(english ? 'Type it correctly within 10 seconds!' : '10 saniye içinde doğru yaz!', 550, 430);
  return canvas.toBuffer('image/png');
}

function hangmanImage(state, tr) {
  const english = isEn(tr);
  const width = 1100, height = 650;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const finished = state.status !== 'active';
  const accent = state.status === 'lost' ? '#ED4245' : state.status === 'won' ? '#57F287' : '#A78BFA';
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#090D1A'); gradient.addColorStop(0.55, '#151B35'); gradient.addColorStop(1, '#211337');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255,255,255,.055)'; ctx.beginPath(); ctx.roundRect(35, 35, 1030, 580, 30); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = accent; ctx.font = 'bold 25px sans-serif';
  ctx.fillText(english ? 'CLAYDES • HANGMAN' : 'CLAYDES • ADAM ASMACA', 80, 105);
  const letters = [...state.word].map((char) => /[a-zçğıöşüâîû]/iu.test(char) && !state.guessed.includes(char) && !finished ? '_' : char.toLocaleUpperCase('tr-TR')).join(' ');
  ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.fillText(english ? 'HIDDEN WORD' : 'GİZLİ KELİME', 80, 185);
  let size = 55;
  do { ctx.font = `bold ${size}px sans-serif`; size -= 2; } while (ctx.measureText(letters).width > 460 && size > 25);
  ctx.fillStyle = accent; ctx.font = `bold ${size}px sans-serif`; ctx.fillText(letters, 80, 270);
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.roundRect(80, 325, 455, 170, 20); ctx.fill();
  ctx.fillStyle = '#AAB5CC'; ctx.font = 'bold 20px sans-serif';
  ctx.fillText(english ? 'CATEGORY' : 'KATEGORİ', 110, 370);
  ctx.fillText(english ? 'LIVES LEFT' : 'KALAN HAK', 110, 445);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 25px sans-serif';
  const categories = { Şehir: 'City', Hayvan: 'Animal', Eşya: 'Object', Yiyecek: 'Food', Doğa: 'Nature', Meslek: 'Profession' };
  ctx.fillText(english ? (categories[state.category] || state.category) : state.category, 300, 370);
  ctx.fillText(`${6 - state.wrong.length} / 6`, 300, 445);
  ctx.fillStyle = '#AAB5CC'; ctx.font = '19px sans-serif';
  ctx.fillText((english ? 'Wrong letters: ' : 'Yanlış harfler: ') + (state.wrong.length ? state.wrong.map((a) => a.toLocaleUpperCase('tr-TR')).join(' • ') : (english ? 'None yet' : 'Henüz yok')), 80, 550);

  const ox = 690, oy = 105, wrong = state.wrong.length;
  ctx.strokeStyle = '#DCE8FF'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(ox, oy + 420); ctx.lineTo(ox + 340, oy + 420); ctx.moveTo(ox + 65, oy + 420); ctx.lineTo(ox + 65, oy + 20); ctx.lineTo(ox + 285, oy + 20); ctx.lineTo(ox + 285, oy + 70); ctx.moveTo(ox + 65, oy + 95); ctx.lineTo(ox + 125, oy + 20); ctx.stroke();
  ctx.strokeStyle = accent;
  if (wrong >= 1) { ctx.beginPath(); ctx.arc(ox + 285, oy + 125, 48, 0, Math.PI * 2); ctx.stroke(); }
  if (wrong >= 2) { ctx.beginPath(); ctx.moveTo(ox + 285, oy + 173); ctx.lineTo(ox + 285, oy + 300); ctx.stroke(); }
  if (wrong >= 3) { ctx.beginPath(); ctx.moveTo(ox + 285, oy + 210); ctx.lineTo(ox + 220, oy + 265); ctx.stroke(); }
  if (wrong >= 4) { ctx.beginPath(); ctx.moveTo(ox + 285, oy + 210); ctx.lineTo(ox + 350, oy + 265); ctx.stroke(); }
  if (wrong >= 5) { ctx.beginPath(); ctx.moveTo(ox + 285, oy + 300); ctx.lineTo(ox + 230, oy + 380); ctx.stroke(); }
  if (wrong >= 6) { ctx.beginPath(); ctx.moveTo(ox + 285, oy + 300); ctx.lineTo(ox + 340, oy + 380); ctx.stroke(); }
  return canvas.toBuffer('image/png');
}

function hangmanEmbed(state, tr) {
  const english = isEn(tr);
  const title = state.status === 'won' ? (english ? '🎉 Word found!' : '🎉 Kelime bulundu!')
    : state.status === 'lost' ? (english ? 'Round ended' : 'Tur sona erdi')
      : (english ? '🪢 Hangman' : '🪢 Adam Asmaca');
  const masked = [...state.word].map((char) => /[a-zçğıöşüâîû]/iu.test(char) && !state.guessed.includes(char) && state.status === 'active' ? '_' : char.toLocaleUpperCase('tr-TR')).join(' ');
  const description = state.status === 'active'
    ? `${english ? '**Category:** ' : '**Kategori:** '}${state.category} • ${english ? '**Lives:** ' : '**Kalan hak:** '}${6 - state.wrong.length}/6\n${english ? '**Word:** ' : '**Kelime:** '}${masked}`
    : `${english ? 'The word was ' : 'Doğru kelime: '}${state.word.toLocaleUpperCase('tr-TR')}`;
  return embed(title, description, COLORS.adamAsmaca);
}

async function hangmanMesajiGonder(channel, state, tr) {
  const sent = await dosyaliMesajGonder(channel, {
    embeds: [hangmanEmbed(state, tr)],
    allowedMentions: { parse: [] },
  }, [{ attachment: hangmanImage(state, tr), name: 'adam-asmaca.png', contentType: 'image/png' }]);

  if (state.status !== 'active') {
    menuKaydet(sent, {
      sure: 15 * 60 * 1000,
      emojiler: ['🪢'],
      handler: async () => {
        const Oyun = require('../../models/Oyun');
        const latest = await Oyun.findOne({ guildId: state.guildId, type: 'adamAsmaca' });
        if (!latest || latest.state?.status === 'active') return;
        await startHangman(channel, latest, tr);
      },
    });
    await tepkileriEkle(sent, ['🪢']);
  }
  return sent;
}

async function startHangman(channel, game, tr) {
  const category = pick(HANGMAN);
  const state = {
    guildId: game.guildId,
    channelId: game.channelId,
    word: pick(category[1]),
    category: category[0],
    guessed: [],
    wrong: [],
    status: 'active',
    round: (Number(game.state?.round) || 0) + 1,
    lastPlayerId: null,
  };
  game.state = state;
  await game.save();
  const sent = await hangmanMesajiGonder(channel, state, tr);
  game.state.messageId = sent.id;
  game.markModified('state');
  await game.save();
}

async function hizliYeniMenu(channel, game, tr, content) {
  const msg = await channel.send({ embeds: [content] });
  menuKaydet(msg, {
    sure: 15 * 60 * 1000,
    emojiler: ['⚡'],
    handler: async () => {
      const Oyun = require('../../models/Oyun');
      const latest = await Oyun.findOne({ guildId: game.guildId, type: 'hizliYaz' });
      // Süresi geçmiş ama "aktif" kalmış eski kayıtlar yeni turu engellemesin
      if (!latest || (latest.state?.active && Date.now() <= latest.state.expiresAt)) return;
      await startQuick(channel, latest, tr);
    },
  });
  await tepkileriEkle(msg, ['⚡']);
  return msg;
}

async function startQuick(channel, game, tr) {
  let word = pick(QUICK_WORDS);
  if (word === game.state?.word) word = pick(QUICK_WORDS.filter((item) => item !== word));
  const state = {
    word,
    active: true,
    startedAt: Date.now(),
    expiresAt: Date.now() + QUICK_MS,
    round: (Number(game.state?.round) || 0) + 1,
  };
  game.state = state;
  await game.save();

  const card = embed(
    isEn(tr) ? '⚡ Type the word first!' : '⚡ Kelimeyi ilk sen yaz!',
    isEn(tr) ? 'Type the displayed word correctly within 10 seconds.' : 'Gösterilen kelimeyi 10 saniye içinde doğru yaz.',
    COLORS.hizliYaz
  ).setImage('attachment://hizli-yaz.png');
  const sent = await dosyaliMesajGonder(channel, { embeds: [card], allowedMentions: { parse: [] } }, [
    { attachment: quickImage(word, tr), name: 'hizli-yaz.png', contentType: 'image/png' },
  ]);
  game.state.messageId = sent.id;
  game.markModified('state');
  await game.save();

  clearTimeout(timers.get(game.guildId));
  const timer = setTimeout(async () => {
    try {
      const Oyun = require('../../models/Oyun');
      const latest = await Oyun.findOne({ guildId: game.guildId, type: 'hizliYaz' });
      if (!latest?.state?.active || latest.state.round !== state.round) return;
      latest.state.active = false;
      latest.markModified('state');
      await latest.save();
      const result = embed(
        isEn(tr) ? '⏱️ Time is up!' : '⏱️ Süre doldu!',
        isEn(tr) ? `Nobody typed **${word.toLocaleUpperCase('tr-TR')}** in time.` : `Kimse **${word.toLocaleUpperCase('tr-TR')}** kelimesini zamanında yazamadı.`,
        COLORS.hizliYaz
      );
      await hizliYeniMenu(channel, latest, tr, result);
    } catch (error) {
      console.error('[HIZLI YAZ]', error);
    }
  }, QUICK_MS);
  timer.unref?.();
  timers.set(game.guildId, timer);
}

async function kurulumBaslat(channel, game, tr) {
  const english = isEn(tr);
  if (game.type === 'bom') {
    game.state = { next: 1, lastPlayerId: null };
    await game.save();
    return channel.send({ embeds: [embed(english ? '💣 Bomb game ready!' : '💣 Bom oyunu hazır!', english ? 'Count upwards. Write bom instead of every multiple of five. First: 1.' : 'Sayıları sırayla yaz. Beşin katlarında sayı yerine bom yaz. İlk sayı: 1.', COLORS.bom)] });
  }
  if (game.type === 'tuttu') {
    game.state = { lastPlayerId: null };
    await game.save();
    return channel.send({ embeds: [embed('🎯 Tuttu / Tutmadı', english ? 'Start with Tuttu or Tutmadı and add an explanation of at least two words.' : 'Mesajına Tuttu veya Tutmadı ile başla ve en az iki kelimelik açıklama ekle.', COLORS.tuttu)] });
  }
  if (game.type === 'sayiTahmini') {
    game.state = { target: Math.floor(Math.random() * 100) + 1, attempts: 0, round: (Number(game.state?.round) || 0) + 1 };
    await game.save();
    return channel.send({ embeds: [embed(english ? '🎲 Number guessing' : '🎲 Sayı tahmini', english ? 'I picked a number between 1 and 100. Send your guess!' : '1 ile 100 arasında bir sayı tuttum. Tahminini gönder!', COLORS.sayiTahmini)] });
  }
  if (game.type === 'hizliYaz') return startQuick(channel, game, tr);
  if (game.type === 'adamAsmaca') return startHangman(channel, game, tr);
}

async function mesajIsle(message, game, tr) {
  const english = isEn(tr);
  const content = norm(message.content);

  if (game.type === 'bom') {
    const next = Number(game.state?.next) || 1;
    const expected = next % 5 === 0 ? 'bom' : String(next);
    if (content !== expected) {
      const warning = await message.channel.send({ embeds: [embed((english ? 'Expected: ' : 'Beklenen: ') + expected, english ? 'Wrong move.' : 'Sıra hatalı, tekrar dene.', COLORS.bom)] }).catch(() => null);
      if (warning) setTimeout(() => warning.delete().catch(() => {}), 5000);
      return;
    }
    game.state = { ...game.state, next: next + 1, lastPlayerId: message.author.id };
    await game.save();
    await tepkiEkle(message, next % 5 === 0 ? '💣' : '✅').catch(() => {});
    return;
  }

  if (game.type === 'tuttu') {
    const match = content.match(/^(tuttu|tutmadı)(?:\s+|[:;,.!?—-]\s*)(.+)$/iu);
    const words = match?.[2].match(/[\p{L}\p{N}]+/gu) || [];
    if (!match || words.length < 2) {
      const warning = await message.reply(english ? 'Start with Tuttu or Tutmadı and add at least two words.' : 'Tuttu veya Tutmadı ile başlayıp en az iki kelimelik açıklama yazmalısın.').catch(() => null);
      if (warning) setTimeout(() => warning.delete().catch(() => {}), 5000);
      return;
    }
    if (game.state?.lastPlayerId === message.author.id) {
      const warning = await message.reply(english ? 'Wait for another player.' : 'Sıranı bekle, önce başka biri yazmalı.').catch(() => null);
      if (warning) setTimeout(() => warning.delete().catch(() => {}), 5000);
      return;
    }
    game.state = { ...game.state, lastPlayerId: message.author.id };
    await game.save();
    await tepkiEkle(message, '👇🏻').catch(() => {});
    return;
  }

  if (game.type === 'sayiTahmini') {
    if (!/^\d{1,3}$/.test(content)) return;
    const guess = Number(content);
    if (guess < 1 || guess > 100) { await tepkiEkle(message, '❌').catch(() => {}); return; }
    const target = Number(game.state?.target);
    game.state = { ...game.state, attempts: (Number(game.state?.attempts) || 0) + 1 };
    if (guess === target) {
      const attempts = game.state.attempts;
      game.state = { target: Math.floor(Math.random() * 100) + 1, attempts: 0, round: (Number(game.state.round) || 0) + 1 };
      await game.save();
      await tepkiEkle(message, '✅').catch(() => {});
      await message.channel.send({ embeds: [embed(english ? '🎉 Correct!' : '🎉 Doğru tahmin!', english ? `<@${message.author.id}> found **${target}** in ${attempts} attempts. A new round has started!` : `<@${message.author.id}> **${target}** sayısını ${attempts} denemede buldu. Yeni tur başladı!`, COLORS.sayiTahmini)] });
    } else {
      await game.save();
      await tepkiEkle(message, guess < target ? '⬆️' : '⬇️').catch(() => {});
    }
    return;
  }

  if (game.type === 'hizliYaz') {
    const state = game.state || {};
    if (!state.active) return;
    if (Date.now() > Number(state.expiresAt)) { game.state = { ...state, active: false }; await game.save(); return; }
    if (content !== norm(state.word)) { await tepkiEkle(message, '❌').catch(() => {}); return; }
    game.state = { ...state, active: false, winnerId: message.author.id, elapsedMs: Date.now() - state.startedAt };
    await game.save();
    clearTimeout(timers.get(game.guildId));
    await tepkiEkle(message, '✅').catch(() => {});
    const result = embed(
      english ? '⚡ Fastest player!' : '⚡ En hızlı oyuncu!',
      english ? `<@${message.author.id}> typed **${state.word.toLocaleUpperCase('tr-TR')}** in ${(game.state.elapsedMs / 1000).toFixed(2)} seconds.` : `<@${message.author.id}> kelimeyi ${(game.state.elapsedMs / 1000).toFixed(2)} saniyede doğru yazdı.`,
      COLORS.hizliYaz
    );
    await hizliYeniMenu(message.channel, game, tr, result);
    return;
  }

  if (game.type === 'adamAsmaca') {
    const isLetter = /^[a-zçğıöşüâîû]$/iu.test(content);
    const isWord = !isLetter && /^[a-zçğıöşüâîû]+$/iu.test(content) && content.length === norm(game.state?.word).length;
    if ((!isLetter && !isWord) || game.state?.status !== 'active') return;
    const state = { ...game.state, guessed: [...(game.state.guessed || [])], wrong: [...(game.state.wrong || [])] };
    if (state.guessed.includes(content) || state.wrong.includes(content)) { await tepkiEkle(message, '🔁').catch(() => {}); return; }
    state.lastPlayerId = message.author.id;
    if (isWord) {
      if (content === norm(state.word)) {
        for (const char of new Set([...state.word])) if (/^[a-zçğıöşüâîû]$/iu.test(char) && !state.guessed.includes(char)) state.guessed.push(char);
      } else state.wrong.push(content);
    } else if (state.word.includes(content)) state.guessed.push(content);
    else state.wrong.push(content);

    const letters = [...new Set([...state.word].filter((char) => /^[a-zçğıöşüâîû]$/iu.test(char)))];
    if (letters.every((char) => state.guessed.includes(char))) state.status = 'won';
    if (state.wrong.length >= 6) state.status = 'lost';
    game.state = state;
    await game.save();
    await tepkiEkle(message, (isWord ? content === norm(state.word) : state.guessed.includes(content)) ? '✅' : '❌').catch(() => {});

    const old = state.messageId ? await message.channel.messages.fetch(state.messageId).catch(() => null) : null;
    const sent = await hangmanMesajiGonder(message.channel, state, tr);
    game.state.messageId = sent.id;
    game.markModified('state');
    await game.save();
    if (old) await old.delete().catch(() => {});
  }
}

module.exports = { kurulumBaslat, mesajIsle };
