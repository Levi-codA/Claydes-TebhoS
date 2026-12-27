// Tebhos'ta buton, menü ve form yok. Bu dosya botun geri kalanını değiştirmeden:
//  - buton ve menü seçeneklerini numaralı tepkilere,
//  - formları sohbette sorulan sorulara çevirir.
const SAYILAR = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟', '🇦', '🇧', '🇨', '🇩', '🇪', '🇫', '🇬', '🇭', '🇮', '🇯'];
const GIZLI = 64;

// Buton satırlarını numaralı seçeneklere çevirir
function coz(rows) {
  const secenekler = [];
  const satirlar = [];
  const ekle = (s) => {
    if (secenekler.length >= SAYILAR.length) return null;
    s.tepki = SAYILAR[secenekler.length];
    secenekler.push(s);
    return s.tepki;
  };
  for (const row of rows || []) {
    const parcalar = [];
    for (const c of row.components || []) {
      const simge = c.emoji && !c.emoji.id ? `${c.emoji.name} ` : '';
      const yazi = `${simge}${c.label || ''}`.trim();
      if (c.type === 2 && c.url) parcalar.push(`[${yazi || 'Link'}](${c.url})`);
      else if (c.type === 2) {
        const tepki = ekle({ tur: 2, customId: c.custom_id, kapali: !!c.disabled });
        if (tepki) parcalar.push(c.disabled ? `${tepki} ~~${yazi || '-'}~~` : `${tepki} ${yazi}`);
      } else if (c.type === 3) {
        for (const o of c.options || []) {
          const tepki = ekle({ tur: 3, customId: c.custom_id, deger: o.value, kapali: !!c.disabled });
          if (tepki) satirlar.push(`${tepki} ${o.label}`);
        }
      } else {
        // kanal / rol / kullanıcı seçimi: kullanıcıdan etiketlemesi istenir
        const tepki = ekle({ tur: c.type, customId: c.custom_id, sor: c.placeholder || 'Etiketle veya ID yaz', kapali: !!c.disabled });
        if (tepki) parcalar.push(`${tepki} ${c.placeholder || 'Seç'}`);
      }
    }
    if (parcalar.length) satirlar.push(parcalar.join('  •  '));
  }
  return { secenekler, liste: satirlar.join('\n') };
}

// Mesajın gövdesine seçenek listesini ekler
function govdeKur(durum) {
  const { liste } = coz(durum.rows);
  const embeds = [...(durum.embeds || [])];
  let content = durum.content || '';
  if (liste) {
    // Ayrı embed açmadan son embed'in açıklamasının altına yazılır
    const son = embeds[embeds.length - 1];
    const birlesik = son ? [son.description, liste].filter(Boolean).join('\n\n') : '';
    if (son && birlesik.length <= 4096) embeds[embeds.length - 1] = { ...son, description: birlesik };
    else content = `${content}\n${liste}`.trim().slice(0, 2000);
  }
  return { content, embeds };
}

function kur(client, depo) {
  const bellek = new Map();   // mesajId -> durum
  const tepkiler = new Map(); // mesajId -> botun eklediği tepkiler
  const kuyruk = new Map();
  const istek = client.rest.request.bind(client.rest);
  const tepkiYolu = (k, m, e) => `/channels/${k}/messages/${m}/reactions${e ? `/${encodeURIComponent(e)}` : ''}`;

  const durumAl = async (id) => {
    if (bellek.has(id)) return bellek.get(id);
    const kayit = await depo.bul(id).catch(() => null);
    if (kayit) bellek.set(id, kayit);
    return kayit;
  };

  // Tepkileri mesajdaki seçeneklerle eşitler (sırayla, birbirini beklemeden çakışmasın)
  function esitle(kanalId, mesajId, secenekler) {
    const is = async () => {
      const var_olan = tepkiler.get(mesajId) || new Set();
      const istenen = secenekler.map((s) => s.tepki);
      for (const e of [...var_olan]) {
        if (istenen.includes(e)) continue;
        await istek({ method: 'DELETE', fullRoute: `${tepkiYolu(kanalId, mesajId, e)}/@me` }).catch(() => {});
        var_olan.delete(e);
      }
      for (const e of istenen) {
        if (var_olan.has(e)) continue;
        await istek({ method: 'PUT', fullRoute: `${tepkiYolu(kanalId, mesajId, e)}/@me` })
          .then(() => var_olan.add(e))
          .catch((err) => console.error('[TEBHOS] Tepki eklenemedi:', err.message));
      }
      tepkiler.set(mesajId, var_olan);
    };
    const sonraki = (kuyruk.get(mesajId) || Promise.resolve()).then(is).catch(() => {});
    kuyruk.set(mesajId, sonraki);
    return sonraki;
  }

  client.rest.request = async (opts) => {
    const yol = /^\/channels\/(\d+)\/messages(?:\/(\d+))?$/.exec(opts.fullRoute || '');
    const yazma = yol && opts.body && ((opts.method === 'POST' && !yol[2]) || (opts.method === 'PATCH' && yol[2]));
    if (!yazma) return istek(opts);

    const [, kanalId, eskiId] = yol;
    const eski = eskiId ? await durumAl(eskiId) : null;
    const yeni = opts.body;
    if (!eski && !(yeni.components && yeni.components.length)) {
      const { components, ...govde } = yeni;
      return istek({ ...opts, body: govde });
    }

    const durum = {
      channelId: kanalId,
      content: yeni.content !== undefined ? yeni.content : eski?.content,
      embeds: yeni.embeds !== undefined ? yeni.embeds : eski?.embeds,
      rows: yeni.components !== undefined ? yeni.components : eski?.rows,
    };
    const { components, ...govde } = yeni;
    const cevap = await istek({ ...opts, body: { ...govde, ...govdeKur(durum) } });
    const mesajId = eskiId || cevap?.id;
    if (!mesajId) return cevap;

    const { secenekler } = coz(durum.rows);
    if (secenekler.length) {
      bellek.set(mesajId, durum);
      depo.yaz(mesajId, durum).catch((err) => console.error('[TEBHOS] Kayıt hatası:', err.message));
    } else {
      bellek.delete(mesajId);
      depo.sil(mesajId).catch(() => {});
    }
    esitle(kanalId, mesajId, secenekler);
    return cevap;
  };

  // --- Sahte "etkileşim" nesnesi: komut dosyaları bunu gerçek buton gibi kullanır ---
  function etkilesim(baglam, ek) {
    const { user, member, guild, channel, message } = baglam;
    let cevapMesaji = null;
    let gizliMi = false;
    let form = null;

    const hazirla = (p) => {
      const veri = typeof p === 'string' ? { content: p } : { ...p };
      const gizli = gizliMi || veri.ephemeral || veri.flags === GIZLI;
      delete veri.ephemeral;
      delete veri.flags;
      delete veri.fetchReply;
      return { veri, gizli };
    };
    // Tebhos'ta "sadece sen görürsün" mesajı yok: kullanıcı etiketlenir ve mesaj bir süre sonra silinir
    const gonder = async (p) => {
      const { veri, gizli } = hazirla(p);
      if (gizli) veri.content = `<@${user.id}> ${veri.content || ''}`.trim();
      const m = await channel.send(veri);
      if (gizli) setTimeout(() => m.delete().catch(() => {}), veri.components?.length ? 120000 : 15000).unref?.();
      return m;
    };

    const i = {
      id: `${Date.now()}${Math.floor(Math.random() * 1e6)}`,
      user, member, guild, channel, message,
      guildId: guild.id,
      channelId: channel.id,
      replied: false,
      deferred: false,
      isButton: () => i.type === 3 && i.componentType === 2,
      isStringSelectMenu: () => i.type === 3 && i.componentType === 3,
      isChannelSelectMenu: () => i.componentType === 8,
      isRoleSelectMenu: () => i.componentType === 6,
      isUserSelectMenu: () => i.componentType === 5,
      isMessageComponent: () => i.type === 3,
      isModalSubmit: () => i.type === 5,
      isChatInputCommand: () => false,
      isRepliable: () => true,
      async reply(p) { i.replied = true; cevapMesaji = await gonder(p); return cevapMesaji; },
      async followUp(p) { return gonder(p); },
      async deferReply(p) { i.deferred = true; gizliMi = !!(p && (p.ephemeral || p.flags === GIZLI)); },
      async editReply(p) {
        if (cevapMesaji) return cevapMesaji.edit(hazirla(p).veri);
        cevapMesaji = await gonder(p);
        return cevapMesaji;
      },
      async deferUpdate() { i.deferred = true; },
      async update(p) { i.replied = true; return message.edit(hazirla(p).veri); },
      async showModal(modal) {
        form = formSor(baglam, modal.toJSON ? modal.toJSON() : modal);
        const sonuc = await form;
        if (sonuc) client.emit('interactionCreate', sonuc);
      },
      async awaitModalSubmit({ filter } = {}) {
        const sonuc = await form;
        if (!sonuc || (filter && !filter(sonuc))) throw new Error('Form doldurulmadı');
        return sonuc;
      },
      ...ek,
    };
    return i;
  }

  async function cevapBekle({ user, channel }, soru) {
    const soruMesaji = await channel.send({ content: `<@${user.id}> ${soru}` });
    const toplanan = await channel
      .awaitMessages({ filter: (m) => m.author.id === user.id, max: 1, time: 60000 })
      .catch(() => null);
    const cevap = toplanan?.first();
    soruMesaji.delete().catch(() => {});
    if (!cevap) return null;
    cevap.delete().catch(() => {});
    return cevap.content.trim();
  }

  async function formSor(baglam, modal) {
    const alanlar = {};
    for (const satir of modal.components) {
      for (const g of satir.components) {
        const gerekli = g.required !== false;
        const cevap = await cevapBekle(baglam, `**${modal.title}** — ${g.label}${g.placeholder ? ` (${g.placeholder})` : ''}${gerekli ? '' : ' (boş geçmek için - yaz)'}`);
        if (cevap === null || cevap.toLowerCase() === 'iptal') return null;
        alanlar[g.custom_id] = cevap === '-' && !gerekli ? '' : cevap.slice(0, g.max_length || 4000);
      }
    }
    return etkilesim(baglam, { type: 5, customId: modal.custom_id, fields: { getTextInputValue: (id) => alanlar[id] || '' } });
  }

  async function tepkiGeldi(d) {
    if (!d.guild_id || d.user_id === client.user.id || d.emoji?.id) return;
    const durum = await durumAl(d.message_id);
    if (!durum) return;
    const secim = coz(durum.rows).secenekler.find((s) => s.tepki === d.emoji.name);
    if (!secim) return console.log(`[TEŞHİS] Buton mesajında bu emoji seçenek değil: ${d.emoji.name} mesaj=${d.message_id}`);
    console.log(`[TEŞHİS] Buton seçimi alındı: ${d.emoji.name} kullanıcı=${d.user_id} mesaj=${d.message_id}`);

    // Kullanıcının tepkisini geri al ki tekrar basabilsin ("Mesajları Yönet" izni gerekir)
    istek({ method: 'DELETE', fullRoute: `${tepkiYolu(d.channel_id, d.message_id, secim.tepki)}/${d.user_id}` }).catch(() => {});
    if (secim.kapali) return;

    const guild = client.guilds.cache.get(d.guild_id);
    if (!guild) return;
    const channel = await client.channels.fetch(d.channel_id);
    const member = await guild.members.fetch(d.user_id);
    if (member.user.bot) return;
    const gercek = await channel.messages.fetch(d.message_id);
    const message = Object.create(gercek, { components: { value: durum.rows } });
    const baglam = { guild, channel, member, user: member.user, message };

    let values = secim.deger !== undefined ? [secim.deger] : [];
    if (secim.sor) {
      const cevap = await cevapBekle(baglam, secim.sor);
      const id = cevap && /\d{15,25}/.exec(cevap)?.[0];
      if (!id) return;
      values = [id];
    }
    client.emit('interactionCreate', etkilesim(baglam, { type: 3, componentType: secim.tur, customId: secim.customId, values }));
  }

  client.on('raw', (paket) => {
    if (paket.t === 'MESSAGE_REACTION_ADD') tepkiGeldi(paket.d).catch((err) => console.error('[TEBHOS] Tepki işlenemedi:', err));
  });
}

const mongoDepo = () => {
  const M = require('../../models/TebhosButon');
  return {
    bul: (messageId) => M.findOne({ messageId }).lean(),
    yaz: (messageId, durum) => M.updateOne({ messageId }, durum, { upsert: true }),
    sil: (messageId) => M.deleteOne({ messageId }),
  };
};

module.exports = { kur, coz, govdeKur, mongoDepo };
