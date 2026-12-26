const { isle: rolTepkisi } = require('../utils/moderasyon/reaksiyonRol');
const { isle: botlistTepkisi } = require('../utils/botlist/tepkiler');
const { isle: menuTepkisi } = require('../utils/tebhos/tepkiMenu');
const { isle: otorolTepkisi } = require('../utils/moderasyon/otorolTepkiler');

module.exports = {
  name: 'messageReactionAdd',
  async execute(client, reaction, user) {
    if (user.id === client.user.id) return; // botun kendi eklediği emojiler
    // Önce açık menüleri işle. Promise.allSettled kullanımı aynı tepkinin
    // birden fazla sisteme eşzamanlı gitmesine ve gerçek hataların kaybolmasına yol açıyordu.
    try {
      const menuIslendi = await menuTepkisi(reaction, user);
      if (menuIslendi) return;
      if (reaction?.message?.author?.id === client.user.id) {
        console.warn(`[TEPKİ MENÜSÜ] Bot mesajında aktif menü kaydı bulunamadı. messageId=${reaction.message.id} emoji=${reaction.emoji?.name || '?'}`);
      }
    } catch (error) {
      console.error('[TEPKİ MENÜSÜ] Olay işlenemedi:', error);
    }

    for (const [ad, handler] of [
      ['otorol', () => otorolTepkisi(client, reaction, user)],
      ['rol', () => rolTepkisi(reaction, user, true)],
      ['botlist', () => botlistTepkisi(client, reaction, user)],
    ]) {
      try {
        await handler();
      } catch (error) {
        console.error(`[TEPKİ/${ad}] Olay işlenemedi:`, error);
      }
    }
  },
};
