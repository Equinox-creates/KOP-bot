const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const actionsBlock = `    if (activeTab === 'actions') {
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">Bot Actions</h2>
            <p className="text-zinc-400 text-sm md:text-base">Trigger manual events and embeds in your Discord server.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-zinc-800 text-white rounded-xl flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <button onClick={() => openModuleEdit('verification')} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">
                  <Settings className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Verification Setup</h3>
              <p className="text-white text-sm mb-6">
                Send the "{modulesConfig?.verification?.title || 'Are You a Human?'}" verification embed.
              </p>
              <button
                onClick={() => triggerApi('/api/send_verification', 'POST')}
                disabled={!data?.bot}
                className="w-full py-3 md:py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
              >
                Trigger Verification
              </button>
            </div>
            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-zinc-800 text-white rounded-xl flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                  <MessageSquare className="w-6 h-6 text-white" />
                </div>
                <button onClick={() => openModuleEdit('help')} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">
                  <Settings className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Help System</h3>
              <p className="text-white text-sm mb-6">
                Send the Help/Ticket creation embed.
              </p>
              <button
                onClick={() => triggerApi('/api/trigger-help', 'GET')}
                disabled={!data?.bot}
                className="w-full py-3 md:py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
              >
                Trigger Help Menu
              </button>
            </div>
            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-zinc-800 text-white rounded-xl flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                  <Briefcase className="w-6 h-6 text-white" />
                </div>
                <button onClick={() => openModuleEdit('production')} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">
                  <Settings className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Production Team</h3>
              <p className="text-white text-sm mb-6">
                Send the Production Team recruitment embed.
              </p>
              <button
                onClick={() => triggerApi('/api/trigger-production', 'GET')}
                disabled={!data?.bot}
                className="w-full py-3 md:py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
              >
                Trigger Recruitment
              </button>
            </div>
          </div>
        </div>
      );
    }`;

// Replace the existing activeTab === 'actions' block
const startIndex = code.indexOf("    if (activeTab === 'actions') {");
const endIndex = code.indexOf("    if (activeTab === 'setup') {");
code = code.substring(0, startIndex) + actionsBlock + "\n" + code.substring(endIndex);

fs.writeFileSync('src/App.tsx', code);
