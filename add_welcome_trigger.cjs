const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const triggerWelcomeCode = `

  app.get("/api/trigger-welcome", async (req, res) => {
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

// Find where trigger-production ends
const prodTriggerRegex = /app\.get\("\/api\/trigger-production"[\s\S]*?res\.status\(500\)\.json\(\{ error: err\.message \}\);\n    \}\n  \}\);/m;

code = code.replace(prodTriggerRegex, match => match + triggerWelcomeCode);

fs.writeFileSync('server.ts', code);
