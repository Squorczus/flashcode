const { EmbedBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { getCustomEmoji } = require('../utils/emoji');
module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {

        const emojis = {
      error: getCustomEmoji(client, 'custom_error', '❌'),
      success: getCustomEmoji(client, 'custom_succes', '✅'),
    };

    if (interaction.isCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) {
        console.error(`[ERROR] Nie znaleziono komendy: ${interaction.commandName}`);
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Nieznana Komenda')
          .setDescription('Podana komenda nie istnieje.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System komend | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error(`[ERROR] Błąd podczas wykonywania komendy ${interaction.commandName}: ${error.message}`);
        console.error(error.stack);
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Błąd Wykonywania Komendy')
          .setDescription('Wystąpił błąd podczas wykonywania tej komendy.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System komend | ${client.user.username}`, iconURL: client.user.avatarURL() });

        if (interaction.deferred || interaction.replied) {
          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        } else {
          await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        }
      }
    } else if (interaction.isButton()) {
      if (interaction.customId === 'verify_button') {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const roleId = client.config.verifyRoleId;
        if (!roleId) {
          console.warn(`[DEBUG] Nie ustawiono ID rangi w konfiguracji weryfikacji.`);
          const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Błąd Weryfikacji')
            .setDescription('System weryfikacji nie jest poprawnie skonfigurowany.')
            .setColor(client.config.errorColor || '#FF0000')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System weryfikacji | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          return;
        }

        const role = interaction.guild.roles.cache.get(roleId);
        if (!role) {
          console.warn(`[ERROR] Nie znaleziono rangi o ID: ${roleId}`);
          const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Błąd Weryfikacji')
            .setDescription('Nie znaleziono rangi do nadania.')
            .setColor(client.config.errorColor || '#FF0000')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System weryfikacji | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          return;
        }

        try {
          await interaction.member.roles.add(role);
          console.log(`[DEBUG] Nadano rangę ${role.name} użytkownikowi ${interaction.user.tag}`);
          const successEmbed = new EmbedBuilder()
            .setTitle('✅ Weryfikacja Pomyślna')
            .setDescription(`Pomyślnie nadano rangę **${role.name}**!`)
            .setColor(client.config.successColor || client.config.color || '#00FF00')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System weryfikacji | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [successEmbed], flags: MessageFlags.Ephemeral });
        } catch (error) {
          console.error(`[ERROR] Błąd podczas nadawania rangi użytkownikowi ${interaction.user.tag}: ${error.message}`);
          const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Błąd Weryfikacji')
            .setDescription('Wystąpił błąd podczas nadawania rangi.')
            .setColor(client.config.errorColor || '#FF0000')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System weryfikacji | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        }
      } else if (interaction.customId === 'accept_ticket') {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        // Walidacja kategorii Akceptowane
        const acceptedCategory = interaction.guild.channels.cache.get(client.config.ticketCategoryAccepted);
        if (!acceptedCategory || acceptedCategory.type !== ChannelType.GuildCategory) {
          const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Błąd Przyjmowania Ticketu')
            .setDescription('Kategoria dla zaakceptowanych ticketów (ticketCategoryAccepted) nie jest skonfigurowana lub nie istnieje.')
            .setColor(client.config.errorColor || '#FF0000')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          console.error(`[ERROR] Nie znaleziono kategorii Akceptowane (${client.config.ticketCategoryAccepted || 'null'}) dla ${interaction.user.tag}`);
          return;
        }

        // Sprawdzenie uprawnień bota w kategorii Akceptowane
        const categoryPermissions = acceptedCategory.permissionsFor(client.user);
        if (!categoryPermissions.has(PermissionFlagsBits.ManageChannels)) {
          const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Błąd Przyjmowania Ticketu')
            .setDescription('Bot nie ma uprawnień do zarządzania kanałami w kategorii Akceptowane.')
            .setColor(client.config.errorColor || '#FF0000')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          console.error(`[ERROR] Brak uprawnień ManageChannels w kategorii Akceptowane (${acceptedCategory.id}) dla bota`);
          return;
        }

        // Aktualizacja wiadomości ticketu
        const ticketEmbed = interaction.message.embeds[0];
        const updatedEmbed = EmbedBuilder.from(ticketEmbed)
          .setFields(
            { name: '📍 Status', value: 'Przyjęty', inline: true },
            { name: '👤 Przyjęty przez', value: `<@${interaction.user.id}>`, inline: true },
            { name: '⏰ Czas przyjęcia', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true }
          );

        try {
          // Przeniesienie kanału do kategorii Akceptowane
          await interaction.channel.setParent(client.config.ticketCategoryAccepted);
          await interaction.message.edit({ embeds: [updatedEmbed] });
          const successEmbed = new EmbedBuilder()
            .setTitle('✅ Ticket Przyjęty')
            .setDescription(`Ticket został przyjęty przez <@${interaction.user.id}> i przeniesiony do kategorii Akceptowane.`)
            .setColor(client.config.successColor || client.config.color || '#00FF00')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [successEmbed], flags: MessageFlags.Ephemeral });
          console.log(`[DEBUG] Ticket przyjęty przez ${interaction.user.tag} w kanale ${interaction.channel.name}, przeniesiony do kategorii ${acceptedCategory.name}`);
        } catch (error) {
          const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Błąd Przyjmowania Ticketu')
            .setDescription('Wystąpił błąd podczas przyjmowania ticketu lub przenoszenia do kategorii Akceptowane.')
            .setColor(client.config.errorColor || '#FF0000')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          console.error(`[ERROR] Błąd podczas przyjmowania ticketu przez ${interaction.user.tag}: ${error.message}`);
        }
      } else if (interaction.customId === 'close_ticket') {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        // Walidacja kategorii Zamknięte
        const closedCategory = interaction.guild.channels.cache.get(client.config.ticketCategoryClosed);
        if (!closedCategory || closedCategory.type !== ChannelType.GuildCategory) {
          const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Błąd Zamykania Ticketu')
            .setDescription('Kategoria dla zamkniętych ticketów (ticketCategoryClosed) nie jest skonfigurowana lub nie istnieje.')
            .setColor(client.config.errorColor || '#FF0000')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          console.error(`[ERROR] Nie znaleziono kategorii Zamknięte (${client.config.ticketCategoryClosed || 'null'}) dla ${interaction.user.tag}`);
          return;
        }

        // Sprawdzenie uprawnień bota w kategorii Zamknięte
        const categoryPermissions = closedCategory.permissionsFor(client.user);
        if (!categoryPermissions.has(PermissionFlagsBits.ManageChannels)) {
          const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Błąd Zamykania Ticketu')
            .setDescription('Bot nie ma uprawnień do zarządzania kanałami w kategorii Zamknięte.')
            .setColor(client.config.errorColor || '#FF0000')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          console.error(`[ERROR] Brak uprawnień ManageChannels w kategorii Zamknięte (${closedCategory.id}) dla bota`);
          return;
        }

        // Generowanie transkryptu
        const messages = await interaction.channel.messages.fetch({ limit: 100 });
        let transcript = `Transkrypt ticketu: ${interaction.channel.name}\nUtworzony przez: ${interaction.user.tag}\nData utworzenia: <t:${Math.floor(interaction.channel.createdAt.getTime() / 1000)}:F>\n\n`;
        messages.reverse().forEach(msg => {
          const timestamp = `<t:${Math.floor(msg.createdAt.getTime() / 1000)}:F>`;
          transcript += `[${timestamp}] ${msg.author.tag}: ${msg.content || '(Brak treści)'}\n`;
          if (msg.attachments.size > 0) {
            transcript += `Załączniki: ${msg.attachments.map(a => a.url).join(', ')}\n`;
          }
        });

        const transcriptBuffer = Buffer.from(transcript, 'utf-8');
        const transcriptAttachment = {
          attachment: transcriptBuffer,
          name: `transcript-${interaction.channel.name}.txt`
        };

        // Embed dla transkryptu
        const transcriptEmbed = new EmbedBuilder()
          .setTitle('📜 Transkrypt Ticketu')
          .setDescription(`Transkrypt ticketu **${interaction.channel.name}** został wygenerowany.`)
          .setColor(client.config.successColor || client.config.color || '#00FF00')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .addFields(
            { name: '👤 Utworzony przez', value: `<@${interaction.user.id}>`, inline: true },
            { name: '⏰ Data utworzenia', value: `<t:${Math.floor(interaction.channel.createdAt.getTime() / 1000)}:F>`, inline: true }
          )
          .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

        // Wysłanie transkryptu do adminLogChannelId
        try {
          const adminLogChannel = interaction.guild.channels.cache.get(client.config.adminLogChannelId);
          if (adminLogChannel) {
            await adminLogChannel.send({ embeds: [transcriptEmbed], files: [transcriptAttachment] });
            console.log(`[DEBUG] Wysłano transkrypt ticketu ${interaction.channel.name} do kanału administracyjnego ${adminLogChannel.name}`);
          } else {
            console.warn(`[DEBUG] Nie znaleziono kanału administracyjnego o ID: ${client.config.adminLogChannelId}`);
          }
        } catch (error) {
          console.error(`[ERROR] Błąd podczas wysyłania transkryptu do kanału administracyjnego: ${error.message}`);
        }

        // Wysłanie transkryptu do użytkownika
        try {
          await interaction.user.send({ embeds: [transcriptEmbed], files: [transcriptAttachment] });
          console.log(`[DEBUG] Wysłano transkrypt ticketu ${interaction.channel.name} do użytkownika ${interaction.user.tag}`);
        } catch (error) {
          console.warn(`[DEBUG] Nie udało się wysłać transkryptu do użytkownika ${interaction.user.tag}: ${error.message}`);
        }

        // Przeniesienie kanału do kategorii Zamknięte i usunięcie
        try {
          await interaction.channel.setParent(client.config.ticketCategoryClosed);
          console.log(`[DEBUG] Przeniesiono ticket ${interaction.channel.name} do kategorii Zamknięte przez ${interaction.user.tag}`);
          await interaction.channel.delete();
          console.log(`[DEBUG] Zamknięto i usunięto ticket ${interaction.channel.name} przez ${interaction.user.tag}`);
        } catch (error) {
          const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Błąd Zamykania Ticketu')
            .setDescription('Wystąpił błąd podczas przenoszenia lub zamykania ticketu.')
            .setColor(client.config.errorColor || '#FF0000')
            .setTimestamp()
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

          await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          console.error(`[ERROR] Błąd podczas zamykania ticketu ${interaction.channel.name}: ${error.message}`);
        }
      }
    } else if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_category_select') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      // Sprawdzenie, czy użytkownik ma już ticket
      const existingTicket = interaction.guild.channels.cache.find(
        ch => ch.type === ChannelType.GuildText &&
             (ch.parentId === client.config.ticketCategorySupport ||
              ch.parentId === client.config.ticketCategoryReport ||
              ch.parentId === client.config.ticketCategoryInquiry ||
              ch.parentId === client.config.ticketCategoryOther ||
              ch.parentId === client.config.ticketCategoryAccepted ||
              ch.parentId === client.config.ticketCategoryClosed) &&
             ch.name.startsWith(`ticket-${interaction.user.username.toLowerCase()}`)
      );
      if (existingTicket) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Błąd Systemu Ticketów')
          .setDescription(`Masz już otwarty ticket: <#${existingTicket.id}>`)
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.log(`[DEBUG] Użytkownik ${interaction.user.tag} próbował otworzyć kolejny ticket, istniejący: ${existingTicket.name}`);
        return;
      }

      const categoryMap = {
        support: client.config.ticketCategorySupport,
        report: client.config.ticketCategoryReport,
        inquiry: client.config.ticketCategoryInquiry,
        other: client.config.ticketCategoryOther
      };
      const categoryId = categoryMap[interaction.values[0]];

      if (!categoryId) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Błąd Systemu Ticketów')
          .setDescription('Wybrana kategoria nie jest skonfigurowana.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Nie znaleziono ID kategorii dla ${interaction.values[0]} przez ${interaction.user.tag}`);
        return;
      }

      const category = interaction.guild.channels.cache.get(categoryId);
      if (!category || category.type !== ChannelType.GuildCategory) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Błąd Systemu Ticketów')
          .setDescription('Nie znaleziono kategorii dla ticketów.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Nie znaleziono kategorii o ID: ${categoryId} przez ${interaction.user.tag}`);
        return;
      }

      try {
        const ticketChannel = await interaction.guild.channels.create({
          name: `ticket-${interaction.user.username}-${interaction.values[0]}`,
          type: ChannelType.GuildText,
          parent: categoryId,
          permissionOverwrites: [
            {
              id: interaction.guild.id,
              deny: [PermissionFlagsBits.ViewChannel],
            },
            {
              id: interaction.user.id,
              allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
            },
            {
              id: client.config.ticketCloseRoleId,
              allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
            },
            {
              id: client.user.id,
              allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels],
            }
          ],
        });

        const acceptButton = new ButtonBuilder()
          .setCustomId('accept_ticket')
          .setLabel('Przyjmij')
          .setStyle(ButtonStyle.Success)
          .setEmoji('✅');

        const closeButton = new ButtonBuilder()
          .setCustomId('close_ticket')
          .setLabel('Zamknij')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('❌');

        const row = new ActionRowBuilder().addComponents(acceptButton, closeButton);

        const ticketEmbed = new EmbedBuilder()
          .setTitle('🎫 Nowy Ticket')
          .setDescription(`Witaj <@${interaction.user.id}>! Twój ticket został utworzony w kategorii **${interaction.values[0]}**. Opisz swój problem, a administracja wkrótce Ci pomoże.`)
          .setColor(client.config.successColor || client.config.color || '#00FF00')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .addFields(
            { name: '📍 Status', value: 'Otwarty', inline: true },
            { name: '👤 Przyjęty przez', value: 'Nikt', inline: true },
            { name: '⏰ Czas przyjęcia', value: 'Brak', inline: true }
          )
          .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await ticketChannel.send({ embeds: [ticketEmbed], components: [row] });

        const successEmbed = new EmbedBuilder()
          .setTitle('✅ Ticket Utworzony')
          .setDescription(`Twój ticket został utworzony: <#${ticketChannel.id}>`)
          .setColor(client.config.successColor || client.config.color || '#00FF00')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [successEmbed], flags: MessageFlags.Ephemeral });
        console.log(`[DEBUG] Utworzono ticket dla ${interaction.user.tag}: ${ticketChannel.name} w kategorii ${interaction.values[0]}`);
      } catch (error) {
        const errorEmbed = new EmbedBuilder()
          .setTitle('❌ Błąd Systemu Ticketów')
          .setDescription('Wystąpił błąd podczas tworzenia ticketu.')
          .setColor(client.config.errorColor || '#FF0000')
          .setTimestamp()
          .setThumbnail(interaction.guild.iconURL())
          .setFooter({ text: `System ticketów | ${client.user.username}`, iconURL: client.user.avatarURL() });

        await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        console.error(`[ERROR] Błąd podczas tworzenia ticketu dla ${interaction.user.tag}: ${error.message}`);
      }
    }
  },
};