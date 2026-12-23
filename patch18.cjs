const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /await \(verifyChannel as any\)\.permissionOverwrites\.edit\(guild\.id, \{\s+SendMessages: false,\s+ViewChannel: true,\s+ReadMessageHistory: true\s+\}\);/,
  `await (verifyChannel as any).permissionOverwrites.edit(guild.id, {
            SendMessages: false,
            ViewChannel: true,
            ReadMessageHistory: true,
            CreatePublicThreads: false,
            CreatePrivateThreads: false,
            AddReactions: false
          });`
);

fs.writeFileSync('server.ts', code);
console.log("Patched verification channel permissions.");
