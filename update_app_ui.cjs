const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const welcomeCard = `            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-zinc-800 text-white rounded-xl flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                  <span className="text-xl">👋</span>
                </div>
                <button onClick={() => openModuleEdit('welcome')} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">
                  <Pen className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Welcome Module</h3>
              <p className="text-white text-sm mb-6">
                Send the "{modulesConfig?.welcome?.title || 'Welcome Message'}" embed.
              </p>
              <button
                onClick={() => triggerApi('/api/trigger-welcome', 'GET')}
                disabled={!data?.bot}
                className="w-full py-3 md:py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
              >
                Test Welcome Embed
              </button>
            </div>`;

const honeypotCard = `            <div className="bg-[#121212] border border-zinc-800/50 rounded-2xl p-6 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-zinc-800 text-white rounded-xl flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                  <AlertCircle className="w-6 h-6 text-white" />
                </div>
                <button onClick={() => openModuleEdit('honeypot')} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">
                  <Pen className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Honeypot Logs</h3>
              <p className="text-white text-sm mb-6">
                Edit the Honeypot trigger alert format.
              </p>
              <button
                disabled={true}
                className="w-full py-3 md:py-2.5 bg-zinc-900 text-zinc-500 font-bold rounded-xl border border-zinc-800 cursor-not-allowed"
              >
                Auto-Triggered on Ban
              </button>
            </div>`;

// Insert the cards into the grid
code = code.replace(/(<div className="bg-\[#121212\] border border-zinc-800\/50 rounded-2xl p-6 group">[\s\S]*?Trigger Recruitment\s*<\/button>\s*<\/div>)/, "$1\n" + welcomeCard + "\n" + honeypotCard);

fs.writeFileSync('src/App.tsx', code);
