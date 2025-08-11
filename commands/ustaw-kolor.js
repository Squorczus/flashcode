const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const fs = require('fs').promises;
const path = require('path');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ustaw-kolor')
    .setDescription('Ustawia kolor dla wszystkich embedów (HEX).')
    .addStringOption(option =>
      option.setName('kolor')
        .setDescription('Kod HEX koloru (np. #FF0000)')
        .setRequired(true)),
  async execute(interaction, client) {
    const color = interaction.options.getString('kolor');

    // Walidacja kodu HEX
    if (!/^#[0-9A-F]{6}$/i.test(color)) {
      const errorEmbed = new EmbedBuilder()
        .setTitle('⚠️ Błąd Konfiguracji Koloru')
        .setDescription('Podano nieprawidłowy kod HEX. Użyj formatu np. #FF0000.')
        .setColor('#FF0000')
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL());

      await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
      console.error(`Błąd: Nieprawidłowy kod HEX (${color}) podany przez ${interaction.user.tag}`);
      return;
    }

    try {
      // Aktualizacja konfiguracji
      client.config.color = color;

      // Zapis do config.json
      await fs.writeFile(path.join(__dirname, '../config.json'), JSON.stringify(client.config, null, 2));

      // Tworzenie embeda odpowiedzi
      const embed = new EmbedBuilder()
        .setTitle('✅ Kolor Embedów Ustawiony')
        .setDescription(`Pomyślnie ustawiono nowy kolor dla embedów.`)
        .setColor(client.config.color) // Używa nowego koloru
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL())
        .addFields(
          { name: '🎨 Nowy Kolor', value: color, inline: true }
        );

      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      console.log(`Ustawiono kolor embedów na ${color} przez ${interaction.user.tag}`);
    } catch (error) {
      const errorEmbed = new EmbedBuilder()
        .setTitle('❌ Błąd Konfiguracji Koloru')
        .setDescription('Wystąpił błąd podczas zapisywania konfiguracji koloru. Sprawdź uprawnienia do pliku config.json.')
        .setColor('#FF0000')
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL());

      await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
      console.error(`Błąd podczas zapisywania konfiguracji koloru: ${error.message}`);
      console.error(error.stack);
    }
  },
};