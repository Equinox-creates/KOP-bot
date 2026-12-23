const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Add Invite Button to mobile sidebar
const mobileInvite = `
              <button onClick={() => { fetchGuilds(); setShowInviteModal(true); setMobileMenuOpen(false); }} className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 bg-[#5865F2]/10 text-[#5865F2] rounded-xl transition-all font-medium">
                <Plus className="w-4 h-4" />
                <span>Invite Bot</span>
              </button>
`;

code = code.replace(/(<nav className="space-y-2 flex-1 pt-4 border-t border-zinc-800">[\s\S]*?<\/nav>)/, "$1\n" + mobileInvite);

fs.writeFileSync('src/App.tsx', code);
