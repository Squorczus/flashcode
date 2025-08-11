const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ustaw-witanie')
    .setDescription('Ustawia wiadomość powitalną i kanał.')
    .addChannelOption(option =>
      option.setName('kanal')
        .setDescription('Kanał dla wiadomości powitalnych')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('wiadomosc')
        .setDescription('Wiadomość powitalna ({user} dla nazwy użytkownika)')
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
      client.config.welcomeChannel = channel.id;
      client.config.welcomeMessage = message;
      client.config.welcomeAvatar = showAvatar;

      // Zapis do config.json
      fs.writeFileSync(path.join(__dirname, '../config.json'), JSON.stringify(client.config, null, 2));

      // Tworzenie embeda odpowiedzi
      const embed = new EmbedBuilder()
        .setTitle('✅ Konfiguracja Powitań Ustawiona')
        .setDescription('Pomyślnie ustawiono nową konfigurację wiadomości powitalnych.')
        .setColor(client.config.successColor)
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL())
        .addFields(
          { name: '📍 Kanał Powitalny', value: `<#${channel.id}>`, inline: true },
          { name: '📢 Wiadomość', value: message, inline: true },
          { name: '🖼️ Pokazuj Avatar', value: showAvatar ? 'Tak' : 'Nie', inline: true }
        );

      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      console.log(`Ustawiono konfigurację powitań przez ${interaction.user.tag}: kanał=${channel.id}, wiadomość="${message}", avatar=${showAvatar}`);
    } catch (error) {
      console.error(`Błąd podczas ustawiania konfiguracji powitań: ${error.message}`);
      console.error(error.stack);

      const errorEmbed = new EmbedBuilder()
        .setTitle('❌ Błąd Konfiguracji Powitań')
        .setDescription('Wystąpił błąd podczas ustawiania konfiguracji powitań. Sprawdź logi serwera.')
        .setColor(client.config.errorColor)
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL());

      await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
    }
  },
};