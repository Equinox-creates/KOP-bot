const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Replace the specific "Add to Server" link with a button that opens the modal
const oldLinkStr = `{data?.bot ? (
                    <a 
                      href={data?.bot?.id ? \`https://discord.com/api/oauth2/authorize?client_id=\${data.bot.id}&permissions=8&scope=bot\` : '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white px-6 py-2.5 rounded-xl font-medium transition-colors shadow-lg"
                    >
                      <Plus className="w-4 h-4 text-white" />
                      Add to Server
                    </a>
                  )`;

const newBtnStr = `{data?.bot ? (
                    <button 
                      onClick={() => { fetchGuilds(); setShowInviteModal(true); }}
                      className="inline-flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white px-6 py-2.5 rounded-xl font-medium transition-colors shadow-lg cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-white" />
                      Add to Server
                    </button>
                  )`;

if (code.includes(oldLinkStr)) {
    code = code.replace(oldLinkStr, newBtnStr);
} else {
    // try a more generic regex if exact match fails
    const regex = /\{data\?\.bot \? \(\s*<a\s*href=\{data\?\.bot\?\.id \? [^>]+>\s*<Plus[^>]+>\s*Add to Server\s*<\/a>\s*\)/m;
    code = code.replace(regex, newBtnStr);
}

// Optional: remove the 'Invite Bot' button I added in the header and mobile menu to clean it up
const headerInviteRegex = /<button\s+onClick=\{\(\) => \{ fetchGuilds\(\); setShowInviteModal\(true\); \}\}\s+className="hidden md:flex items-center gap-2 px-4 py-2 bg-\[#5865F2\]\/10 hover:bg-\[#5865F2\]\/20 text-\[#5865F2\] border border-\[#5865F2\]\/20 rounded-xl transition-all font-medium"\s*>\s*<Plus className="w-4 h-4" \/>\s*<span>Invite Bot<\/span>\s*<\/button>/g;
code = code.replace(headerInviteRegex, "");

const mobileInviteRegex = /<button onClick=\{\(\) => \{ fetchGuilds\(\); setShowInviteModal\(true\); setMobileMenuOpen\(false\); \}\} className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 bg-\[#5865F2\]\/10 text-\[#5865F2\] rounded-xl transition-all font-medium">\s*<Plus className="w-4 h-4" \/>\s*<span>Invite Bot<\/span>\s*<\/button>/g;
code = code.replace(mobileInviteRegex, "");

fs.writeFileSync('src/App.tsx', code);
