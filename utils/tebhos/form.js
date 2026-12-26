// Tebhos'ta açılır form görünmeyebileceği için bot soruları sohbette sırayla sorar
async function sor(etkilesim, soru) {
  const soruMesaji = await etkilesim.channel.send({ content: `<@${etkilesim.user.id}> ${soru}` });
  const toplanan = await etkilesim.channel
    .awaitMessages({ filter: (m) => m.author.id === etkilesim.user.id, max: 1, time: 60000 })
    .catch(() => null);
  soruMesaji.delete().catch(() => {});
  const cevap = toplanan?.first();
  if (!cevap) return null;
  cevap.delete().catch(() => {});
  return cevap.content.trim();
}

// Form cevaplarını, gerçek form gönderilmiş gibi bir etkileşime çevirir
async function doldur(kaynak, form) {
  const alanlar = {};
  for (const satir of form.components) {
    for (const g of satir.components) {
      const gerekli = g.required !== false;
      const ipucu = `${g.placeholder ? ` (${g.placeholder})` : ''}${gerekli ? '' : ' (boş geçmek için - yaz)'}`;
      const cevap = await sor(kaynak, `**${form.title}** — ${g.label}${ipucu}`);
      if (cevap === null || cevap.toLowerCase() === 'iptal') return null;
      alanlar[g.custom_id] = cevap === '-' && !gerekli ? '' : cevap.slice(0, g.max_length || 4000);
    }
  }

  let cevapMesaji = null;
  const gonder = async (p) => {
    const { flags, ephemeral, ...veri } = typeof p === 'string' ? { content: p } : p;
    const gizli = flags === 64 || ephemeral;
    if (gizli) veri.content = `<@${kaynak.user.id}> ${veri.content || ''}`.trim();
    const mesaj = await kaynak.channel.send(veri);
    if (gizli) setTimeout(() => mesaj.delete().catch(() => {}), 15000).unref?.();
    return mesaj;
  };

  const sonuc = {
    id: `${Date.now()}`,
    customId: form.custom_id,
    user: kaynak.user,
    member: kaynak.member,
    guild: kaynak.guild,
    guildId: kaynak.guildId,
    channel: kaynak.channel,
    channelId: kaynak.channelId,
    message: kaynak.message,
    replied: false,
    deferred: false,
    fields: { getTextInputValue: (id) => alanlar[id] || '' },
    isButton: () => false,
    isStringSelectMenu: () => false,
    isModalSubmit: () => true,
    async reply(p) { sonuc.replied = true; cevapMesaji = await gonder(p); return cevapMesaji; },
    async followUp(p) { return gonder(p); },
    async deferReply() { sonuc.deferred = true; },
    async editReply(p) {
      if (cevapMesaji) return cevapMesaji.edit(p);
      cevapMesaji = await gonder(typeof p === 'string' ? { content: p, flags: 64 } : { ...p, flags: 64 });
      return cevapMesaji;
    },
  };
  return sonuc;
}

function kur(client) {
  // Diğer dinleyicilerden önce çalışır ve form açma işlevini değiştirir
  client.prependListener('interactionCreate', (etkilesim) => {
    let form = null;
    etkilesim.showModal = async (modal) => {
      // Butona basınca "yanıt verilmedi" hatası çıkmasın
      await etkilesim.deferUpdate?.().catch(() => {});
      form = doldur(etkilesim, modal.toJSON ? modal.toJSON() : modal);
      const sonuc = await form;
      if (sonuc) client.emit('interactionCreate', sonuc);
    };
    etkilesim.awaitModalSubmit = async ({ filter } = {}) => {
      const sonuc = await form;
      if (!sonuc || (filter && !filter(sonuc))) throw new Error('Form doldurulmadı');
      return sonuc;
    };
  });
}

module.exports = { kur, doldur };
