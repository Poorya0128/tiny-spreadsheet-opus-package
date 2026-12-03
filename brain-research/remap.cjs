// Analysis only: maps /input and /output to temp dirs so an entry can be tested outside a container.
const fs = require('fs');
const map = (p) => typeof p === 'string' ? p.replace(/^\/input(?=\/|$)/, process.env.REMAP_IN).replace(/^\/output(?=\/|$)/, process.env.REMAP_OUT) : p;
for (const f of ['readdirSync', 'readFileSync', 'mkdirSync', 'writeFileSync']) { const o = fs[f]; fs[f] = (p, ...r) => o(map(p), ...r); }
require('module').syncBuiltinESMExports();
