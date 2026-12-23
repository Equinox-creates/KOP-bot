const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const lockCode = `
      // Lock Verification Channel
      try {
        const verifyChannelId = "1471572852900892787";
        const verifyChannel = await client.channels.fetch(verifyChannelId);
        if (verifyChannel && verifyChannel.isTextBased()) {
          const guild = verifyChannel.guild;
          await verifyChannel.permissionOverwrites.edit(guild.id, {
            SendMessages: false,
            ViewChannel: true,
            ReadMessageHistory: true
          });
          console.log("Verification channel locked for @everyone.");
        }
      } catch (err) {
        console.error("Error locking verification channel:", err);
      }
`;

code = code.replace(/setupAuditLogs\(client\!, "1435153706021683244"\);/, 'setupAuditLogs(client!, "1435153706021683244");\n' + lockCode);
fs.writeFileSync('server.ts', code);
console.log("Patched verification lock.");
