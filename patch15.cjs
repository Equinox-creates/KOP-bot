const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /let category = guild\.channels\.cache\.find\(c => c\.type === ChannelType\.GuildCategory && \(c\.name\.toLowerCase\(\)\.includes\('help'\) \|\| c\.name\.toLowerCase\(\)\.includes\('ticket'\)\)\);/,
  "let category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && (c.name.toLowerCase().includes('help , ticket') || c.name.toLowerCase().includes('help, ticket') || (c.name.toLowerCase().includes('help') && c.name.toLowerCase().includes('ticket'))));\n        if (!category) category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.toLowerCase().includes('help'));"
);

fs.writeFileSync('server.ts', code);
console.log("Patched category search.");
