const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const getGuildsEndpoint = `
  app.get("/api/guilds", async (req, res) => {
    try {
      if (!client || !client.isReady()) {
        return res.status(400).json({ error: "Bot is not ready" });
      }
      const guilds = client.guilds.cache.map(g => ({
        id: g.id,
        name: g.name,
        icon: g.iconURL(),
        memberCount: g.memberCount
      }));
      res.json({ success: true, guilds });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/guilds/:id/leave", async (req, res) => {
    try {
      if (!client || !client.isReady()) {
        return res.status(400).json({ error: "Bot is not ready" });
      }
      const guild = client.guilds.cache.get(req.params.id);
      if (guild) {
        await guild.leave();
        res.json({ success: true, message: "Left guild" });
      } else {
        res.status(404).json({ error: "Guild not found" });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });
`;

const insertBefore = /app\.get\("\/api\/status"/;
code = code.replace(insertBefore, getGuildsEndpoint + '\n  app.get("/api/status"');

fs.writeFileSync('server.ts', code);
