const { REST, Routes } = require('discord.js');
const fs = require('fs').promises; // Poprawny import fs.promises
const path = require('path');

const config = require('./config.json');
const token = config.token;
const clientId = config.clientId; // Zastąp ID klienta bota
const guildId = config.guildId;

(async () => {
  try {
    const commands = [];
    const commandFiles = (await fs.readdir(path.join(__dirname, 'commands'))).filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
      const command = require(path.join(__dirname, 'commands', file));
      commands.push(command.data.toJSON());
      console.log(`[DEPLOY] Załadowano komendę: ${command.data.name}`);
    }

    const rest = new REST({ version: '10' }).setToken(token);

    console.log(`[DEPLOY] Rozpoczęto odświeżanie ${commands.length} komend aplikacji (/).`);

    await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: [] });
    console.log(`[DEPLOY] Usunięto istniejące komendy w gildii ${guildId}.`);

    const data = await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });

    console.log(`[DEPLOY] Pomyślnie zarejestrowano ${data.length} komend aplikacji (/) dla gildii ${guildId}.`);
  } catch (error) {
    console.error(`[DEPLOY] Błąd podczas rejestracji komend: ${error.message}`);
    console.error(error.stack);
  }
})();