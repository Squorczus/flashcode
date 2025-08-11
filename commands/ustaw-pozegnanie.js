const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const fs = require('fs').promises;
const path = require('path');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ustaw-pozegnanie')
    .setDescription('Ustawia wiadomość pożegnalną i kanał.')
    .addChannelOption(option =>
      option.setName('kanal')
        .setDescription('Kanał dla wiadomości pożegnalnych')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('wiadomosc')
        .setDescription('Wiadomość pożegnalna ({user} dla nazwy użytkownika)')
        .setRequired(true))
    .addBooleanOption(option =>
      option.setName('pokaz-avatar')
        .setDescription('Czy pokazywać avatar użytkownika?')
        .setRequired(true)),
  async execute(interaction, client) {
    try {
      const channel = interaction.options.getChannel('kanal');
      const message = interaction.options.getString('wiadomosc');
      const showAvatar = interaction.options.getBoolean('pokaz-avatar');

      // Aktualizacja konfiguracji
      client.config.leaveChannel = channel.id;
      client.config.leaveMessage = message;
      client.config.leaveAvatar = showAvatar;

      // Zapis do config.json
      await fs.writeFile(path.join(__dirname, '../config.json'), JSON.stringify(client.config, null, 2));

      // Tworzenie embeda odpowiedzi
      const embed = new EmbedBuilder()
        .setTitle('✅ Konfiguracja Pożegnań Ustawiona')
        .setDescription('Pomyślnie ustawiono nową konfigurację wiadomości pożegnalnych.')
        .setColor(client.config.color)
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL())
        .addFields(
          { name: '📍 Kanał Pożegnalny', value: `<#${channel.id}>`, inline: true },
          { name: '📢 Wiadomość', value: message, inline: true },
          { name: '🖼️ Pokazuj Avatar', value: showAvatar ? 'Tak' : 'Nie', inline: true }
        );

      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      console.log(`Ustawiono konfigurację pożegnań przez ${interaction.user.tag}: kanał=${channel.id}, wiadomość="${message}", avatar=${showAvatar}`);
    } catch (error) {
      console.error(`Błąd podczas ustawiania konfiguracji pożegnań: ${error.message}`);
      console.error(error.stack);

      const errorEmbed = new EmbedBuilder()
        .setTitle('❌ Błąd Konfiguracji Pożegnań')
        .setDescription('Wystąpił błąd podczas ustawiania konfiguracji pożegnań. Sprawdź logi serwera lub uprawnienia do pliku config.json.')
        .setColor('#FF0000')
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL());

      await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
    }
  },
};