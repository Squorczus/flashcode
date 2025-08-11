const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, MessageFlags, ChannelType, PermissionFlagsBits } = require('discord.js');
const fs = require('fs').promises;
const path = require('path');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ustaw-ticket')
    .setDescription('Ustawia system ticketów z rozwijanym menu.')
    .addChannelOption(option =>
      option.setName('kanal')
        .setDescription('Kanał dla wiadomości ticketowej')
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildText))
    .addStringOption(option =>
      option.setName('wiadomosc')
        .setDescription('Wiadomość ticketowa')
        .setRequired(true))
    .addChannelOption(option =>
      option.setName('kategoria-support')
        .setDescription('Kategoria dla ticketów wsparcia')
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildCategory))
    .addChannelOption(option =>
      option.setName('kategoria-report')
        .setDescription('Kategoria dla ticketów zgłoszeń')
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildCategory))
    .addChannelOption(option =>
      option.setName('kategoria-inquiry')
        .setDescription('Kategoria dla ticketów pytań')
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildCategory))
    .addChannelOption(option =>
      option.setName('kategoria-other')
        .setDescription('Kategoria dla innych ticketów')
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildCategory)),
  async execute(interaction, client) {
    try {
      console.log(`[DEBUG] Rozpoczęto wykonywanie komendy ustaw-ticket przez ${interaction.user.tag}`);
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      // Odczyt opcji
      const channel = interaction.options.getChannel('kanal');
      const message = interaction.options.getString('wiadomosc');
      const categorySupport = interaction.options.getChannel('kategoria-support');
      const categoryReport = interaction.options.getChannel('kategoria-report');
      const categoryInquiry = interaction.options.getChannel('kategoria-inquiry');
      const categoryOther = interaction.options.getChannel('kategoria-other');

      console.log(`[DEBUG] Odczytano opcje: ` +
                  `kanał=${channel?.id || 'null'}, ` +
                  `wiadomość="${message || 'null'}", ` +
                  `kategoria-support=${categorySupport?.id || 'null'} (${categorySupport?.name || 'brak nazwy'}), ` +
                  `kategoria-report=${categoryReport?.id || 'null'} (${categoryReport?.name || 'brak nazwy'}), ` +
                  `kategoria-inquiry=${categoryInquiry?.id || 'null'} (${categoryInquiry?.name || 'brak nazwy'}), ` +
                  `kategoria-other=${categoryOther?.id || 'null'} (${categoryOther?.name || 'brak nazwy'})`);

      // Walidacja kanału
      if (!channel || channel.type !== ChannelType.GuildText) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('⚠️ Błąd Konfiguracji Ticketów')
          .setDescription('Wybrany kanał musi być kanałem tekstowym.')
          .setColor(client.config.errorColor)
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Nieprawidłowy kanał (${channel?.id || 'null'}) wybrany przez ${interaction.user.tag}`);
        return;
      }

      // Walidacja kategorii z opcji
      const categories = [categorySupport, categoryReport, categoryInquiry, categoryOther];
      const categoryNames = ['Zamowienie', 'Zgloszenie', 'Pytanie', 'Inne'];
      for (let i = 0; i < categories.length; i++) {
        if (!categories[i] || categories[i].type !== ChannelType.GuildCategory) {
          const errorEmbed = new EmbedBuilder()
            .setTitle('⚠️ Błąd Konfiguracji Ticketów')
            .setDescription(`Wybrana kategoria ${categoryNames[i]} nie jest kategorią. Wybierz prawidłową kategorię.`)
            .setColor(client.config.errorColor)
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL());

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          console.error(`[ERROR] Nieprawidłowa kategoria ${categoryNames[i]} (${categories[i]?.id || 'null'}) wybrana przez ${interaction.user.tag}`);
          return;
        }
      }

      // Walidacja kategorii Akceptowane i Zamknięte z config.json
      const acceptedCategory = interaction.guild.channels.cache.get(client.config.ticketCategoryAccepted);
      const closedCategory = interaction.guild.channels.cache.get(client.config.ticketCategoryClosed);
      if (!acceptedCategory || acceptedCategory.type !== ChannelType.GuildCategory) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('⚠️ Błąd Konfiguracji Ticketów')
          .setDescription('Kategoria Akceptowane (ticketCategoryAccepted) w config.json nie jest skonfigurowana lub nie istnieje.')
          .setColor(client.config.errorColor)
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Nieprawidłowa kategoria Akceptowane (${client.config.ticketCategoryAccepted || 'null'}) w config.json`);
        return;
      }
      if (!closedCategory || closedCategory.type !== ChannelType.GuildCategory) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('⚠️ Błąd Konfiguracji Ticketów')
          .setDescription('Kategoria Zamknięte (ticketCategoryClosed) w config.json nie jest skonfigurowana lub nie istnieje.')
          .setColor(client.config.errorColor)
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Nieprawidłowa kategoria Zamknięte (${client.config.ticketCategoryClosed || 'null'}) w config.json`);
        return;
      }

      // Walidacja roli ticketCloseRoleId
      const ticketCloseRole = interaction.guild.roles.cache.get(client.config.ticketCloseRoleId);
      if (!ticketCloseRole) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('⚠️ Błąd Konfiguracji Ticketów')
          .setDescription('Rola do zamykania ticketów (ticketCloseRoleId) nie istnieje. Skonfiguruj prawidłową rolę w config.json.')
          .setColor(client.config.errorColor)
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Nie znaleziono roli ticketCloseRoleId (${client.config.ticketCloseRoleId}) przez ${interaction.user.tag}`);
        return;
      }

      // Sprawdzenie uprawnień bota w kanale
      const botPermissions = channel.permissionsFor(client.user);
      if (!botPermissions.has([PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.ViewChannel])) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('⚠️ Błąd Konfiguracji Ticketów')
          .setDescription('Bot nie ma uprawnień do wysyłania wiadomości lub embedów w wybranym kanale.')
          .setColor(client.config.errorColor)
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Brak uprawnień bota w kanale ${channel.id} dla ${interaction.user.tag}`);
        return;
      }

      // Sprawdzenie uprawnień bota w kategoriach
      const allCategories = [...categories, acceptedCategory, closedCategory];
      const allCategoryNames = [...categoryNames, 'Akceptowane', 'Zamknięte'];
      for (let i = 0; i < allCategories.length; i++) {
        const categoryPermissions = allCategories[i].permissionsFor(client.user);
        if (!categoryPermissions.has(PermissionFlagsBits.ManageChannels)) {
          const errorEmbed = new EmbedBuilder()
            .setTitle('⚠️ Błąd Konfiguracji Ticketów')
            .setDescription(`Bot nie ma uprawnień do zarządzania kanałami w kategorii ${allCategoryNames[i]}.`)
            .setColor(client.config.errorColor)
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL());

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          console.error(`[ERROR] Brak uprawnień ManageChannels w kategorii ${allCategories[i].id} (${allCategoryNames[i]}) dla bota`);
          return;
        }
      }

      // Sprawdzenie ogólnych uprawnień bota
      if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ManageChannels)) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('⚠️ Błąd Konfiguracji Ticketów')
          .setDescription('Bot nie ma uprawnień do zarządzania kanałami na serwerze.')
          .setColor(client.config.errorColor)
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Brak uprawnień ManageChannels dla bota na serwerze ${interaction.guild.id}`);
        return;
      }

      // Usuwanie poprzedniej wiadomości ticketowej
      if (client.config.ticketMessageId) {
        try {
          const prevChannel = interaction.guild.channels.cache.get(client.config.ticketChannel);
          if (prevChannel) {
            const prevMessage = await prevChannel.messages.fetch(client.config.ticketMessageId).catch(() => null);
            if (prevMessage) {
              await prevMessage.delete();
              console.log(`[DEBUG] Usunięto poprzednią wiadomość ticketową (ID: ${client.config.ticketMessageId}) z kanału ${prevChannel.id}`);
            }
          }
        } catch (error) {
          console.warn(`[DEBUG] Nie udało się usunąć poprzedniej wiadomości ticketowej: ${error.message}`);
        }
      }

      // Tworzenie menu rozwijanego
      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('ticket_category_select')
        .setPlaceholder('Wybierz kategorię ticketu')
        .addOptions(
          new StringSelectMenuOptionBuilder()
            .setLabel('')
            .setValue('support')
            .setDescription('Pomoc techniczna lub pytania ogólne')
            .setEmoji('🛠️'),
          new StringSelectMenuOptionBuilder()
            .setLabel('Zgłoszenie')
            .setValue('report')
            .setDescription('Zgłoś problem lub naruszenie')
            .setEmoji('🚨'),
          new StringSelectMenuOptionBuilder()
            .setLabel('Pytanie')
            .setValue('inquiry')
            .setDescription('Zadaj pytanie administracji')
            .setEmoji('❓'),
          new StringSelectMenuOptionBuilder()
            .setLabel('Inne')
            .setValue('other')
            .setDescription('Inne sprawy')
            .setEmoji('📌')
        );

      const row = new ActionRowBuilder().addComponents(selectMenu);

      // Tworzenie wiadomości ticketowej
      const embed = new EmbedBuilder()
        .setTitle(client.config.ticketTitle || '🎫 System Ticketów')
        .setDescription(message)
        .setColor(client.config.color)
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL());

      // Wysłanie wiadomości ticketowej z menu
      const sentMessage = await channel.send({ embeds: [embed], components: [row] });
      console.log(`[DEBUG] Wysłano wiadomość ticketową z ID ${sentMessage.id} w kanale ${channel.id}`);

      // Aktualizacja konfiguracji
      client.config.ticketChannel = channel.id;
      client.config.ticketMessage = message;
      client.config.ticketCategorySupport = categorySupport.id;
      client.config.ticketCategoryReport = categoryReport.id;
      client.config.ticketCategoryInquiry = categoryInquiry.id;
      client.config.ticketCategoryOther = categoryOther.id;
      client.config.ticketMessageId = sentMessage.id;

      console.log(`[DEBUG] Zaktualizowano konfigurację w pamięci: ` +
                  `ticketChannel=${channel.id}, ` +
                  `ticketMessage="${message}", ` +
                  `ticketCategorySupport=${categorySupport.id}, ` +
                  `ticketCategoryReport=${categoryReport.id}, ` +
                  `ticketCategoryInquiry=${categoryInquiry.id}, ` +
                  `ticketCategoryOther=${categoryOther.id}, ` +
                  `ticketMessageId=${sentMessage.id}, ` +
                  `ticketCategoryAccepted=${client.config.ticketCategoryAccepted}, ` +
                  `ticketCategoryClosed=${client.config.ticketCategoryClosed}`);

      // Zapis do config.json
      try {
        const configPath = path.join(__dirname, '../config.json');
        const backupPath = path.join(__dirname, '../config.backup.json');
        await fs.copyFile(configPath, backupPath).catch(error => {
          console.warn(`[DEBUG] Nie udało się utworzyć kopii zapasowej config.json: ${error.message}`);
        });
        console.log('[DEBUG] Utworzono kopię zapasową config.json');

        const configData = {
          ...client.config,
          ticketChannel: channel.id,
          ticketMessage: message,
          ticketCategorySupport: categorySupport.id,
          ticketCategoryReport: categoryReport.id,
          ticketCategoryInquiry: categoryInquiry.id,
          ticketCategoryOther: categoryOther.id,
          ticketMessageId: sentMessage.id
        };

        await fs.writeFile(configPath, JSON.stringify(configData, null, 2));
        console.log('[DEBUG] Pomyślnie zapisano config.json');
      } catch (fileError) {
        console.error(`[ERROR] Błąd podczas zapisu config.json: ${fileError.message}`);
        const errorEmbed = new EmbedBuilder()
          .setTitle('⚠️ Błąd Konfiguracji Ticketów')
          .setDescription('Wystąpił błąd podczas zapisywania konfiguracji. Sprawdź uprawnienia do pliku config.json.')
          .setColor(client.config.errorColor)
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL());

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      // Tworzenie embeda sukcesu
      const successEmbed = new EmbedBuilder()
        .setTitle('✅ System Ticketów Ustawiony')
        .setDescription('Pomyślnie ustawiono system ticketów z rozwijanym menu. Kategorie Akceptowane i Zamknięte są skonfigurowane w config.json.')
        .setColor(client.config.successColor)
        .setTimestamp()
        .setThumbnail(interaction.guild.iconURL())
        .addFields(
          { name: '📍 Kanał', value: `<#${channel.id}>`, inline: true },
          { name: '📢 Wiadomość', value: message, inline: true },
          { name: '📂 Wsparcie', value: categorySupport.name || 'Brak nazwy', inline: true },
          { name: '📂 Zgłoszenia', value: categoryReport.name || 'Brak nazwy', inline: true },
          { name: '📂 Pytania', value: categoryInquiry.name || 'Brak nazwy', inline: true },
          { name: '📂 Inne', value: categoryOther.name || 'Brak nazwy', inline: true }
        );

      console.log(`[DEBUG] Przygotowano successEmbed z polami: ${JSON.stringify(successEmbed.toJSON().fields)}`);

      await interaction.editReply({ embeds: [successEmbed], flags: MessageFlags.Ephemeral });
      console.log(`[DEBUG] Wysłano sukces embed dla ${interaction.user.tag}`);
    } catch (error) {
      console.error(`[ERROR] Błąd podczas wykonywania komendy ustaw-ticket: ${error.message}`);
      console.error(error.stack);
      const errorEmbed = new EmbedBuilder()
        .setTitle('⚠️ Błąd Konfiguracji Ticketów')
        .setDescription('Wystąpił błąd podczas ustawiania systemu ticketów.')
        .setColor(client.config.errorColor)
        .setTimestamp()
        .setThumbnail(interaction.guild?.iconURL() || null);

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