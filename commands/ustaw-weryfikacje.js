const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const fs = require('fs').promises;
const path = require('path');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ustaw-weryfikacje')
    .setDescription('Ustawia system weryfikacji.')
    .addChannelOption(option =>
      option.setName('kanal')
        .setDescription('Kanał dla wiadomości weryfikacyjnej')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('wiadomosc')
        .setDescription('Wiadomość weryfikacyjna')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('napis-przycisku')
        .setDescription('Napis na przycisku weryfikacyjnym')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('styl-przycisku')
        .setDescription('Styl przycisku')
        .setRequired(true)
        .addChoices(
          { name: 'Niebieski (Primary)', value: 'Primary' },
          { name: 'Szary (Secondary)', value: 'Secondary' },
          { name: 'Zielony (Success)', value: 'Success' },
          { name: 'Czerwony (Danger)', value: 'Danger' }
        ))
    .addStringOption(option =>
      option.setName('ranga')
        .setDescription('ID rangi do nadania po weryfikacji')
        .setRequired(true)),
  async execute(interaction, client) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const channel = interaction.options.getChannel('kanal');
    const message = interaction.options.getString('wiadomosc');
    const buttonLabel = interaction.options.getString('napis-przycisku');
    let buttonStyle = interaction.options.getString('styl-przycisku');
    const roleId = interaction.options.getString('ranga');

    // Walidacja stylu przycisku
    const validStyles = ['Primary', 'Secondary', 'Success', 'Danger'];
    if (!validStyles.includes(buttonStyle)) {
      buttonStyle = 'Primary';
    }

    // Walidacja rangi
    const role = interaction.guild.roles.cache.get(roleId);
    if (!role) {
      const errorEmbed = new EmbedBuilder()
        .setTitle('⚠️ Błąd Konfiguracji Weryfikacji')
        .setDescription('Podane ID rangi jest nieprawidłowe. Sprawdź, czy ranga istnieje na serwerze.')
        .setColor(client.config.errorColor)
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL());

      await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
      console.error(`Błąd: Nieprawidłowe ID rangi (${roleId}) podane przez ${interaction.user.tag}`);
      return;
    }

    // Aktualizacja konfiguracji
    client.config.verifyChannel = channel.id;
    client.config.verifyMessage = message;
    client.config.verifyButtonLabel = buttonLabel;
    client.config.verifyButtonStyle = buttonStyle;
    client.config.verifyRoleId = roleId;

    // Zapis do config.json
    try {
      await fs.writeFile(path.join(__dirname, '../config.json'), JSON.stringify(client.config, null, 2));
    } catch (error) {
      const errorEmbed = new EmbedBuilder()
        .setTitle('⚠️ Błąd Konfiguracji Weryfikacji')
        .setDescription('Wystąpił błąd podczas zapisywania konfiguracji do pliku. Sprawdź uprawnienia do pliku config.json.')
        .setColor(client.config.errorColor)
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL());

      await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
      console.error(`Błąd podczas zapisywania config.json: ${error.message}`);
      console.error(error.stack);
      return;
    }

    // Tworzenie wiadomości weryfikacyjnej
    const embed = new EmbedBuilder()
      .setTitle('Weryfikacja')
      .setDescription(message)
      .setColor(client.config.color)
      .setTimestamp()
      .setThumbnail(interaction.guild.iconURL());

    const button = new ButtonBuilder()
      .setCustomId('verify_button')
      .setLabel(buttonLabel)
      .setStyle(ButtonStyle[buttonStyle]);

    const row = new ActionRowBuilder().addComponents(button);

    // Wysłanie wiadomości weryfikacyjnej
    try {
      await channel.send({ embeds: [embed], components: [row] });

      const successEmbed = new EmbedBuilder()
        .setTitle('✅ System Weryfikacji Ustawiony')
        .setDescription('Pomyślnie ustawiono system weryfikacji.')
        .setColor(client.config.successColor)
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL())
        .addFields(
          { name: '📍 Kanał Weryfikacyjny', value: `<#${channel.id}>`, inline: true },
          { name: '📢 Wiadomość', value: message, inline: true },
          { name: '🔘 Napis Przycisku', value: buttonLabel, inline: true },
          { name: '🎨 Styl Przycisku', value: buttonStyle, inline: true },
          { name: '🛡️ Ranga', value: `<@&${roleId}>`, inline: true }
        );

      await interaction.editReply({ embeds: [successEmbed], flags: MessageFlags.Ephemeral });
      console.log(`Ustawiono system weryfikacji przez ${interaction.user.tag}: kanał=${channel.id}, wiadomość="${message}", przycisk="${buttonLabel}", styl=${buttonStyle}, ranga=${roleId}`);
    } catch (error) {
      const errorEmbed = new EmbedBuilder()
        .setTitle('⚠️ Błąd Konfiguracji Weryfikacji')
        .setDescription('Wystąpił błąd podczas wysyłania wiadomości weryfikacyjnej. Sprawdź, czy bot ma uprawnienia do wysyłania wiadomości w wybranym kanale.')
        .setColor(client.config.errorColor)
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL());

      await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
      console.error(`Błąd podczas wysyłania wiadomości weryfikacyjnej: ${error.message}`);
      console.error(error.stack);
    }
  },
};