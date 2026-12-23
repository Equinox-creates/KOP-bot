const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');
code = code.replace(/<button onClick=\{\(\) => \{\n\s*if \("vibrate" in navigator\) \{\n\s*navigator\.vibrate\(\[200\]\);\n\s*\}\n\s*handlePowerToggle\(\);\n\s*\}\}/g, 
  \`<button onClick={() => {
                  try { if (navigator.vibrate) navigator.vibrate([200]); } catch(e){}
                  handlePowerToggle();
                }}\`);
fs.writeFileSync('src/App.tsx', code);
