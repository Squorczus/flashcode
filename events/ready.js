module.exports = {
  name: 'ready',
  once: true,
  execute(client) {
    console.log(`Bot ${client.user.tag} jest online!`);
  },
};