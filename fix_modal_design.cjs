const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const newModal = `      {/* Invite Bot Modal */}
      <div className={\`fixed inset-0 z-[100] flex items-center justify-center pointer-events-none \${showInviteModal ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500 p-4 sm:p-6\`}>
        {/* Glass backdrop */}
        <div className={\`absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity duration-500 \${showInviteModal ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}\`} onClick={() => setShowInviteModal(false)} />
        
        {/* Modal Container */}
        <div className={\`relative w-full max-w-2xl bg-[#0f0f13]/80 backdrop-blur-3xl border border-white/10 rounded-[2rem] shadow-[0_0_80px_rgba(0,0,0,0.8)] transform transition-transform duration-500 flex flex-col max-h-[90vh] overflow-hidden \${showInviteModal ? 'scale-100 pointer-events-auto' : 'scale-95 pointer-events-none'}\`}>
          
          {/* Subtle top glow */}
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          
          <div className="flex items-center justify-between p-6 md:p-8 border-b border-white/5 shrink-0 relative z-10">
            <h2 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
              <div className="p-2.5 bg-[#5865F2]/20 rounded-xl border border-[#5865F2]/30 shadow-[0_0_15px_rgba(88,101,242,0.3)]">
                <QrCode className="w-6 h-6 text-[#5865F2]" />
              </div>
              <span className="tracking-tight">Invite Bot</span>
            </h2>
            <button onClick={() => setShowInviteModal(false)} className="p-3 text-white/70 bg-white/5 rounded-full border border-white/10 cursor-pointer hover:bg-white/10 hover:text-white transition-all">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="p-6 md:p-8 overflow-y-auto custom-scrollbar flex-1 relative z-10">
            <div className="flex flex-col md:flex-row gap-8">
              {/* Left Column: QR */}
              <div className="flex flex-col items-center justify-center space-y-5 md:w-1/3">
                 <div className="relative group">
                   <div className="absolute inset-0 bg-white/20 blur-xl rounded-full opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
                   <div className="relative bg-white/10 backdrop-blur-xl p-5 rounded-3xl flex items-center justify-center border border-white/20 shadow-2xl">
                      {/* Generate dummy QR for the bot invite */}
                      <img src={\`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=\${encodeURIComponent("https://discord.com/api/oauth2/authorize?client_id=" + (data?.bot?.id || "123456789") + "&permissions=8&scope=bot%20applications.commands")}\`} alt="QR Code" className="w-40 h-40 object-contain rounded-xl" />
                   </div>
                 </div>
                 <p className="text-white/60 text-sm font-medium tracking-wide uppercase">Scan to Invite</p>
              </div>

              {/* Right Column: Links & Servers */}
              <div className="flex-1 space-y-8 flex flex-col justify-center">
                {/* Link Section */}
                <div className="space-y-3">
                   <label className="text-sm font-bold text-white/80 uppercase tracking-wider">Invite Link</label>
                   <div className="flex gap-2">
                     <input type="text" readOnly value={\`https://discord.com/api/oauth2/authorize?client_id=\${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands\`} className="flex-1 bg-black/40 border border-white/10 rounded-xl px-5 py-3.5 text-white focus:outline-none text-sm shadow-inner" />
                     <button onClick={() => {
                         navigator.clipboard.writeText(\`https://discord.com/api/oauth2/authorize?client_id=\${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands\`);
                         alert("Copied!");
                       }} className="bg-white/10 hover:bg-white/20 text-white px-4 rounded-xl transition-colors border border-white/10 shadow-lg flex items-center justify-center">
                       <Copy className="w-5 h-5" />
                     </button>
                   </div>
                   <button onClick={() => window.open(\`https://discord.com/api/oauth2/authorize?client_id=\${data?.bot?.id || "123456789"}&permissions=8&scope=bot%20applications.commands\`, "_blank")} className="w-full mt-2 py-4 bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold rounded-xl transition-all flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(88,101,242,0.4)] hover:shadow-[0_0_30px_rgba(88,101,242,0.6)] text-base">
                     <LogIn className="w-5 h-5" /> Invite Manually
                   </button>
                </div>
              </div>
            </div>

            {/* Servers List */}
            <div className="space-y-4 pt-8 mt-8 border-t border-white/5">
               <h3 className="text-sm font-bold text-white/80 flex items-center gap-2 uppercase tracking-wider">
                  <Server className="w-4 h-4 text-[#5865F2]" /> Active Servers ({guilds.length})
               </h3>
               <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-2">
                 {guilds.map(g => (
                   <div key={g.id} className="flex items-center justify-between bg-white/5 hover:bg-white/10 border border-white/5 p-3 rounded-2xl transition-colors">
                      <div className="flex items-center gap-4 truncate">
                        {g.icon ? (
                           <img src={g.icon} className="w-10 h-10 rounded-xl shadow-lg border border-white/10" />
                        ) : (
                           <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center text-sm font-bold text-white shadow-lg">{g.name.charAt(0)}</div>
                        )}
                        <span className="text-white font-medium truncate tracking-wide">{g.name}</span>
                      </div>
                      <button onClick={async () => {
                         if(confirm("Kick bot from " + g.name + "?")) {
                           await fetch(\`/api/guilds/\${g.id}/leave\`, { method: "POST" });
                           fetchGuilds();
                         }
                      }} className="text-red-400 hover:text-white bg-red-500/10 hover:bg-red-500 p-2.5 rounded-xl transition-all border border-red-500/20 hover:border-red-500 hover:shadow-[0_0_15px_rgba(239,68,68,0.5)]">
                        <LogOut className="w-4 h-4" />
                      </button>
                   </div>
                 ))}
                 {guilds.length === 0 && (
                    <div className="text-center py-8 bg-white/5 rounded-2xl border border-white/5 border-dashed">
                      <p className="text-white/50 text-sm font-medium">Bot is not in any servers currently.</p>
                    </div>
                 )}
               </div>
            </div>
          </div>
        </div>
      </div>`;

// Regex to find the old modal and replace it
const oldModalRegex = /\{\/\* Invite Bot Modal \*\/\}\s*<div className=\{\`fixed inset-0 z-\[100\][\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/m;
code = code.replace(oldModalRegex, newModal);

fs.writeFileSync('src/App.tsx', code);
