module.exports = {
  getCustomEmoji: (client, emojiName, fallback) => {
    try {
      if (!client.config.emojiGuildId) {
        console.warn(`[DEBUG] Brak emojiGuildId w konfiguracji, używam domyślnego emoji: ${fallback}`);
        return fallback;
      }
      const emojiGuild = client.guilds.cache.get(client.config.emojiGuildId);
      if (!emojiGuild) {
        console.warn(`[DEBUG] Nie znaleziono serwera emojiGuildId: ${client.config.emojiGuildId}, używam domyślnego emoji: ${fallback}`);
        return fallback;
      }
      const emoji = emojiGuild.emojis.cache.find(e => e.name === emojiName);
      if (!emoji) {
        console.warn(`[DEBUG] Nie znaleziono emoji ${emojiName} na serwerze ${client.config.emojiGuildId}, używam domyślnego emoji: ${fallback}`);
        return fallback;
      }
      return `<:${emoji.name}:${emoji.id}>`;
    } catch (error) {
      console.error(`[ERROR] Błąd podczas pobierania emoji ${emojiName}: ${error.message}`);
      return fallback;
    }
  },
};