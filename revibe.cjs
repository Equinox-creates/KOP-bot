const fs = require('fs');

// 1. HTML Font
let html = fs.readFileSync('index.html', 'utf8');
if (!html.includes('Outfit')) {
  html = html.replace('<head>', '<head>\n    <link rel="preconnect" href="https://fonts.googleapis.com">\n    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet">');
  fs.writeFileSync('index.html', html);
}

// 2. CSS Styles
let css = fs.readFileSync('src/index.css', 'utf8');
if (!css.includes('Outfit')) {
  css += `
body {
  font-family: 'Outfit', sans-serif;
  background-color: #030108;
}
`;
  
  // Update skeleton
  css = css.replace(/background: #27272a;/, 'background: #160a33;');
  css = css.replace(/rgba\(255, 255, 255, 0\.05\)/, 'rgba(243, 232, 255, 0.05)');
  
  fs.writeFileSync('src/index.css', css);
}

// 3. App.tsx Replacements
let code = fs.readFileSync('src/App.tsx', 'utf8');

const colorMap = {
  'bg-[#050505]': 'bg-[#030108]',
  'bg-[#0a0a0a]': 'bg-[#070312]',
  'bg-[#121212]': 'bg-[#0e071f]',
  'border-zinc-800/50': 'border-purple-900/30',
  'border-zinc-800': 'border-purple-900/40',
  'border-zinc-700': 'border-purple-800/50',
  'bg-zinc-900': 'bg-[#160a33]',
  'bg-zinc-800': 'bg-[#200e4a]',
  'hover:bg-zinc-800': 'hover:bg-[#200e4a]',
  'hover:bg-zinc-700': 'hover:bg-[#2b1366]',
  'text-zinc-400': 'text-purple-300/70',
  'text-zinc-500': 'text-purple-400/50',
  'text-white': 'text-purple-50',
  'bg-white': 'bg-purple-100',
  'text-black': 'text-purple-950',
  'hover:bg-zinc-200': 'hover:bg-purple-50',
  'bg-[#5865F2]/10': 'bg-fuchsia-500/10',
  'text-[#5865F2]': 'text-fuchsia-400',
  'border-[#5865F2]/20': 'border-fuchsia-500/20',
  'bg-[#5865F2]': 'bg-gradient-to-r from-purple-600 to-fuchsia-600',
  'hover:bg-[#4752C4]': 'hover:from-purple-500 hover:to-fuchsia-500',
  'bg-zinc-800/50': 'bg-[#200e4a]/50',
  'shadow-[0_0_15px_rgba(255,255,255,0.2)]': 'shadow-[0_0_25px_rgba(168,85,247,0.15)]',
  'shadow-[0_0_20px_rgba(255,255,255,0.2)]': 'shadow-[0_0_30px_rgba(168,85,247,0.2)]',
  'shadow-[0_-10px_40px_rgba(0,0,0,0.5)]': 'shadow-[0_-10px_40px_rgba(15,7,36,0.8)]',
  'shadow-2xl': 'shadow-[0_0_40px_rgba(88,28,135,0.2)]',
  'bg-zinc-900/80': 'bg-[#160a33]/80',
  'bg-zinc-900/95': 'bg-[#070312]/95',
  "bg-zinc-900'": "bg-[#160a33]'",
  'bg-zinc-200': 'bg-purple-200',
  'rgba(39,39,42,0.2)': 'rgba(32,14,74,0.4)',
  'bg-black/80': 'bg-[#030108]/90'
};

const keys = Object.keys(colorMap).sort((a, b) => b.length - a.length);
for (const key of keys) {
  code = code.split(key).join(colorMap[key]);
}

// Soften radii to fit the aura/luxury theme
code = code.split('rounded-2xl').join('rounded-3xl');
code = code.split('rounded-xl').join('rounded-2xl');
code = code.split('rounded-lg').join('rounded-xl');

fs.writeFileSync('src/App.tsx', code);
