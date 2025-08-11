const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'guildMemberRemove',
  async execute(member, client) {
    const channelId = client.config.leaveChannel;
    if (!channelId) return;

    const channel = member.guild.channels.cache.get(channelId);
    if (!channel) return;

    const message = client.config.leaveMessage.replace('{user}', member.user.tag);
    const embed = new EmbedBuilder()
      .setTitle('Użytkownik opuścił serwer')
      .setDescription(message)
      .setColor(client.config.color)
      .setTimestamp();

    if (client.config.leaveAvatar) {
      embed.setThumbnail(member.user.displayAvatarURL());
    }

    await channel.send({ embeds: [embed] });
  },
};