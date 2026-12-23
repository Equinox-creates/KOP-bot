const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');
code = code.replace(/client\.once\("ready", \(\) => \{/, 'client.once("ready", async () => {');
code = code.replace(/await verifyChannel\.permissionOverwrites\.edit/g, 'await (verifyChannel as any).permissionOverwrites.edit');
fs.writeFileSync('server.ts', code);
console.log("Patched ready event.");
