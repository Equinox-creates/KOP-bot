const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const readyRegex = /client\.once\("ready", \(\) => \{[\s\S]*?startYouTubeTracker\(client!\);\n    \}\);/;

if (readyRegex.test(code)) {
    code = code.replace(/startYouTubeTracker\(client!\);/, `startYouTubeTracker(client!);
      client?.application?.commands.create({
        name: "test-welcome",
        description: "Test the welcome message (Admin only)"
      }).catch(console.error);`);
    fs.writeFileSync('server.ts', code);
    console.log("Patched ready event.");
} else {
    console.log("Regex not matched.");
}
