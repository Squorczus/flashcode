const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member, client) {
    const channelId = client.config.welcomeChannel;
    if (!channelId) return;

    const channel = member.guild.channels.cache.get(channelId);
    if (!channel) return;

    const message = client.config.welcomeMessage.replace('{user}', member.user.tag);
    const embed = new EmbedBuilder()
      .setTitle('Nowy użytkownik!')
      .setDescription(message)
      .setColor(client.config.color)
      .setTimestamp();

    if (client.config.welcomeAvatar) {
      embed.setThumbnail(member.user.displayAvatarURL());
    }

    await channel.send({ embeds: [embed] });
  },
};