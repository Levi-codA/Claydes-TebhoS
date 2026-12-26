const { API } = require('./uyum');

const menuler = new Map();

function botYetkisi() {
  const token = process.env.BOT_TOKEN;
  if (!token) throw new Error('BOT_TOKEN ortam değişkeni bulunamadı.');
  return token.startsWith('Bot ') ? token : `Bot ${token}`;
}

function emojiName(reaction) { return reaction?.emoji?.name || reaction?.emoji?.id || 'bilinmeyen'; }

function kanalIdBul(message) {
  return message?.channelId || message?.channel?.id || message?.channel_id || null;
}

async function tepkiEkle(message, emoji) {
  const channelId = kanalIdBul(message);
  const messageId = message?.id;
  if (!channelId || !messageId) throw new Error('Tepki eklenecek mesajın kanal veya mesaj kimliği bulunamadı.');

  const custom = String(emoji).match(/^<a?:([A-Za-z0-9_]+):(\d+)>$/);
  const apiEmoji = custom ? `${custom[1]}:${custom[2]}` : emoji;
  const url = `${String(API).replace(/\/$/, '')}/v1/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(apiEmoji)}/@me`;
  const response = await fetch(url, { method: 'PUT', headers: { Authorization: botYetkisi() } });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    let detail = body;
    try { detail = JSON.stringify(JSON.parse(body)); } catch {}
    throw new Error(`TEBHOS tepki ekleme başarısız (${response.status}): ${detail || response.statusText}`);
  }
  return true;
}

async function tepkileriEkle(message, emojis) {
  const sonuc = [];
  for (const emoji of emojis) {
    try {
      await tepkiEkle(message, emoji);
      sonuc.push({ emoji, ok: true });
      console.log(`[TEBHOS TEPKİ] Eklendi: ${emoji} | mesaj=${message.id}`);
    } catch (error) {
      sonuc.push({ emoji, ok: false, error });
      console.error(`[TEBHOS TEPKİ] ${emoji} eklenemedi:`, error.message);
    }
  }
  return sonuc;
}

function menuKaydet(message, { ownerId, sure = 15 * 60 * 1000, handler, bitince, kullaniciTepkisiniKaldir = false, emojiler = [] } = {}) {
  if (!message?.id || typeof handler !== 'function') throw new Error('Tepki menüsü için mesaj ve handler gereklidir.');
  const onceki = menuler.get(message.id);
  if (onceki?.timer) clearTimeout(onceki.timer);

  const kayit = { ownerId: ownerId || null, handler, busy: false, timer: null, bitince, kullaniciTepkisiniKaldir, emojiler: [...new Set(emojiler)] };
  kayit.timer = setTimeout(async () => {
    if (menuler.get(message.id) !== kayit) return;
    menuler.delete(message.id);
    try { await bitince?.(message); } catch (error) { console.error('[TEBHOS MENÜ] Kapanış hatası:', error.message); }
  }, sure);
  kayit.timer.unref?.();
  menuler.set(message.id, kayit);
  return () => {
    const aktif = menuler.get(message.id);
    if (aktif) clearTimeout(aktif.timer);
    menuler.delete(message.id);
  };
}

async function isle(reaction, user) {
  try {
    if (user?.partial) user = await user.fetch();
    if (!user || user.bot) return false;
    if (reaction?.partial) reaction = await reaction.fetch();
    if (reaction?.message?.partial) await reaction.message.fetch();

    const messageId = reaction?.message?.id;
    const menu = menuler.get(messageId);
    if (!menu) return false;
    if (menu.ownerId && menu.ownerId !== user.id) return true;
    console.log(`[TEBHOS MENÜ] Seçim alındı: ${emojiName(reaction)} | mesaj=${messageId} | kullanıcı=${user.id}`);
    if (menu.busy) return true;

    menu.busy = true;
    try {
      await menu.handler({ reaction, user, message: reaction.message, emoji: reaction.emoji?.name || '' });
      // Bazı API istemcileri mesaj düzenlenince tepkileri temizleyebiliyor.
      // Menü aktif kaldığı sürece seçenek tepkilerini yeniden garanti et.
      if (menuler.get(messageId) === menu && menu.emojiler.length) {
        const sonuc = await tepkileriEkle(reaction.message, menu.emojiler);
        const basarisiz = sonuc.filter((x) => !x.ok);
        if (basarisiz.length) console.warn(`[TEBHOS MENÜ] Tepkiler yenilenemedi: ${basarisiz.map((x) => x.emoji).join(', ')}`);
      }
    } catch (error) {
      console.error('[TEBHOS MENÜ] Tepki işlenemedi:', error);
    } finally {
      // Varsayılan olarak kullanıcı tepkisini silme: seçim emojisi anında kaybolmasın.
      // Kullanıcı aynı seçeneği yeniden kullanmak isterse kendi tepkisini kaldırıp tekrar ekleyebilir.
      if (menu.kullaniciTepkisiniKaldir) {
        await reaction.users.remove(user.id).catch((error) => {
          console.warn('[TEBHOS MENÜ] Kullanıcı tepkisi kaldırılamadı:', error.message);
        });
      }
      menu.busy = false;
    }
    return true;
  } catch (error) {
    console.error('[TEBHOS MENÜ] Olay alınamadı:', error.message);
    return false;
  }
}

module.exports = { tepkiEkle, tepkileriEkle, menuKaydet, isle };
