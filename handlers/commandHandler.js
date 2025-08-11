const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');

module.exports = (client) => {
  const commandsPath = path.join(__dirname, '../commands');
  const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

  const commands = [];
  for (const file of commandFiles) {
    const command = require(path.join(commandsPath, file));
    client.commands.set(command.data.name, command);
    commands.push(command.data.toJSON());
    console.log(`Załadowano komendę: ${command.data.name}`);
  }

  client.once('ready', async () => {
    const rest = new REST({ version: '10' }).setToken(client.config.token);

    try {
      console.log('Czyszczenie istniejących komend globalnych...');
      await rest.put(Routes.applicationCommands(client.user.id), { body: [] });
      console.log('Wyczyszczono istniejące komendy globalne.');

      console.log('Rejestracja nowych komend globalnych...');
      await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
      console.log('Pomyślnie zarejestrowano komendy globalne.');

      const guildId = client.config.guildId; 

    } catch (error) {
    }
  });
};