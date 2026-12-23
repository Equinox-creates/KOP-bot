const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Icons import
if (!code.includes('QrCode,')) {
    code = code.replace(/import \{ Bot,/, 'import { Bot, QrCode, Copy, Trash2, LogIn, LogOut,');
}

// 2. States
const stateInsert = `  const [showInviteModal, setShowInviteModal] = useState(false);
  const [guilds, setGuilds] = useState<any[]>([]);
  const fetchGuilds = async () => {
    try {
      const res = await fetch('/api/guilds');
      const data = await res.json();
      if (data.success) {
        setGuilds(data.guilds);
      }
    } catch(e) {}
  };`;

code = code.replace(/const \[activeTab, setActiveTab\] = useState\('dashboard'\);/, "const [activeTab, setActiveTab] = useState('dashboard');\n" + stateInsert);

// 3. Invite bot modal UI + Vibration
const inviteModal = `
        {/* Invite Bot Modal */}
        <div className={\`absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-500 z-50 \${showInviteModal ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}\`} onClick={() => setShowInviteModal(false)} />
        
        <div className={\`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-[#0a0a0a] border border-zinc-800 rounded-3xl shadow-2xl transform transition-all duration-500 z-50 flex flex-col max-h-[90vh] \${showInviteModal ? 'scale-100 opacity-100 pointer-events-auto' : 'scale-95 opacity-0 pointer-events-none'}\`}>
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
`;

// Insert modal before the last </div> in App.tsx return
code = code.replace(/(\s*<\/div>\s*<\/div>\s*<\/div>\s*)$/, inviteModal + "$1");


// Add Invite Button to Header near "Power"
const inviteButtonHtml = `
              <button 
                onClick={() => { fetchGuilds(); setShowInviteModal(true); }}
                className="hidden md:flex items-center gap-2 px-4 py-2 bg-[#5865F2]/10 hover:bg-[#5865F2]/20 text-[#5865F2] border border-[#5865F2]/20 rounded-xl transition-all font-medium"
              >
                <Plus className="w-4 h-4" />
                <span>Invite Bot</span>
              </button>
`;
code = code.replace(/(<div className="flex items-center gap-2 md:gap-4">)/, "$1\n" + inviteButtonHtml);

// Vibration on Power button click
const powerButtonRegex = /(<button\s+onClick=\{handlePowerToggle\}\s+disabled=\{isToggling\}\s+className=\{)(.*?)\}(>[\s\S]*?<\/button>)/m;
code = code.replace(powerButtonRegex, (match, p1, p2, p3) => {
    return `<button onClick={() => {
                  if ("vibrate" in navigator) {
                     navigator.vibrate([200]);
                  }
                  handlePowerToggle();
                }} disabled={isToggling} className={${p2}}${p3}`;
});

// Upgrade Color Picker
const colorInputRegex = /<div className="w-10 h-10 rounded-xl border border-zinc-700" style=\{\{ backgroundColor: editModuleForm\.color \}\} \/>\s*<input type="text" value=\{editModuleForm\.color \|\| ''\} onChange=\{e => setEditModuleForm\(\{\.\.\.editModuleForm, color: e\.target\.value\}\)\} className="flex-1 bg-\[#121212\] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" \/>/m;

const colorPickerReplacement = `<input type="color" value={editModuleForm.color || '#000000'} onChange={e => setEditModuleForm({...editModuleForm, color: e.target.value})} className="w-12 h-12 rounded-xl bg-transparent border-0 cursor-pointer p-0 color-swatch" />
                     <input type="text" value={editModuleForm.color || ''} onChange={e => setEditModuleForm({...editModuleForm, color: e.target.value})} className="flex-1 bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" />`;
code = code.replace(colorInputRegex, colorPickerReplacement);


// Add member logs cards
const logCards = `
            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-zinc-800 text-white rounded-xl flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                  <LogIn className="w-6 h-6 text-green-400" />
                </div>
                <button onClick={() => openModuleEdit('member_joined_log')} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">
                  <Pen className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Member Joined Log</h3>
              <p className="text-white text-sm mb-6">
                Format for the automatic member join event embed.
              </p>
              <button disabled className="w-full py-3 md:py-2.5 bg-zinc-900 text-zinc-500 font-bold rounded-xl border border-zinc-800 cursor-not-allowed">
                Auto-Triggered
              </button>
            </div>

            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-zinc-800 text-white rounded-xl flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                  <LogOut className="w-6 h-6 text-red-400" />
                </div>
                <button onClick={() => openModuleEdit('member_left_log')} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">
                  <Pen className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Member Left Log</h3>
              <p className="text-white text-sm mb-6">
                Format for the automatic member leave event embed.
              </p>
              <button disabled className="w-full py-3 md:py-2.5 bg-zinc-900 text-zinc-500 font-bold rounded-xl border border-zinc-800 cursor-not-allowed">
                Auto-Triggered
              </button>
            </div>
`;

code = code.replace(/(<h2 className="text-2xl font-bold text-white mb-2">Bot Actions<\/h2>[\s\S]*?<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">)/m, "$1\n" + logCards);


fs.writeFileSync('src/App.tsx', code);
