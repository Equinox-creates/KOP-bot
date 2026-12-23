const fs = require('fs');

// 1. Fix server.ts
let serverCode = fs.readFileSync('server.ts', 'utf8');
serverCode = serverCode.replace(
  'const guild = verifyChannel.guild;',
  'const guild = (verifyChannel as any).guild;'
);
fs.writeFileSync('server.ts', serverCode);

// 2. Fix App.tsx
let appCode = fs.readFileSync('src/App.tsx', 'utf8');
if (!appCode.includes('import React')) {
  appCode = appCode.replace(
    "import { useEffect, useState } from 'react';",
    "import React, { useEffect, useState } from 'react';"
  );
  fs.writeFileSync('src/App.tsx', appCode);
}
console.log('Fixed linting errors');
