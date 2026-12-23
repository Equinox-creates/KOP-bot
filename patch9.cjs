const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// 1. Change ButtonStyle.Primary to ButtonStyle.Success for Start Verification and Send Request
code = code.replace(/.setLabel\('Send Request !'\)\s*\n\s*\.setStyle\(ButtonStyle\.Primary\)/g, ".setLabel('Send Request !')\n                  .setStyle(ButtonStyle.Success)");
code = code.replace(/.setLabel\('Start Verification 🔍'\)\s*\n\s*\.setStyle\(ButtonStyle\.Primary\)/g, ".setLabel('Start Verification 🔍')\n                  .setStyle(ButtonStyle.Success)");
code = code.replace(/.setLabel\('Enter CAPTCHA'\)\s*\n\s*\.setStyle\(ButtonStyle\.Primary\)/g, ".setLabel('Enter CAPTCHA')\n              .setStyle(ButtonStyle.Success)");

// 2. Change Image to use banner or avatar
code = code.replace(/\.setImage\(client\.user\?\.bannerURL\(\{ size: 1024, extension: 'png' \}\) \?\? null\)/g, ".setImage(client.user?.bannerURL({ size: 1024, extension: 'png' }) || client.user?.displayAvatarURL({ size: 1024, extension: 'png' }) || null)");

// 3. Update the keep-alive trick to use EXTERNAL urls
const oldKeepAlive = `  // Self-ping to keep the server alive
  setInterval(() => {
    try {
      fetch(\`http://localhost:\${PORT}/api/keepalive\`).catch(() => {});
    } catch (e) {}
  }, 3 * 60 * 1000); // 3 minutes`;

const newKeepAlive = `  // Clever trick: Self-ping external Cloud Run URLs to prevent the container from sleeping
  setInterval(() => {
    const urls = [
      "https://ais-dev-ttr76jnde2wfr3h52yj3qj-532949987714.asia-southeast1.run.app/api/keepalive",
      "https://ais-pre-ttr76jnde2wfr3h52yj3qj-532949987714.asia-southeast1.run.app/api/keepalive",
      \`http://localhost:\${PORT}/api/keepalive\`
    ];
    urls.forEach(url => {
      try {
        fetch(url).catch(() => {});
      } catch (e) {}
    });
  }, 2 * 60 * 1000); // 2 minutes`;

code = code.replace(oldKeepAlive, newKeepAlive);

fs.writeFileSync('server.ts', code);
console.log("Patched buttons, images, and keepalive.");
