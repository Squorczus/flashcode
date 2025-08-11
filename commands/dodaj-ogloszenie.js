const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('dodaj-ogloszenie')
    .setDescription('Tworzy nowe ogłoszenie w formie embed.')
    .addStringOption(option =>
      option.setName('tytul')
        .setDescription('Tytuł ogłoszenia')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('opis')
        .setDescription('Opis ogłoszenia')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('obrazek')
        .setDescription('URL obrazka (opcjonalne)')
        .setRequired(false)),
  async execute(interaction, client) {
    const title = interaction.options.getString('tytul');
    const description = interaction.options.getString('opis');
    const image = interaction.options.getString('obrazek');

    const embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(description)
      .setColor(client.config.color)
      .setTimestamp();

    if (image) embed.setImage(image);

    await interaction.reply({ embeds: [embed] });
  },
};