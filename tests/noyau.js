// Banc de tests chimiques et mathématiques, sans navigateur : node tests/noyau.js
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
// On garde les modules sans accès à la page : données, dessins, générateurs, tests.
const src = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(s => /MODULE [1237]\./.test(s)).join('\n');
const r = new Function(src + ';return Tests.lancer(200)')();
console.log(r.total, 'contrôles,', r.echecs.length, 'échecs');
r.echecs.forEach(e => console.log(e.groupe, e.nom, e.ko + '/' + e.n));
process.exit(r.echecs.length ? 1 : 0);
