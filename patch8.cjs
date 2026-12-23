const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const keepAliveCode = `
  // Self-ping to keep the server alive
  setInterval(() => {
    try {
      fetch(\`http://localhost:\${PORT}/api/keepalive\`).catch(() => {});
    } catch (e) {}
  }, 3 * 60 * 1000); // 3 minutes
`;

if (!code.includes('Self-ping to keep the server alive')) {
  code = code.replace(/app\.listen\(PORT, "0\.0\.0\.0", \(\) => \{/, keepAliveCode + '\n  app.listen(PORT, "0.0.0.0", () => {');
  fs.writeFileSync('server.ts', code);
  console.log("Added self-ping keepalive trick.");
} else {
  console.log("Keepalive trick already exists.");
}
