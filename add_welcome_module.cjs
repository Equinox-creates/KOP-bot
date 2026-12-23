const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const defaultModulesRegex = /const defaultModules = \{([\s\S]*?)    production: \{/m;
code = code.replace(defaultModulesRegex, (match, p1) => {
    return "const defaultModules = {" + p1 + `    welcome: {
      channelId: "1435153705157787732",
      content: "",
      title: "",
      description: "** <:emoji_1:1473569796523036837> Thanks for joining The official Discord server of** *👑 Kingdom of powers* <@{{user.id}}>  ** You can introduce yourself In front of the Other members Here <#1435153705497264204> **, **And Read the Rules To Get started here: <#1435153705157787734> **.",
      color: "#732B78",
      imageUrl: "",
      thumbnailUrl: "",
      footerText: "KOP official",
      footerIcon: "",
      buttonLabel: ""
    },
    production: {`;
});

const memberJoinedCode = /const WELCOME_CHANNEL_ID = "1435153705157787732";[\s\S]*?await welcomeChannel\.send\(\{ embeds: \[welcomeEmbed\] \}\);\n        \}/;

const replacementMemberJoined = `const config = getModulesConfig().welcome;
        const WELCOME_CHANNEL_ID = config.channelId || "1435153705157787732";
        const welcomeChannel = await member.guild.channels.fetch(WELCOME_CHANNEL_ID);
        if (welcomeChannel && welcomeChannel.isTextBased()) {
          const welcomeEmbed = new EmbedBuilder()
            .setColor(config.color as any)
            .setFooter({ text: config.footerText || "KOP official", iconURL: config.footerIcon || client?.user?.displayAvatarURL() || undefined })
            .setTimestamp();
            
          if (config.title) welcomeEmbed.setTitle(config.title);
          if (config.description) welcomeEmbed.setDescription(config.description.replace('<@{{user.id}}>', \`<@\${member.id}>\`));
          if (config.imageUrl) welcomeEmbed.setImage(config.imageUrl);
          if (config.thumbnailUrl) welcomeEmbed.setThumbnail(config.thumbnailUrl);

          const payload: any = { embeds: [welcomeEmbed] };
          if (config.content) payload.content = config.content.replace('<@{{user.id}}>', \`<@\${member.id}>\`);

          await welcomeChannel.send(payload);
        }`;

code = code.replace(memberJoinedCode, replacementMemberJoined);

const triggerWelcomeCode = `  app.get("/api/trigger-welcome", async (req, res) => {
    try {
      const config = getModulesConfig().welcome;
      const channelId = config.channelId || "1435153705157787732";
      const channel = await client.channels.fetch(channelId).catch(() => null);
      if (channel && channel.isTextBased()) {
        await client.user?.fetch();
        const embed = new EmbedBuilder()
          .setColor(config.color as any)
          .setFooter({ 
             text: config.footerText || "KOP official", 
             iconURL: config.footerIcon || client.user?.displayAvatarURL() || undefined 
          })
          .setTimestamp();
          
        if (config.title) embed.setTitle(config.title);
        if (config.description) embed.setDescription(config.description.replace('<@{{user.id}}>', '<@123456789>'));
        if (config.imageUrl) embed.setImage(config.imageUrl);
        if (config.thumbnailUrl) embed.setThumbnail(config.thumbnailUrl);

        const payload: any = { embeds: [embed] };
        if (config.content) payload.content = config.content.replace('<@{{user.id}}>', '<@123456789>');

        await channel.send(payload);
        res.json({ success: true, message: "Welcome embed sent!" });
      } else {
        res.status(400).json({ error: "Could not find welcome channel." });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });`;

let count = 0;
code = code.replace(/res\.status\(500\)\.json\(\{ error: err\.message \}\);\n    \}\n  \}\);/g, (match, offset, string) => {
    if (string.substring(offset - 200, offset).includes('/api/trigger-production')) {
        return match + '\n\n' + triggerWelcomeCode;
    }
    return match;
});

fs.writeFileSync('server.ts', code);
