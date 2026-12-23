const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Update defaultModules
const newDefaultModulesStr = `  const defaultModules = {
    verification: {
      channelId: "1471572852900892787",
      content: "",
      title: "Are You a Human?",
      description: "Go through our This small security Wall and Discover our KOP official Discord server.",
      color: "#0099FF",
      imageUrl: "",
      thumbnailUrl: "",
      footerText: "KOP • Security CTRL",
      footerIcon: "",
      buttonLabel: "Start Verification 🔍"
    },
    help: {
      channelId: "1435153705874755648",
      content: "** Get Help **",
      title: "",
      description: "Get help From The Server Modaretor , Admins\\n\\n⚠️ Note: Create a Help ticket only for Emergency Purpose, Do not Smap Here",
      color: "#2b2d31",
      imageUrl: "",
      thumbnailUrl: "",
      footerText: "KOP official • Modaretion Forms",
      footerIcon: "",
      buttonLabel: "📃 Create Ticket"
    },
    production: {
      channelId: "1435153705497264199",
      content: "",
      title: "Join the Production Team of **KOP** !",
      description: "Send A Request for Joining the Production Teame By clicking on the Send Request Button Billow -",
      color: "#732B78",
      imageUrl: "banner",
      thumbnailUrl: "",
      footerText: "KOP • Create request",
      footerIcon: "",
      buttonLabel: "Send Request !"
    }
  };`;

code = code.replace(/const defaultModules = \{[\s\S]*?\n  \};\n/m, newDefaultModulesStr + '\n');


// Update /api/send_verification
const sendVerificationCode = `  app.post("/api/send_verification", async (req, res) => {
    if (!client || !client.isReady()) {
      return res.status(400).json({ error: "Bot is not online yet." });
    }
    try {
      const config = getModulesConfig().verification;
      const verifyChannelId = config.channelId || "1471572852900892787";
      const channel = await client.channels.fetch(verifyChannelId).catch(() => null);
      
      if (channel && channel.isTextBased()) {
        await client.user?.fetch();
        const embed = new EmbedBuilder()
          .setColor(config.color as any)
          .setFooter({ 
             text: config.footerText || "KOP • Security CTRL", 
             iconURL: config.footerIcon || client.user?.displayAvatarURL() || undefined 
          });
          
        if (config.title) embed.setTitle(config.title);
        if (config.description) embed.setDescription(config.description);
        if (config.imageUrl) embed.setImage(config.imageUrl);
        if (config.thumbnailUrl) embed.setThumbnail(config.thumbnailUrl);

        const row = new ActionRowBuilder<ButtonBuilder>()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('start_verification')
              .setLabel(config.buttonLabel || 'Start Verification 🔍')
              .setStyle(ButtonStyle.Success)
          );

        const payload: any = { embeds: [embed], components: [row] };
        if (config.content) payload.content = config.content;

        // @ts-ignore
        await channel.send(payload);
        res.json({ success: true, message: "Verification embed sent!" });
      } else {
        res.status(400).json({ error: "Could not find verification channel." });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });`;

code = code.replace(/  \/\/ API Route to manually trigger verification embed[\s\S]*?res\.status\(500\)\.json\(\{ error: err\.message \}\);\n    \}\n  \}\);/m, sendVerificationCode);

// Update /api/trigger-help
const triggerHelpCode = `  app.get("/api/trigger-help", async (req, res) => {
    try {
      const config = getModulesConfig().help;
      const helpChannelId = config.channelId || "1435153705874755648";
      const helpChannel = await client.channels.fetch(helpChannelId).catch(() => null);
      if (helpChannel && helpChannel.isTextBased()) {
        await client.user?.fetch();
        const embed = new EmbedBuilder()
          .setColor(config.color as any)
          .setFooter({ 
             text: config.footerText || "KOP official • Modaretion Forms", 
             iconURL: config.footerIcon || client.user?.displayAvatarURL() || undefined 
          });
          
        if (config.title) embed.setTitle(config.title);
        if (config.description) embed.setDescription(config.description);
        if (config.imageUrl) embed.setImage(config.imageUrl);
        if (config.thumbnailUrl) embed.setThumbnail(config.thumbnailUrl);

        const row = new ActionRowBuilder()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('create_help_ticket')
              .setLabel(config.buttonLabel || "📃 Create Ticket")
              .setStyle(ButtonStyle.Secondary)
          );
          
        const payload: any = { embeds: [embed], components: [row] };
        if (config.content) payload.content = config.content;

        // @ts-ignore
        await helpChannel.send(payload);
        res.json({ success: true, message: "Help embed sent!" });
      } else {
        res.status(400).json({ error: "Could not find help channel." });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });`;

code = code.replace(/  app\.get\("\/api\/trigger-help", async \(req, res\) => \{[\s\S]*?res\.status\(500\)\.json\(\{ error: err\.message \}\);\n    \}\n  \}\);/m, triggerHelpCode);


// Update /api/trigger-production
const triggerProductionCode = `  app.get("/api/trigger-production", async (req, res) => {
    try {
      const config = getModulesConfig().production;
      const prodChannelId = config.channelId || "1435153705497264199";
      const prodChannel = await client.channels.fetch(prodChannelId).catch(() => null);
      if (prodChannel && prodChannel.isTextBased()) {
        await client.user?.fetch();
        const embed = new EmbedBuilder()
          .setColor(config.color as any)
          .setFooter({ 
             text: config.footerText || "KOP • Create request", 
             iconURL: config.footerIcon || client.user?.displayAvatarURL() || undefined 
          });
          
        if (config.title) embed.setTitle(config.title);
        if (config.description) embed.setDescription(config.description);
        if (config.thumbnailUrl) embed.setThumbnail(config.thumbnailUrl);
        
        let resolvedImageUrl = config.imageUrl;
        if (resolvedImageUrl === "banner") {
            resolvedImageUrl = client.user?.bannerURL({ size: 1024, extension: 'png' }) || client.user?.displayAvatarURL({ size: 1024, extension: 'png' }) || null;
        }
        if (resolvedImageUrl) embed.setImage(resolvedImageUrl);

        const row = new ActionRowBuilder()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('start_production_application')
              .setLabel(config.buttonLabel || 'Send Request !')
              .setStyle(ButtonStyle.Success)
          );
          
        const payload: any = { embeds: [embed], components: [row] };
        if (config.content) payload.content = config.content;

        // @ts-ignore
        await prodChannel.send(payload);
        res.json({ success: true, message: "Production embed sent!" });
      } else {
        res.status(400).json({ error: "Could not find production channel." });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });`;

code = code.replace(/  app\.get\("\/api\/trigger-production", async \(req, res\) => \{[\s\S]*?res\.status\(500\)\.json\(\{ error: err\.message \}\);\n    \}\n  \}\);/m, triggerProductionCode);

fs.writeFileSync('server.ts', code);
