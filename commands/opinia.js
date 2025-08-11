const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType, MessageFlags } = require('discord.js');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { getCustomEmoji } = require('../utils/emoji');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('opinia')
    .setDescription('Zarządza opiniami i aktualizuje kanał głosowy.')
    .addSubcommand(subcommand =>
      subcommand
        .setName('dodaj')
        .setDescription('Dodaje nową opinię.')
        .addStringOption(option =>
          option.setName('tresc')
            .setDescription('Treść opinii (max 500 znaków).')
            .setRequired(true)
            .setMaxLength(500))
        .addIntegerOption(option =>
          option.setName('ocena')
            .setDescription('Ocena w gwiazdkach (1-5).')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(5))
        .addStringOption(option =>
          option.setName('usluga')
            .setDescription('Usługa, której dotyczy opinia.')
            .setRequired(true)
            .addChoices(
              { name: 'Strony internetowe', value: 'strony_internetowe' },
              { name: 'Boty Discord', value: 'boty_discord' }
            ))
        .addUserOption(option =>
          option.setName('osoba')
            .setDescription('Osoba, której dotyczy opinia.')
            .setRequired(true)))
    .addSubcommand(subcommand =>
      subcommand
        .setName('usun')
        .setDescription('Usuwa opinię po jej ID.')
        .addStringOption(option =>
          option.setName('id')
            .setDescription('ID opinii do usunięcia.')
            .setRequired(true))),
  async execute(interaction, client) {

        const emojis = {
      newOpinion: getCustomEmoji(client, 'custom_opinia', '📝'),
      success: getCustomEmoji(client, 'success', '✅'),
      error: getCustomEmoji(client, 'error', '❌'),
      content: getCustomEmoji(client, 'custom_content', '📍'),
      rating: getCustomEmoji(client, 'custom_rating', '⭐'),
      service: getCustomEmoji(client, 'custom_service', '🛠️'),
      person: getCustomEmoji(client, 'custom_person', '👥'),
      count: getCustomEmoji(client, 'custom_count', '🔢'),
    };

    try {
      console.log(`[DEBUG] Rozpoczęto wykonywanie komendy opinia (${interaction.options.getSubcommand()}) przez ${interaction.user.tag} na kanale ${interaction.channelId}`);

      // Walidacja kanału tekstowego
      if (interaction.channelId !== client.config.opinionTextChannelId) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Błąd Kanału')
          .setDescription(`Komenda /opinia może być użyta tylko na kanale <#${client.config.opinionTextChannelId}>.`)
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System opinii | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Komenda użyta na niewłaściwym kanale ${interaction.channelId} przez ${interaction.user.tag}`);
        return;
      }

      // Walidacja roli autora
      if (!interaction.member.roles.cache.has(client.config.opinionAuthorRoleId)) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Brak Uprawnień')
          .setDescription('Nie masz wymaganej roli do wystawiania opinii.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System opinii | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Użytkownik ${interaction.user.tag} nie ma roli ${client.config.opinionAuthorRoleId}`);
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      // Walidacja kanału tekstowego do wysyłania opinii
      const opinionTextChannel = interaction.guild.channels.cache.get(client.config.opinionTextChannelId);
      if (!opinionTextChannel || opinionTextChannel.type !== ChannelType.GuildText) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Błąd Konfiguracji Opinii')
          .setDescription('Kanał tekstowy dla opinii (opinionTextChannelId) nie jest skonfigurowany lub nie istnieje.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System opinii | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Nie znaleziono kanału tekstowego (${client.config.opinionTextChannelId || 'null'}) dla ${interaction.user.tag}`);
        return;
      }

      // Sprawdzenie uprawnień bota na kanale tekstowym
      const botTextPermissions = opinionTextChannel.permissionsFor(client.user);
      if (!botTextPermissions.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages])) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Błąd Konfiguracji Opinii')
          .setDescription('Bot nie ma uprawnień do wysyłania wiadomości na kanale opinii.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System opinii | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Brak uprawnień ViewChannel lub SendMessages na kanale ${opinionTextChannel.id} dla bota`);
        return;
      }

      // Walidacja kanału głosowego
      const voiceChannel = interaction.guild.channels.cache.get(client.config.opinionVoiceChannelId);
      if (!voiceChannel || voiceChannel.type !== ChannelType.GuildVoice) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Błąd Konfiguracji Opinii')
          .setDescription('Kanał głosowy dla opinii (opinionVoiceChannelId) nie jest skonfigurowany lub nie istnieje.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System opinii | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Nie znaleziono kanału głosowego (${client.config.opinionVoiceChannelId || 'null'}) dla ${interaction.user.tag}`);
        return;
      }

      // Sprawdzenie uprawnień bota na kanale głosowym
      const botVoicePermissions = voiceChannel.permissionsFor(client.user);
      if (!botVoicePermissions.has(PermissionFlagsBits.ManageChannels)) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Błąd Konfiguracji Opinii')
          .setDescription('Bot nie ma uprawnień do zarządzania kanałem głosowym dla opinii.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System opinii | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Brak uprawnień ManageChannels w kanale głosowym ${voiceChannel.id} dla bota`);
        return;
      }

      // Walidacja osoby (czy ma rolę opinionTargetRoleId, jeśli zdefiniowana)
      if (interaction.options.getSubcommand() === 'dodaj') {
        const targetUser = interaction.options.getUser('osoba');
        if (client.config.opinionTargetRoleId) {
          const targetMember = await interaction.guild.members.fetch(targetUser.id);
          if (!targetMember.roles.cache.has(client.config.opinionTargetRoleId)) {
            const errorEmbed = new EmbedBuilder()
              .setTitle('❌ Błąd Wyboru Osoby')
              .setDescription('Wybrana osoba nie ma wymaganej roli do oceny.')
              .setColor(client.config.errorColor || '#FF0000')
              .setTimestamp()
              .setThumbnail(interaction.guild.iconURL())
              .setFooter({ text: `System opinii | ${client.user.username}`, iconURL: client.user.avatarURL() });

            await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
            console.error(`[ERROR] Użytkownik ${targetUser.tag} nie ma roli ${client.config.opinionTargetRoleId} dla ${interaction.user.tag}`);
            return;
          }
        }
      }

      // Ścieżka do pliku opinions.json
      const opinionsFilePath = path.join(__dirname, '../opinions.json');
      let opinions = [];
      try {
        const fileData = await fs.readFile(opinionsFilePath, 'utf-8');
        if (!fileData.trim()) {
          console.warn(`[DEBUG] Plik opinions.json jest pusty, inicjalizacja pustej tablicy`);
          opinions = [];
          await fs.writeFile(opinionsFilePath, JSON.stringify(opinions, null, 2));
        } else {
          opinions = JSON.parse(fileData);
        }
      } catch (error) {
        if (error.code === 'ENOENT' || error.message.includes('Unexpected end of JSON input')) {
          console.warn(`[DEBUG] Plik opinions.json nie istnieje lub jest nieprawidłowy, inicjalizacja pustej tablicy`);
          opinions = [];
          await fs.writeFile(opinionsFilePath, JSON.stringify(opinions, null, 2));
        } else {
          console.error(`[ERROR] Błąd podczas odczytu opinions.json: ${error.message}`);
          throw error;
        }
      }

      if (interaction.options.getSubcommand() === 'dodaj') {
        // Odczyt opcji
        const content = interaction.options.getString('tresc');
        const rating = interaction.options.getInteger('ocena');
        const service = interaction.options.getString('usluga');
        const targetUser = interaction.options.getUser('osoba');
        console.log(`[DEBUG] Odczytano opcje: tresc="${content}", ocena=${rating}, usluga=${service}, osoba=${targetUser.tag}`);

        // Formatowanie oceny w gwiazdkach
        const stars = '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
        const serviceName = service === 'strony_internetowe' ? 'Strony internetowe' : 'Boty Discord';

        // Tworzenie nowej opinii
        const opinion = {
          id: uuidv4(),
          content,
          rating,
          service,
          targetUserId: targetUser.id,
          targetUserTag: targetUser.tag,
          authorId: interaction.user.id,
          authorTag: interaction.user.tag,
          timestamp: new Date().toISOString(),
        };

        // Dodanie opinii do listy
        opinions.push(opinion);

        // Zapis do opinions.json
        await fs.writeFile(opinionsFilePath, JSON.stringify(opinions, null, 2));
        console.log(`[DEBUG] Zapisano opinię ID ${opinion.id} od ${interaction.user.tag}`);

        // Aktualizacja nazwy kanału głosowego
        const opinionCount = opinions.length;
        await voiceChannel.setName(`Opinie: ${opinionCount}`);
        console.log(`[DEBUG] Zaktualizowano nazwę kanału głosowego na "Opinie: ${opinionCount}"`);

        // Embed dla kanału opinii
        const publicEmbed = new EmbedBuilder()
          .setTitle('📝 Nowa Opinia')
          .setDescription('Dodano nową opinię.')
          .setColor(client.config.color)
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .addFields(
            { name: '📍 Treść', value: `\`${content}\``, inline: false },
            { name: '⭐ Ocena', value: stars, inline: true },
            { name: '🛠️ Usługa', value: serviceName, inline: true },
            { name: '👥 Osoba', value: `<@${targetUser.id}>`, inline: true }
          )
          .setFooter({ text: `System opinii | ${client.user.username} | ID Opini: ${opinion.id}`, iconURL: client.user.avatarURL() });

        // Wysłanie wiadomości na kanał opinii
        await opinionTextChannel.send({ embeds: [publicEmbed] });
        console.log(`[DEBUG] Wysłano opinię ID ${opinion.id} na kanał ${opinionTextChannel.id}`);

        // Embed sukcesu dla użytkownika
        const successEmbed = new EmbedBuilder()
          .setTitle('✅ Opinia Dodana')
          .setDescription('Pomyślnie dodano nową opinię.')
          .setColor(client.config.color)
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .addFields(
            { name: '📍 Treść', value: `\`${content}\``, inline: false },
            { name: '⭐ Ocena', value: stars, inline: true },
            { name: '🛠️ Usługa', value: serviceName, inline: true },
            { name: '👥 Osoba', value: `<@${targetUser.id}>`, inline: true },
            { name: '🔢 Liczba opinii', value: `${opinionCount}`, inline: true }
          )
          .setFooter({ text: `System opinii | ${client.user.username} | ID Opini: ${opinion.id}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [successEmbed], flags: MessageFlags.Ephemeral });
        console.log(`[DEBUG] Wysłano sukces embed dla ${interaction.user.tag}`);
      } else if (interaction.options.getSubcommand() === 'usun') {
        // Odczyt opcji
        const opinionId = interaction.options.getString('id');
        console.log(`[DEBUG] Odczytano opcję: id=${opinionId}`);

        // Wyszukiwanie opinii
        const opinionIndex = opinions.findIndex(op => op.id === opinionId);
        if (opinionIndex === -1) {
          const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Błąd Usuwania Opinii')
            .setDescription(`Nie znaleziono opinii o ID: \`${opinionId}\`.`)
            .setColor(client.config.errorColor || '#FF0000')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System opinii | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          console.error(`[ERROR] Nie znaleziono opinii o ID ${opinionId} dla ${interaction.user.tag}`);
          return;
        }

        // Usunięcie opinii
        const [removedOpinion] = opinions.splice(opinionIndex, 1);
        const stars = '⭐'.repeat(removedOpinion.rating) + '☆'.repeat(5 - removedOpinion.rating);
        const serviceName = removedOpinion.service === 'strony_internetowe' ? 'Strony internetowe' : 'Boty Discord';

        // Zapis do opinions.json
        await fs.writeFile(opinionsFilePath, JSON.stringify(opinions, null, 2));
        console.log(`[DEBUG] Usunięto opinię ID ${opinionId} przez ${interaction.user.tag}`);

        // Aktualizacja nazwy kanału głosowego
        const opinionCount = opinions.length;
        await voiceChannel.setName(`Opinie: ${opinionCount}`);
        console.log(`[DEBUG] Zaktualizowano nazwę kanału głosowego na "Opinie: ${opinionCount}"`);

        // Embed sukcesu
        const successEmbed = new EmbedBuilder()
          .setTitle('✅ Opinia Usunięta')
          .setDescription('Pomyślnie usunięto opinię.')
          .setColor(client.config.color)
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .addFields(
            { name: '📍 Treść', value: `\`${removedOpinion.content}\``, inline: false },
            { name: '⭐ Ocena', value: stars, inline: true },
            { name: '🛠️ Usługa', value: serviceName, inline: true },
            { name: '👥 Osoba', value: `<@${removedOpinion.targetUserId}>`, inline: true },
            { name: '🔢 Liczba opinii', value: `${opinionCount}`, inline: true }
          )
          .setFooter({ text: `System opinii | ${client.user.username} | ID Opini: ${removedOpinion.id}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [successEmbed], flags: MessageFlags.Ephemeral });
        console.log(`[DEBUG] Wysłano sukces embed dla ${interaction.user.tag}`);
      }
    } catch (error) {
      console.error(`[ERROR] Błąd podczas wykonywania komendy opinia: ${error.message}`);
      console.error(error.stack);
      const errorEmbed = new EmbedBuilder()
        .setTitle('❌ Błąd Systemu Opinii')
        .setDescription('Wystąpił błąd podczas przetwarzania opinii. Sprawdź logi serwera lub uprawnienia do pliku opinions.json.')
        .setColor(client.config.errorColor || '#FF0000')
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL())
        .setFooter({ text: `System opinii | ${client.user.username}`, iconURL: client.user.avatarURL() });

      try {
        if (interaction.deferred) {
          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        } else {
          await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        }
      } catch (replyError) {
        console.error(`[ERROR] Błąd podczas wysyłania odpowiedzi błędu: ${replyError.message}`);
      }
    }
  },
};