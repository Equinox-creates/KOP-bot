const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(/if \(\!member\.permissions\.has\(PermissionsBitField\.Flags\.Administrator\)\) \{/, `if (!member.permissions.has(PermissionsBitField.Flags.Administrator) && !member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {`);

fs.writeFileSync('server.ts', code);
console.log("Patched permissions.");
