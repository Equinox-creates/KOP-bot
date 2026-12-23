const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const defaultModulesRegex = /const defaultModules = \{([\s\S]*?)    honeypot: \{/m;
code = code.replace(defaultModulesRegex, (match, p1) => {
    return "const defaultModules = {" + p1 + `    member_joined_log: {
      channelId: "LOG_CHANNEL_ID",
      content: "",
      title: "Member Joined",
      description: "**{{user.tag}}** joined the server!",
      color: "#0099FF",
      imageUrl: "",
      thumbnailUrl: "{{user.avatar}}",
      footerText: "",
      footerIcon: "",
      buttonLabel: ""
    },
    member_left_log: {
      channelId: "LOG_CHANNEL_ID",
      content: "",
      title: "Member Left",
      description: "**{{user.tag}}** left the server.",
      color: "#FF0000",
      imageUrl: "",
      thumbnailUrl: "{{user.avatar}}",
      footerText: "",
      footerIcon: "",
      buttonLabel: ""
    },
    honeypot: {`;
});

// Update Member Joined Log code
const joinedLogCode = /const channel = await member\.guild\.channels\.fetch\(LOG_CHANNEL_ID\);\s*if \(\!channel \|\| \!channel\.isTextBased\(\)\) return;\s*await client\.user\?\.fetch\(\);\s*const embed = new EmbedBuilder\(\)\s*\.setTitle\("Member Joined"\)\s*\.setColor\(0x0099FF\) \/\/ Blue\s*\.setThumbnail\(member\.user\.displayAvatarURL\(\{ size: 256 \}\)\)\s*\.setDescription\(`\*\*.*?\*\* joined the server!`\)\s*\.addFields\(\s*\{ name: "Account Created", value: `<t:\$\{Math\.floor\(member\.user\.createdTimestamp \/ 1000\)\}:R>`, inline: true \},\s*\{ name: "Member Count", value: `\$\{member\.guild\.memberCount\}`, inline: true \}\s*\);/m;

const replacementJoined = `const config = getModulesConfig().member_joined_log;
        const channelId = config.channelId && config.channelId !== "LOG_CHANNEL_ID" ? config.channelId : LOG_CHANNEL_ID;
        const channel = await member.guild.channels.fetch(channelId).catch(() => null);
        if (!channel || !channel.isTextBased()) return;
        await client.user?.fetch();
        const embed = new EmbedBuilder()
          .setTitle(config.title || "Member Joined")
          .setColor(config.color as any || 0x0099FF)
          .setDescription((config.description || "**{{user.tag}}** joined the server!").replace('{{user.tag}}', member.user.tag))
          .addFields(
            { name: "Account Created", value: \`<t:\${Math.floor(member.user.createdTimestamp / 1000)}:R>\`, inline: true },
            { name: "Member Count", value: \`\${member.guild.memberCount}\`, inline: true }
          );
          
        if (config.thumbnailUrl === "{{user.avatar}}") {
            embed.setThumbnail(member.user.displayAvatarURL({ size: 256 }));
        } else if (config.thumbnailUrl) {
            embed.setThumbnail(config.thumbnailUrl);
        }
        if (config.imageUrl) embed.setImage(config.imageUrl);
        if (config.footerText) embed.setFooter({ text: config.footerText, iconURL: config.footerIcon || undefined });
`;

code = code.replace(joinedLogCode, replacementJoined);

// Update Member Left Log code
const leftLogCode = /const channel = await member\.guild\.channels\.fetch\(LOG_CHANNEL_ID\);\s*if \(\!channel \|\| \!channel\.isTextBased\(\)\) return;\s*await client\.user\?\.fetch\(\);\s*const embed = new EmbedBuilder\(\)\s*\.setTitle\("Member Left"\)\s*\.setColor\(0xFF0000\) \/\/ Red\s*\.setThumbnail\(member\.user\.displayAvatarURL\(\{ size: 256 \}\)\)\s*\.setDescription\(`\*\*.*?\*\* left the server.`\)\s*\.addFields\(\s*\{ name: "Joined Server At", value: member\.joinedTimestamp \? `<t:\$\{Math\.floor\(member\.joinedTimestamp \/ 1000\)\}:R>` : "Unknown", inline: true \},\s*\{ name: "Roles", value: member\.roles\.cache\.size > 1 \? member\.roles\.cache\.filter\(r => r\.name !== '@everyone'\)\.map\(r => r\.name\)\.join\(', '\) : "None", inline: true \}\s*\);/m;

const replacementLeft = `const config = getModulesConfig().member_left_log;
        const channelId = config.channelId && config.channelId !== "LOG_CHANNEL_ID" ? config.channelId : LOG_CHANNEL_ID;
        const channel = await member.guild.channels.fetch(channelId).catch(() => null);
        if (!channel || !channel.isTextBased()) return;
        await client.user?.fetch();
        const embed = new EmbedBuilder()
          .setTitle(config.title || "Member Left")
          .setColor(config.color as any || 0xFF0000)
          .setDescription((config.description || "**{{user.tag}}** left the server.").replace('{{user.tag}}', member.user.tag))
          .addFields(
            { name: "Joined Server At", value: member.joinedTimestamp ? \`<t:\${Math.floor(member.joinedTimestamp / 1000)}:R>\` : "Unknown", inline: true },
            { name: "Roles", value: member.roles.cache.size > 1 ? member.roles.cache.filter(r => r.name !== '@everyone').map(r => r.name).join(', ') : "None", inline: true }
          );
          
        if (config.thumbnailUrl === "{{user.avatar}}") {
            embed.setThumbnail(member.user.displayAvatarURL({ size: 256 }));
        } else if (config.thumbnailUrl) {
            embed.setThumbnail(config.thumbnailUrl);
        }
        if (config.imageUrl) embed.setImage(config.imageUrl);
        if (config.footerText) embed.setFooter({ text: config.footerText, iconURL: config.footerIcon || undefined });
`;

code = code.replace(leftLogCode, replacementLeft);

fs.writeFileSync('server.ts', code);
