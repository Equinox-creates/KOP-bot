const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const roleCode = `
      // Auto-assign role
      try {
        const autoRoleId = "1435153704251560016";
        await member.roles.add(autoRoleId);
      } catch (err) {
        console.error("Error auto-assigning role:", err);
      }
`;

if (!code.includes('const autoRoleId = "1435153704251560016";')) {
  code = code.replace(/client\.on\(Events\.GuildMemberAdd, async \(member\) => \{/, 'client.on(Events.GuildMemberAdd, async (member) => {' + roleCode);
  fs.writeFileSync('server.ts', code);
  console.log("Patched auto-role.");
} else {
  console.log("Auto-role already exists.");
}
