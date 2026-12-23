const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const inviteModalHtml = `
      {/* Invite Bot Modal */}
      <div className={\`fixed inset-0 z-[100] flex items-center justify-center pointer-events-none \${showInviteModal ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500 p-4\`}>
        <div className={\`absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-500 \${showInviteModal ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}\`} onClick={() => setShowInviteModal(false)} />
        
        <div className={\`relative w-full max-w-lg bg-[#0a0a0a] border border-zinc-800 rounded-3xl shadow-2xl transform transition-transform duration-500 flex flex-col max-h-[90vh] \${showInviteModal ? 'scale-100 pointer-events-auto' : 'scale-95 pointer-events-none'}\`}>
          <div className="flex items-center justify-between p-6 border-b border-zinc-800/50 shrink-0">
            <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
              <QrCode className="w-6 h-6 text-[#5865F2]" />
              Invite Bot
            </h2>
            <button onClick={() => setShowInviteModal(false)} className="p-2 text-white bg-zinc-900 rounded-full border border-zinc-800 cursor-pointer hover:bg-zinc-800 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-8">
            {/* QR Code Section */}
            <div className="flex flex-col items-center justify-center space-y-4">
               <div className="bg-white p-4 rounded-2xl w-48 h-48 flex items-center justify-center border-4 border-zinc-800 shadow-xl">
                  {/* Generate dummy QR for the bot invite */}
                  <img src={\`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=\${encodeURIComponent("https://discord.com/api/oauth2/authorize?client_id=" + (data?.bot?.id || "123456789") + "&permissions=8&scope=bot%20applications.commands")}\`} alt="QR Code" className="w-full h-full object-contain" />
               </div>
               <p className="text-zinc-400 text-sm">Scan QR code to invite</p>
            </div>

            {/* Link Section */}
            <div className="space-y-2">
               <label className="text-sm font-medium text-white">Invite Link</label>
               <div className="flex gap-2">
                 <input type="text" readOnly value={\`https://discord.com/api/oauth2/authorize?client_id=\${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands\`} className="flex-1 bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none text-sm" />
                 <button onClick={() => {
                     navigator.clipboard.writeText(\`https://discord.com/api/oauth2/authorize?client_id=\${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands\`);
                     alert("Copied!");
                   }} className="bg-zinc-800 hover:bg-zinc-700 text-white p-3 rounded-xl transition-colors border border-zinc-700">
                   <Copy className="w-5 h-5" />
                 </button>
               </div>
               <button onClick={() => window.open(\`https://discord.com/api/oauth2/authorize?client_id=\${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands\`, "_blank")} className="w-full mt-4 py-3 bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2">
                 <LogIn className="w-5 h-5" /> Invite Manually
               </button>
            </div>

            {/* Servers List */}
            <div className="space-y-4 pt-4 border-t border-zinc-800/50">
               <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Server className="w-5 h-5" /> Active Servers ({guilds.length})
               </h3>
               <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-2">
                 {guilds.map(g => (
                   <div key={g.id} className="flex items-center justify-between bg-[#121212] border border-zinc-800 p-3 rounded-xl">
                      <div className="flex items-center gap-3 truncate">
                        {g.icon ? (
                           <img src={g.icon} className="w-8 h-8 rounded-full" />
                        ) : (
                           <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-white">{g.name.charAt(0)}</div>
                        )}
                        <span className="text-white text-sm font-medium truncate">{g.name}</span>
                      </div>
                      <button onClick={async () => {
                         if(confirm("Kick bot from " + g.name + "?")) {
                           await fetch(\`/api/guilds/\${g.id}/leave\`, { method: "POST" });
                           fetchGuilds();
                         }
                      }} className="text-red-400 hover:text-red-300 hover:bg-red-900/30 p-2 rounded-lg transition-colors">
                        <LogOut className="w-4 h-4" />
                      </button>
                   </div>
                 ))}
                 {guilds.length === 0 && <p className="text-zinc-500 text-sm text-center py-4">Not in any servers</p>}
               </div>
            </div>
          </div>
        </div>
      </div>
`;

code = code.replace(/    <\/div>\n  \);\n\}/, inviteModalHtml + "\n    </div>\n  );\n}");
fs.writeFileSync('src/App.tsx', code);
