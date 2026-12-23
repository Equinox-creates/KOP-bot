const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const helpTriggerCode = `
  app.get("/api/trigger-help", async (req, res) => {
    try {
      const helpChannelId = "1435153705874755648";
      const helpChannel = await client.channels.fetch(helpChannelId).catch(() => null);
      if (helpChannel && helpChannel.isTextBased()) {
        await client.user?.fetch();
        const embed = new EmbedBuilder()
          .setDescription("Get help From The Server Modaretor , Admins\\n\\n⚠️ Note: Create a Help ticket only for Emergency Purpose, Do not Smap Here")
          .setColor("#2b2d31")
          .setFooter({ text: "KOP official • Modaretion Forms", iconURL: client.user?.displayAvatarURL() || undefined });
        const row = new ActionRowBuilder()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('create_help_ticket')
              .setLabel('📃 Create Ticket')
              .setStyle(ButtonStyle.Secondary)
          );
        // @ts-ignore
        await helpChannel.send({ content: "** Get Help **", embeds: [embed], components: [row] });
        res.json({ success: true, message: "Help embed sent!" });
      } else {
        res.status(400).json({ error: "Could not find help channel." });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });
`;

code = code.replace(/app\.get\("\/api\/trigger-production", async \(req, res\) => \{/, helpTriggerCode + '\n  app.get("/api/trigger-production", async (req, res) => {');
fs.writeFileSync('server.ts', code);
console.log("Patched trigger-help.");
