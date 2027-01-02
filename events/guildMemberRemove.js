const { uyeOlayi } = require('../utils/moderasyon/karsilama');

module.exports = {
  name: 'guildMemberRemove',
  async execute(client, member) {
    if (member.id === client.user.id || !member.guild || !member.user) return;
    await uyeOlayi(member, 'baybay');
  },
};
