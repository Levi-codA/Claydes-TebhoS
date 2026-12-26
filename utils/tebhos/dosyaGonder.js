const { API } = require('./uyum');

function mimeBul(filename, contentType) {
  if (contentType) return contentType;
  const ext = String(filename || '').toLowerCase().split('.').pop();
  return ({
    gif: 'image/gif', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
    webp: 'image/webp', mp4: 'video/mp4', mp3: 'audio/mpeg',
  })[ext] || 'application/octet-stream';
}

function apiPayloadHazirla(payload, attachments) {
  const out = {};
  if (payload.content !== undefined) out.content = payload.content;
  if (payload.tts !== undefined) out.tts = payload.tts;
  if (payload.embeds) out.embeds = payload.embeds.map((e) => typeof e?.toJSON === 'function' ? e.toJSON() : e);
  if (payload.allowedMentions) {
    const a = payload.allowedMentions;
    out.allowed_mentions = {};
    if (a.parse) out.allowed_mentions.parse = a.parse;
    if (a.users) out.allowed_mentions.users = a.users;
    if (a.roles) out.allowed_mentions.roles = a.roles;
    if (a.repliedUser !== undefined) out.allowed_mentions.replied_user = a.repliedUser;
  }
  out.attachments = attachments.map((file, index) => ({
    id: index,
    filename: file.name,
    content_type: mimeBul(file.name, file.contentType),
  }));
  return out;
}

/**
 * TEBHOS'un belgelenmiş multipart biçimini doğrudan kullanarak dosyalı mesaj yollar.
 * Discord.js'in multipart dönüştürücüsünü atlar; TEBHOS `payload_json` + `files[N]` bekler.
 */
async function dosyaliMesajGonder(channel, payload, files) {
  if (!channel?.id) throw new Error('Dosya gönderilecek kanal bulunamadı.');
  if (!Array.isArray(files) || files.length < 1) throw new Error('Gönderilecek dosya yok.');
  if (files.length > 10) throw new Error('Tek mesajda en fazla 10 dosya gönderilebilir.');

  const token = process.env.BOT_TOKEN;
  if (!token) throw new Error('BOT_TOKEN ortam değişkeni bulunamadı.');

  const form = new FormData();
  const apiPayload = apiPayloadHazirla(payload, files);
  form.append('payload_json', JSON.stringify(apiPayload));

  files.forEach((file, index) => {
    const bytes = file.attachment ?? file.data ?? file.buffer;
    if (!bytes) throw new Error(`${file.name || index} dosyasının verisi bulunamadı.`);
    const mime = mimeBul(file.name, file.contentType);
    const blob = new Blob([bytes], { type: mime });
    form.append(`files[${index}]`, blob, file.name || `dosya-${index}`);
  });

  const base = String(API || 'https://api.tebhos.com').replace(/\/$/, '');
  const auth = token.startsWith('Bot ') ? token : `Bot ${token}`;
  const response = await fetch(`${base}/v1/channels/${channel.id}/messages`, {
    method: 'POST',
    headers: { Authorization: auth },
    body: form,
  });
  const raw = await response.text();
  let result;
  try { result = raw ? JSON.parse(raw) : {}; } catch { result = { message: raw }; }
  if (!response.ok) {
    const detail = result?.errors ? JSON.stringify(result.errors) : (result?.message || raw || `HTTP ${response.status}`);
    const error = new Error(`TEBHOS dosya gönderimi başarısız (${response.status}): ${detail}`);
    error.status = response.status;
    error.rawError = result;
    throw error;
  }

  if (result?.id && channel.messages?.fetch) {
    return channel.messages.fetch(result.id).catch(() => result);
  }
  return result;
}

module.exports = { dosyaliMesajGonder, mimeBul };
