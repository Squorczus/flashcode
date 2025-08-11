const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType, MessageFlags } = require('discord.js');
const { getCustomEmoji } = require('../utils/emoji');
module.exports = {
  data: new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Usuwa określoną liczbę wiadomości w kanale.')
    .addIntegerOption(option =>
      option.setName('ilosc')
        .setDescription('Liczba wiadomości do usunięcia (1-100)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)),
  async execute(interaction, client) {

        const emojis = {
      success: getCustomEmoji(client, 'success', '✅'),
      error: getCustomEmoji(client, 'error', '❌'),
    };

    try {
      console.log(`[DEBUG] Rozpoczęto wykonywanie komendy clear przez ${interaction.user.tag}`);
      await interaction.deferReply({ ephemeral: true });

      // Walidacja uprawnień użytkownika
      if (interaction.user.id !== client.config.allowedUserId && !interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
        const errorEmbed = new EmbedBuilder()
          .setTitle(`${emojis.error} Brak Uprawnień`)
          .setDescription('Nie masz uprawnień do używania tej komendy. Wymagane: Zarządzanie wiadomościami.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], ephemeral: true });
        console.error(`[ERROR] Nieupoważniony użytkownik ${interaction.user.tag} próbował użyć komendy clear`);
        return;
      }

      // Walidacja kanału
      const channel = interaction.channel;
      if (!channel || channel.type !== ChannelType.GuildText) {
        const errorEmbed = new EmbedBuilder()
          .setTitle(`${emojis.error} Błąd Czyszczenia`)
          .setDescription('Komenda może być użyta tylko w kanale tekstowym.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], ephemeral: true });
        console.error(`[ERROR] Nieprawidłowy kanał (${channel?.id || 'null'}) wybrany przez ${interaction.user.tag}`);
        return;
      }

      // Sprawdzenie uprawnień bota
      const botPermissions = channel.permissionsFor(client.user);
      if (!botPermissions.has([PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ReadMessageHistory])) {
        const errorEmbed = new EmbedBuilder()
          .setTitle(`${emojis.error} Błąd Czyszczenia`)
          .setDescription('Bot nie ma uprawnień do zarządzania wiadomościami lub odczytu historii w tym kanale.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], ephemeral: true });
        console.error(`[ERROR] Brak uprawnień bota w kanale ${channel.id} dla ${interaction.user.tag}`);
        return;
      }

      // Odczyt opcji
      const amount = interaction.options.getInteger('ilosc');
      console.log(`[DEBUG] Odczytano opcję: ilosc=${amount}`);

      // Walidacja ilości
      if (amount < 1 || amount > 100) {
        const errorEmbed = new EmbedBuilder()
          .setTitle(`${emojis.error} Błąd Czyszczenia`)
          .setDescription('Liczba wiadomości musi być między 1 a 100.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], ephemeral: true });
        console.error(`[ERROR] Nieprawidłowa ilość wiadomości (${amount}) wybrana przez ${interaction.user.tag}`);
        return;
      }

      // Pobieranie i usuwanie wiadomości
      const messages = await channel.messages.fetch({ limit: amount });
      if (messages.size === 0) {
        const errorEmbed = new EmbedBuilder()
          .setTitle(`${emojis.error} Brak Wiadomości`)
          .setDescription('Nie znaleziono wiadomości do usunięcia w tym kanale.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], ephemeral: true });
        console.log(`[DEBUG] Nie znaleziono wiadomości do usunięcia dla ${interaction.user.tag}`);
        return;
      }

      try {
        await channel.bulkDelete(messages, true); // true = pomiń wiadomości starsze niż 14 dni
        console.log(`[DEBUG] Usunięto ${messages.size} wiadomości w kanale ${channel.name} przez ${interaction.user.tag}`);

        // Tworzenie embeda sukcesu
        const successEmbed = new EmbedBuilder()
          .setTitle(`${emojis.success} Wiadomości Usunięte`)
          .setDescription(`Pomyślnie usunięto **${messages.size}** wiadomości w kanale <#${channel.id}>.`)
          .setColor(client.config.successColor || client.config.color || '#00FF00')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .addFields(
            { name: '📍 Kanał', value: `<#${channel.id}>`, inline: true },
            { name: '👤 Wykonane przez', value: `<@${interaction.user.id}>`, inline: true },
            { name: '🔢 Ilość', value: `${messages.size}`, inline: true }
          )
          .setFooter({ text: `System czyszczenia | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [successEmbed], ephemeral: true });
        console.log(`[DEBUG] Wysłano sukces embed dla ${interaction.user.tag}`);
      } catch (error) {
        const errorEmbed = new EmbedBuilder()
          .setTitle(`${emojis.error} Błąd Czyszczenia`)
          .setDescription('Wystąpił błąd podczas usuwania wiadomości. Niektóre wiadomości mogą być starsze niż 14 dni.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], ephemeral: true });
        console.error(`[ERROR] Błąd podczas usuwania wiadomości: ${error.message}`);
      }
    } catch (error) {
      console.error(`[ERROR] Błąd podczas wykonywania komendy clear: ${error.message}`);
      console.error(error.stack);
      const errorEmbed = new EmbedBuilder()
        .setTitle(`${emojis.error} Błąd Czyszczenia`)
        .setDescription('Wystąpił błąd podczas wykonywania komendy.')
        .setColor(client.config.errorColor || '#FF0000')
        .setTimestamp()
        .setThumbnail(interaction.guild?.iconURL() || null);

      try {
        if (interaction.deferred) {
          await interaction.editReply({ embeds: [errorEmbed], ephemeral: true });
        } else {
          await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
      } catch (replyError) {
        console.error(`[ERROR] Błąd podczas wysyłania odpowiedzi błędu: ${replyError.message}`);
      }
    }
  },
};