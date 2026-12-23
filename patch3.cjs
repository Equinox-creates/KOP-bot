const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const testCommandCode = `
      // Test Welcome Command
      if (interaction.isChatInputCommand() && interaction.commandName === 'test-welcome') {
        const member = interaction.member;
        if (!member || typeof member.permissions === 'string') return; // Type check fallback
        if (!member.permissions.has(PermissionsBitField.Flags.Administrator)) {
           await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
           return;
        }

        const welcomeEmbed = new EmbedBuilder()
          .setColor("#732B78")
          .setDescription(\`** <:emoji_1:1473569796523036837> Thanks for joining The official Discord server of** *👑 Kingdom of powers* <@\${interaction.user.id}>  ** You can introduce yourself In front of the Other members Here <#1435153705497264204> **, **And Read the Rules To Get started here: <#1435153705157787734> **.\`)
          .setFooter({ text: "KOP official", iconURL: client?.user?.displayAvatarURL() || undefined })
          .setTimestamp();
        
        await interaction.reply({ embeds: [welcomeEmbed] });
        return;
      }
`;

code = code.replace(/client\.on\(Events\.InteractionCreate, async interaction => \{/, 
  'client.on(Events.InteractionCreate, async interaction => {\n' + testCommandCode
);

fs.writeFileSync('server.ts', code);
console.log("Patched InteractionCreate.");
