const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Add Pen to import
if (!code.includes('Pen,')) {
    code = code.replace(/Settings, AlertTriangle, Save, Power \}/, 'Settings, AlertTriangle, Save, Power, Pen }');
}

// 2. Change Settings to Pen in the Bot Actions section and edit modal header
code = code.replace(/<button onClick=\{\(\) => openModuleEdit\('verification'\)\} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">\s*<Settings className="w-4 h-4" \/>\s*<\/button>/g,
  '<button onClick={() => openModuleEdit(\'verification\')} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">\n                  <Pen className="w-4 h-4" />\n                </button>');

code = code.replace(/<button onClick=\{\(\) => openModuleEdit\('help'\)\} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">\s*<Settings className="w-4 h-4" \/>\s*<\/button>/g,
  '<button onClick={() => openModuleEdit(\'help\')} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">\n                  <Pen className="w-4 h-4" />\n                </button>');

code = code.replace(/<button onClick=\{\(\) => openModuleEdit\('production'\)\} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">\s*<Settings className="w-4 h-4" \/>\s*<\/button>/g,
  '<button onClick={() => openModuleEdit(\'production\')} className="text-zinc-400 hover:text-white transition-colors p-2 bg-zinc-900 rounded-lg border border-zinc-800">\n                  <Pen className="w-4 h-4" />\n                </button>');

code = code.replace(/<Settings className="w-6 h-6 text-white" \/>\s*Edit Module Configuration/, 
  '<Pen className="w-6 h-6 text-white" />\n              Edit Module Configuration');

// 3. Add fields to Edit Module modal
const additionalFields = `
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-white">Message Content (Outside Embed)</label>
                   <textarea rows={2} value={editModuleForm.content || ''} onChange={e => setEditModuleForm({...editModuleForm, content: e.target.value})} className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors resize-none" placeholder="Optional text above the embed" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-white">Embed Image URL</label>
                   <input type="text" value={editModuleForm.imageUrl || ''} onChange={e => setEditModuleForm({...editModuleForm, imageUrl: e.target.value})} className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" placeholder="e.g., https://example.com/image.png (or 'banner' for bot banner)" />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-white">Embed Thumbnail URL</label>
                   <input type="text" value={editModuleForm.thumbnailUrl || ''} onChange={e => setEditModuleForm({...editModuleForm, thumbnailUrl: e.target.value})} className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" placeholder="e.g., https://example.com/thumb.png" />
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <div className="space-y-2">
                     <label className="text-sm font-medium text-white">Footer Text</label>
                     <input type="text" value={editModuleForm.footerText || ''} onChange={e => setEditModuleForm({...editModuleForm, footerText: e.target.value})} className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" />
                   </div>
                   <div className="space-y-2">
                     <label className="text-sm font-medium text-white">Footer Icon URL</label>
                     <input type="text" value={editModuleForm.footerIcon || ''} onChange={e => setEditModuleForm({...editModuleForm, footerIcon: e.target.value})} className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" />
                   </div>
                 </div>`;

code = code.replace(/<div className="space-y-2">\s*<label className="text-sm font-medium text-white">Embed Color \(Hex\)<\/label>[\s\S]*?<\/div>\s*<\/div>\s*<div className="space-y-2">\s*<label className="text-sm font-medium text-white">Button Label<\/label>/,
  `<div className="space-y-2">
                   <label className="text-sm font-medium text-white">Embed Color (Hex)</label>
                   <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-xl border border-zinc-700" style={{ backgroundColor: editModuleForm.color }} />
                     <input type="text" value={editModuleForm.color || ''} onChange={e => setEditModuleForm({...editModuleForm, color: e.target.value})} className="flex-1 bg-[#121212] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-zinc-500 focus:outline-none transition-colors" />
                   </div>
                 </div>${additionalFields}
                 <div className="space-y-2">
                   <label className="text-sm font-medium text-white">Button Label</label>`);


fs.writeFileSync('src/App.tsx', code);
