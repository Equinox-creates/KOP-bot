const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(/setImage\(client\.user\?\.bannerURL\(\{ size: 1024, extension: 'png' \}\) \|\| "https:\/\/dummyimage\.com\/1024x300\/732B78\/ffffff\.png&text=KOP\+Production"\)/g, 'setImage(client.user?.bannerURL({ size: 1024, extension: \'png\' }) ?? null)');

// Add client.user.fetch() before the embeds if it's not there
if (!code.includes('await client.user?.fetch();')) {
  code = code.replace(/const embed = new EmbedBuilder\(\)/g, 'await client.user?.fetch();\n            const embed = new EmbedBuilder()');
}

fs.writeFileSync('server.ts', code);
console.log("Patched images.");
