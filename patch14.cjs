const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const handleSlashCode = `
      if (interaction.isChatInputCommand() && interaction.commandName === 'problem-solved') {
        const member = interaction.member;
        if (!member || typeof member.permissions === 'string') return;
        
        // Only allow admins or users with manage messages (moderators)
        if (!member.permissions.has(PermissionsBitField.Flags.Administrator) && !member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
           await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
           return;
        }
        
        const channel = interaction.channel;
        if (!channel || channel.type !== ChannelType.GuildText || !channel.name.startsWith('ticket-')) {
           await interaction.reply({ content: 'This command can only be used in a ticket channel.', ephemeral: true });
           return;
        }
        
        await interaction.reply({ content: 'Closing ticket in 3 seconds...' });
        setTimeout(async () => {
          try {
            await channel.delete('Ticket closed by moderator.');
          } catch (err) {
            console.error('Failed to delete ticket channel:', err);
          }
        }, 3000);
        return;
      }
`;

code = code.replace(/if \(interaction\.isChatInputCommand\(\) && interaction\.commandName === 'test-welcome'\) \{/, handleSlashCode + '\n      if (interaction.isChatInputCommand() && interaction.commandName === \'test-welcome\') {');
fs.writeFileSync('server.ts', code);
console.log("Patched slash command handling.");
