const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Replace standard Bot SVGs with skeleton loaders in avatars
code = code.replace(/<Bot className="w-5 h-5 text-black" \/>/g, '<div className="w-full h-full skeleton-loader" />');
code = code.replace(/<Zap className="w-5 h-5 text-black" \/>/g, '<div className="w-full h-full skeleton-loader" />');
code = code.replace(/<Bot className="w-5 h-5 text-white" \/>/g, '<div className="w-full h-full skeleton-loader" />');
code = code.replace(/<Bot className="w-24 h-24 text-white" \/>/g, '<div className="w-24 h-24 rounded-full skeleton-loader" />');

// Main Avatar in profile
code = code.replace(/<Bot className="w-16 h-16 text-zinc-700" \/>/g, '<div className="w-full h-full skeleton-loader" />');

// Main Banner
const oldBanner = /className="absolute top-0 left-0 w-full h-32 md:h-40 bg-zinc-900 pointer-events-none transition-all duration-700"\s*style=\{\{/m;
const newBanner = \`className={\\\`absolute top-0 left-0 w-full h-32 md:h-40 pointer-events-none transition-all duration-700 \${!profileData.bannerUrl ? 'skeleton-loader' : 'bg-zinc-900'}\\\`}
              style={{\`;
code = code.replace(oldBanner, newBanner);

// Re-write the Invite Modal UI to be cleaner, dropping the "slop" glass design
const oldModalRegex = /\{\/\* Invite Bot Modal \*\/\}\s*<div className=\{\`fixed inset-0 z-\[100\][\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/m;
const cleanModal = `      {/* Invite Bot Modal */}
      <div className={\`fixed inset-0 z-[100] flex items-center justify-center pointer-events-none \${showInviteModal ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500 p-4\`}>
        <div className={\`absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-500 \${showInviteModal ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}\`} onClick={() => setShowInviteModal(false)} />
        
        <div className={\`relative w-full max-w-md bg-[#121212] border border-zinc-800 rounded-2xl shadow-2xl transform transition-transform duration-500 flex flex-col max-h-[90vh] \${showInviteModal ? 'scale-100 pointer-events-auto' : 'scale-95 pointer-events-none'}\`}>
          <div className="flex items-center justify-between p-5 border-b border-zinc-800/50 shrink-0">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#5865F2]" />
              Invite Bot
            </h2>
            <button onClick={() => setShowInviteModal(false)} className="p-2 text-white bg-zinc-900 rounded-lg border border-zinc-800 cursor-pointer hover:bg-zinc-800 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-6">
            <div className="flex flex-col items-center justify-center space-y-4">
               <div className="bg-white p-3 rounded-xl border border-zinc-800 shadow-md">
                  <img src={\`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=\${encodeURIComponent("https://discord.com/api/oauth2/authorize?client_id=" + (data?.bot?.id || "123456789") + "&permissions=8&scope=bot%20applications.commands")}\`} alt="QR Code" className="w-32 h-32 object-contain" />
               </div>
               <p className="text-zinc-400 text-xs uppercase tracking-wider font-bold">Scan to Invite</p>
            </div>

            <div className="space-y-2">
               <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Invite Link</label>
               <div className="flex gap-2">
                 <input type="text" readOnly value={\`https://discord.com/api/oauth2/authorize?client_id=\${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands\`} className="flex-1 bg-[#0a0a0a] border border-zinc-800 rounded-lg px-3 py-2 text-white focus:outline-none text-sm" />
                 <button onClick={() => {
                     navigator.clipboard.writeText(\`https://discord.com/api/oauth2/authorize?client_id=\${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands\`);
                     alert("Copied!");
                   }} className="bg-zinc-800 hover:bg-zinc-700 text-white p-2 rounded-lg transition-colors border border-zinc-700">
                   <Copy className="w-4 h-4" />
                 </button>
               </div>
               <button onClick={() => window.open(\`https://discord.com/api/oauth2/authorize?client_id=\${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands\`, "_blank")} className="w-full mt-3 py-2.5 bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-2 text-sm">
                 <LogIn className="w-4 h-4" /> Invite Manually
               </button>
            </div>

            <div className="space-y-3 pt-4 border-t border-zinc-800/50">
               <h3 className="text-xs font-bold text-zinc-400 flex items-center gap-2 uppercase tracking-wider">
                  <Server className="w-3 h-3" /> Active Servers ({guilds.length})
               </h3>
               <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                 {guilds.map(g => (
                   <div key={g.id} className="flex items-center justify-between bg-[#0a0a0a] border border-zinc-800 p-2.5 rounded-lg">
                      <div className="flex items-center gap-3 truncate">
                        {g.icon ? (
                           <img src={g.icon} className="w-8 h-8 rounded-md" />
                        ) : (
                           <div className="w-8 h-8 rounded-md bg-zinc-800 flex items-center justify-center text-xs font-bold text-white">{g.name.charAt(0)}</div>
                        )}
                        <span className="text-white text-sm font-medium truncate">{g.name}</span>
                      </div>
                      <button onClick={async () => {
                         if(confirm("Kick bot from " + g.name + "?")) {
                           await fetch(\`/api/guilds/\${g.id}/leave\`, { method: "POST" });
                           fetchGuilds();
                         }
                      }} className="text-red-400 hover:bg-red-950 p-2 rounded-md transition-colors">
                        <LogOut className="w-4 h-4" />
                      </button>
                   </div>
                 ))}
                 {guilds.length === 0 && <p className="text-zinc-500 text-xs text-center py-4">Not in any servers</p>}
               </div>
            </div>
          </div>
        </div>
      </div>`;

code = code.replace(oldModalRegex, cleanModal);

fs.writeFileSync('src/App.tsx', code);
