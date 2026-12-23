const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const modalCode = `      {/* Module Edit Modal */}
      <div className={\`fixed inset-0 z-[75] flex items-end justify-center pointer-events-none \${activeModuleEdit ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500\`}>
        <div className={\`absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-500 \${activeModuleEdit ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}\`} onClick={() => setActiveModuleEdit(null)} />
        
        <div className={\`w-full max-w-2xl bg-[#0a0a0a] border border-zinc-800 rounded-t-3xl shadow-2xl transform transition-transform duration-500 flex flex-col h-[85vh] md:h-[75vh] \${activeModuleEdit ? 'translate-y-0 pointer-events-auto' : 'translate-y-full pointer-events-none'}\`}>
          <div className="flex items-center justify-between p-6 border-b border-zinc-800/50 shrink-0">
            <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
              <Settings className="w-6 h-6 text-white" />
              Edit Module Configuration
            </h2>
            <button onClick={() => setActiveModuleEdit(null)} className="p-2 text-white bg-zinc-900 rounded-full border border-zinc-800 cursor-pointer hover:bg-zinc-800 transition-colors">
              <X className="w-5 h-5 text-white" />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
             {editModuleForm && (
               <>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-white">Target Channel ID</label>
                   <input type="text" value={editModuleForm.channelId || ''} onChange={e => setEditModuleForm({...editModuleForm, channelId: e.target.value})} className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-white">Embed Title / Main Text</label>
                   <input type="text" value={editModuleForm.title || ''} onChange={e => setEditModuleForm({...editModuleForm, title: e.target.value})} className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-white">Embed Description</label>
                   <textarea rows={4} value={editModuleForm.description || ''} onChange={e => setEditModuleForm({...editModuleForm, description: e.target.value})} className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors resize-none" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-white">Embed Color (Hex)</label>
                   <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-xl border border-zinc-700" style={{ backgroundColor: editModuleForm.color }} />
                     <input type="text" value={editModuleForm.color || ''} onChange={e => setEditModuleForm({...editModuleForm, color: e.target.value})} className="flex-1 bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" />
                   </div>
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-white">Button Label</label>
                   <input type="text" value={editModuleForm.buttonLabel || ''} onChange={e => setEditModuleForm({...editModuleForm, buttonLabel: e.target.value})} className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" />
                 </div>
               </>
             )}
          </div>
          
          <div className="p-6 border-t border-zinc-800/50 flex gap-3 bg-[#0a0a0a] shrink-0">
            <button onClick={() => setActiveModuleEdit(null)} className="flex-1 px-4 py-3 text-white bg-zinc-800 hover:bg-zinc-700 rounded-xl font-bold transition-colors">
              Cancel
            </button>
            <button onClick={saveModuleChanges} disabled={isSavingModule} className="flex-1 px-4 py-3 text-black bg-white hover:bg-zinc-200 rounded-xl font-bold transition-colors flex items-center justify-center gap-2">
              {isSavingModule ? <Activity className="w-5 h-5 text-black animate-spin" /> : <Save className="w-5 h-5 text-black" />} 
              {isSavingModule ? 'Saving...' : 'Save Config'}
            </button>
          </div>
        </div>
      </div>\n\n`;

const target = "      {mobileMenuOpen && (";
code = code.replace(target, modalCode + target);

fs.writeFileSync('src/App.tsx', code);
