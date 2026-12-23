const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const welcomeCode = `
      // Welcome System
      try {
        const WELCOME_CHANNEL_ID = "1435153705157787732";
        const welcomeChannel = await member.guild.channels.fetch(WELCOME_CHANNEL_ID);
        if (welcomeChannel && welcomeChannel.isTextBased()) {
          const welcomeEmbed = new EmbedBuilder()
            .setColor("#732B78")
            .setDescription(\`** <:emoji_1:1473569796523036837> Thanks for joining The official Discord server of** *👑 Kingdom of powers* <@\${member.id}>  ** You can introduce yourself In front of the Other members Here <#1435153705497264204> **, **And Read the Rules To Get started here: <#1435153705157787734> **.\`)
            .setFooter({ text: "KOP official", iconURL: client?.user?.displayAvatarURL() || undefined })
            .setTimestamp();
          
          await welcomeChannel.send({ embeds: [welcomeEmbed] });
        }
      } catch (err) {
        console.error("Error sending welcome message:", err);
      }
`;

code = code.replace(/console\.error\("Error handling member join:", err\);\n      \}\n    \}\);/, 
  'console.error("Error handling member join:", err);\n      }\n' + welcomeCode + '\n    });'
);

fs.writeFileSync('server.ts', code);
console.log("Patched GuildMemberAdd.");
