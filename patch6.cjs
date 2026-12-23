const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const triggerCode = `
  app.get("/api/trigger-production", async (req, res) => {
    try {
      const prodChannelId = "1435153705497264199";
      const prodChannel = await client.channels.fetch(prodChannelId).catch(() => null);
      if (prodChannel && prodChannel.isTextBased()) {
        const embed = new EmbedBuilder()
          .setTitle("Join the Production Team of **KOP** !")
          .setDescription("Send A Request for Joining the Production Teame By clicking on the Send Request Button Billow -")
          .setColor("#732B78")
          .setImage(client.user?.bannerURL({ size: 1024, extension: 'png' }) || "https://dummyimage.com/1024x300/732B78/ffffff.png&text=KOP+Production")
          .setFooter({ text: "KOP • Create request", iconURL: client.user?.displayAvatarURL() || undefined });
        const row = new ActionRowBuilder()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('start_production_application')
              .setLabel('Send Request !')
              .setStyle(ButtonStyle.Primary)
          );
        // @ts-ignore
        await prodChannel.send({ embeds: [embed], components: [row] });
        res.json({ success: true, message: "Production embed sent!" });
      } else {
        res.status(400).json({ error: "Could not find production channel." });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });
`;

code = code.replace(/\/\/ --- Vite Middleware for Development ---/, triggerCode + '\n  // --- Vite Middleware for Development ---');

fs.writeFileSync('server.ts', code);
console.log("Patched server for trigger.");
