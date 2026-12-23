const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const defaultModulesRegex = /const defaultModules = \{([\s\S]*?)    welcome: \{/m;
code = code.replace(defaultModulesRegex, (match, p1) => {
    return "const defaultModules = {" + p1 + `    honeypot: {
      channelId: "1473634177403338782",
      content: "",
      title: "🚨 Honeypot Triggered",
      description: "**{{user.tag}}** was banned for messaging in the honeypot channel without the verified role.",
      color: "#FF0000",
      imageUrl: "",
      thumbnailUrl: "{{user.avatar}}",
      footerText: "",
      footerIcon: "",
      buttonLabel: ""
    },
    welcome: {`;
});

// We should replace the Honeypot embed inside server.ts 
const honeypotRegex = /const logChannel = await message\.guild\?\.channels\.fetch\(LOG_CHANNEL_ID\)\.catch\(\(\) => null\);\s*if \(logChannel && logChannel\.isTextBased\(\)\) \{\s*await client\.user\?\.fetch\(\);\s*const embed = new EmbedBuilder\(\)\s*\.setTitle\("🚨 Honeypot Triggered"\)\s*\.setColor\(0xFF0000\)\s*\.setThumbnail\(message\.author\.displayAvatarURL\(\{ size: 256 \}\)\)\s*\.setDescription\(`\*\*.*?\*\* was banned for messaging in the honeypot channel without the verified role.`\)\s*\.addFields\(\s*\{ name: "User", value: message\.author\.tag, inline: true \},\s*\{ name: "User ID", value: message\.author\.id, inline: true \},\s*\{ name: "Attempted Message", value: message\.content \|\| "\[No text content\]", inline: false \}\s*\);/m;

const replacementHoneypot = `const config = getModulesConfig().honeypot;
            const logChannel = await message.guild?.channels.fetch(config.channelId || LOG_CHANNEL_ID).catch(() => null);
            if (logChannel && logChannel.isTextBased()) {
              await client.user?.fetch();
              const embed = new EmbedBuilder()
                .setTitle(config.title || "🚨 Honeypot Triggered")
                .setColor(config.color as any || 0xFF0000)
                .setDescription((config.description || "**{{user.tag}}** was banned...").replace('{{user.tag}}', message.author.tag))
                .addFields(
                  { name: "User", value: message.author.tag, inline: true },
                  { name: "User ID", value: message.author.id, inline: true },
                  { name: "Attempted Message", value: message.content || "[No text content]", inline: false }
                );
              
              if (config.thumbnailUrl === "{{user.avatar}}") {
                embed.setThumbnail(message.author.displayAvatarURL({ size: 256 }));
              } else if (config.thumbnailUrl) {
                embed.setThumbnail(config.thumbnailUrl);
              }
              
              if (config.imageUrl) embed.setImage(config.imageUrl);
              if (config.footerText) embed.setFooter({ text: config.footerText, iconURL: config.footerIcon || undefined });
`;

code = code.replace(honeypotRegex, replacementHoneypot);

fs.writeFileSync('server.ts', code);
