const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs').promises;
const path = require('path');
const config = require('./config.json');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});
client.commands = new Collection();
client.config = config;

async function loadCommands() {
  const commandFiles = (await fs.readdir(path.join(__dirname, 'commands'))).filter(file => file.endsWith('.js'));
  for (const file of commandFiles) {
    const command = require(path.join(__dirname, 'commands', file));
    client.commands.set(command.data.name, command);
    console.log(`[INFO] Załadowano komendę: ${command.data.name}`);
  }
}

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) {
    console.error(`[ERROR] Nie znaleziono komendy ${interaction.commandName}`);
    return;
  }

  try {
    await command.execute(interaction, client);
  } catch (error) {
    console.error(`[ERROR] Błąd podczas wykonywania komendy ${interaction.commandName}: ${error.message}`);
    console.error(error.stack);
    const errorEmbed = {
      color: client.config.errorColor || '#FF0000',
      title: '❌ Błąd',
      description: 'Wystąpił błąd podczas wykonywania komendy.',
      timestamp: new Date().toISOString(),
    };
    if (interaction.replied || interaction.deferred) {
      await interaction.editReply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
    } else {
      await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
    }
  }
});

client.login(config.token).then(async () => {
  console.log(`[INFO] Zalogowano jako ${client.user.tag}`);
  await loadCommands();
}).catch(error => {
  console.error(`[ERROR] Błąd podczas logowania bota: ${error.message}`);
});