const { davetLinki } = require('../utils/tebhos/uyum');
const { EmbedBuilder } = require('discord.js');
const { tepkileriEkle, menuKaydet } = require('../utils/tebhos/tepkiMenu');

// TEBHOS'ta yerel buton/seçim menüsü yerine mesaj tepkileri kullanılır.
const KATEGORILER = {
  genel: { emoji: '🌟', color: 0x5865F2, commands: [
    ['yardım', 'yardim', null], ['ping', 'ping', null], ['bilgi', 'bilgi', null], ['davet', 'davet', null],
    ['dil', 'dil', null], ['rank', 'rank', 'opt_user'], ['oyunlar', 'oyunlar', null],
  ] },
  ekonomi: { emoji: '💰', color: 0xF1C40F, commands: [
    ['hesap-bilgi', 'hesap_bilgi', 'opt_user'], ['param', 'param', 'opt_user'], ['günlük', 'gunluk', null],
    ['para-gönder', 'para_gonder', 'user_amount_note'], ['maden-kaz', 'maden_kaz', null], ['agac-kes', 'agac_kes', null], ['odun-sat', 'odun_sat', 'wood'], ['kasa-ac', 'kasa_ac', 'crate'],
    ['koleksiyon', 'koleksiyon', null], ['market', 'market', null],
    ['satın-al', 'satin_al', 'buy'], ['kazmalar', 'kazmalar', null], ['vote', 'vote', null], ['promo', 'promo', 'code'],
    ['gül-gönder', 'gul_gonder', 'user_note'], ['tüy-gönder', 'tuy_gonder', 'user_note'], ['rütbeler', 'rutbeler', null],
    ['rütbe-bilgi', 'rutbe_bilgi', 'rank_no'], ['liderlik / sıralama', 'liderlik', 'leaderboard'], ['premium', 'premium', null],
    ['premium-ver', 'premium_ver', 'user_days'], ['promo-olustur', 'promo_olustur', 'promo_create'], ['promo-liste', 'promo_liste', null], ['promo-sil', 'promo_sil', 'code'],
  ] },
  eglence: { emoji: '🎉', color: 0xFF69B4, commands: [
    ['ship', 'ship', 'user'], ['yumruk-at', 'yumruk_at', 'user'], ['öp', 'op', 'user'],
    ['sarıl', 'saril', 'user'], ['tokat', 'tokat', 'user'], ['okşa', 'oksa', 'user'],
  ] },
  oyun: { emoji: '🎮', color: 0x57F287, commands: [
    ['bj', 'bj', 'bet'], ['rulet', 'rulet', 'opt_bet'], ['tkm', 'tkm', null], ['crash', 'crash', 'crash'], ['xox', 'xox', 'xox'],
  ] },
  moderasyon: { emoji: '🛡️', color: 0xED4245, commands: [
    ['ban', 'ban', 'user_reason'], ['kick', 'kick', 'user_reason'], ['sil', 'sil', 'amount'], ['kilitle', 'kilitle', 'lock'],
    ['otorol', 'otorol', null], ['otomesaj', 'otomesaj', 'autoreply'], ['hayalet-ping', 'hayalet_ping', 'channel_off'],
    ['log-ayarla', 'log_ayarla', 'channel_off'], ['rol-kur', 'rol_kur', null], ['prefix-değiştir', 'prefix_degistir', 'prefix'],
    ['disable', 'disable', 'cmd_all'], ['enable', 'enable', 'cmd_all'],
  ] },
  botlist: { emoji: '🤖', color: 0x2b2d31, commands: [
    ['botlist-kur', 'botlist_kur', null], ['botlist-değiştir', 'botlist_degistir', null], ['botekle', 'botekle', null],
  ] },
};

function getCategories(tr) {
  const out = {};
  for (const [key, c] of Object.entries(KATEGORILER)) {
    out[key] = {
      label: tr(`yrd_cat_${key}`), emoji: c.emoji, description: tr(`yrd_catd_${key}`), color: c.color,
      commands: c.commands.map(([name, id, usage]) => ({ name, usage: usage ? tr(`yrd_u_${usage}`) : '', desc: tr(`yrd_cmd_${id}`) })),
    };
  }
  return out;
}

function buildMainEmbed(client, prefix, tr, cats) {
  const guilds = client.guilds.cache.size;
  const members = client.guilds.cache.reduce((a, g) => a + (g.memberCount || 0), 0);
  const cmdCount = Object.values(cats).reduce((a, c) => a + c.commands.length, 0);
  const catLine = Object.values(cats).map((c) => `${c.emoji} **${c.label}**`).join('  ·  ');
  return new EmbedBuilder()
    .setColor(0x5865F2)
    .setAuthor({ name: `➜ ${tr('yrd_title', { bot: client.user.username })}`, iconURL: client.user.displayAvatarURL() })
    .setThumbnail(client.user.displayAvatarURL({ size: 256 }))
    .setDescription(`${tr('yrd_intro', { bot: client.user.username })}\n\n**Kategori seçmek için aşağıdaki emojiye tepki ver.**`)
    .addFields(
      { name: tr('yrd_stats'), value: [
        `<:megaphone:1577608027761541120> ${tr('yrd_dev')} <a:danger:1577779463805472768>`,
        `> {tac_emoji} **${tr('yrd_stat_guilds')}:** ${guilds}`,
        `> {uye_emoji} **${tr('yrd_stat_users')}:** ${members.toLocaleString()}`,
        `> ⌨️ **${tr('yrd_stat_cmds')}:** ${cmdCount}`,
      ].join('\n'), inline: false },
      { name: tr('yrd_cats'), value: catLine, inline: false },
      { name: tr('yrd_links'), value: `[🔗 ${tr('yrd_invite')}](${davetLinki(client.user.id, 8)})  ·  [📚 TEBHOS Belgeleri](https://docs.tebhos.com/tr/)`, inline: false },
      { name: 'Tepki menüsü', value: '🌟 Genel  ·  💰 Ekonomi  ·  🎉 Eğlence  ·  🎮 Oyun  ·  🛡️ Moderasyon  ·  🤖 Botlist\n◀️ Önceki sayfa  ·  🏠 Ana sayfa  ·  ▶️ Sonraki sayfa', inline: false },
    )
    .setFooter({ text: tr('yrd_footer_main', { bot: client.user.username }), iconURL: client.user.displayAvatarURL() })
    .setTimestamp();
}

function buildCategoryEmbed(client, catKey, prefix, tr, cats, page = 1, perPage = 5) {
  const cat = cats[catKey];
  const totalPages = Math.max(1, Math.ceil(cat.commands.length / perPage));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const list = cat.commands.slice((safePage - 1) * perPage, safePage * perPage).map((c) => {
    const usage = c.usage ? ` \`${c.usage}\`` : '';
    return `> {nokta_emoji} **${prefix}${c.name}**${usage}\n> └ {not_emoji} *${c.desc}*`;
  }).join('\n\n');
  return new EmbedBuilder()
    .setColor(cat.color)
    .setAuthor({ name: `➜ ${client.user.username} — ${cat.label}`, iconURL: client.user.displayAvatarURL() })
    .setDescription(`${tr('yrd_cat_desc', { kategori: cat.label })}\n\n${list || tr('yrd_cat_empty')}\n\n◀️ Önceki  ·  🏠 Ana sayfa  ·  ▶️ Sonraki`)
    .setFooter({ text: tr('yrd_footer_cat', { sayfa: safePage, toplam: totalPages, n: cat.commands.length }), iconURL: client.user.displayAvatarURL() })
    .setTimestamp();
}

module.exports.run = async (client, message, args, config) => {
  const prefix = config.prefix;
  const ownerId = message.author.id;
  const tr = config.t;
  const cats = getCategories(tr);
  const categoryEmojis = new Map(Object.entries(cats).map(([key, value]) => [value.emoji, key]));
  const navEmojis = ['◀️', '🏠', '▶️'];
  const reply = await message.reply({ embeds: [buildMainEmbed(client, prefix, tr, cats)], allowedMentions: { parse: [] } });

  let currentCategory = null;
  let currentPage = 1;
  // Tepki ekleme tamamlanmadan menüyü kaydet; ilk tıklamada olay kaçırılmasın.
  menuKaydet(reply, {
    ownerId,
    sure: 15 * 60 * 1000,
    emojiler: [...categoryEmojis.keys(), ...navEmojis],
    handler: async ({ emoji }) => {
      if (categoryEmojis.has(emoji)) {
        currentCategory = categoryEmojis.get(emoji);
        currentPage = 1;
      } else if (emoji === '🏠') {
        currentCategory = null;
        currentPage = 1;
      } else if (currentCategory && emoji === '▶️') {
        const max = Math.max(1, Math.ceil(cats[currentCategory].commands.length / 5));
        currentPage = Math.min(max, currentPage + 1);
      } else if (currentCategory && emoji === '◀️') {
        currentPage = Math.max(1, currentPage - 1);
      }

      const embed = currentCategory
        ? buildCategoryEmbed(client, currentCategory, prefix, tr, cats, currentPage)
        : buildMainEmbed(client, prefix, tr, cats);
      await reply.edit({ embeds: [embed] });
    },
  });

  const emojiList = [...categoryEmojis.keys(), ...navEmojis];
  const added = await tepkileriEkle(reply, emojiList);
  const failed = added.filter((x) => !x.ok);
  if (failed.length) {
    const list = failed.map((x) => `${x.emoji}: ${x.error?.message || 'bilinmeyen hata'}`).join('\n');
    await reply.reply(`⚠️ Bazı menü tepkileri eklenemedi:\n\`\`\`\n${list.slice(0, 1200)}\n\`\`\``);
  }
};
