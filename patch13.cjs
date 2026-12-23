const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const registerSlashCode = `
      // Register slash command
      client.application?.commands.create({
        name: 'problem-solved',
        description: 'Close the current help ticket',
      }).catch(console.error);
`;

code = code.replace(/setupAuditLogs\(client\!, "1435153706021683244"\);/, 'setupAuditLogs(client!, "1435153706021683244");\n' + registerSlashCode);
fs.writeFileSync('server.ts', code);
console.log("Patched slash command registration.");
