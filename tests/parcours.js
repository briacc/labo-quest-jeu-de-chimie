// Robot Playwright : joue les niveaux et contrôle débordements, console, réseau et taille des boutons.
// M=01 : étages 1 et 2. PART=fin : boss final, révision, réglages, gestes tactiles. W=390 : largeur.
// Exemple : M=6 W=390 node tests/parcours.js. Captures dans le dossier temporaire du système.
const { chromium } = require('playwright');
const LARG = Number(process.env.W || 390), PART = process.env.PART || 'tout', MS = (process.env.M || '').split('').map(Number), SH = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'labo-')) + '/', PAGE = require('url').pathToFileURL(require('path').join(__dirname, '..', 'index.html')).href;
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: LARG, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage();
  const errs = [], req = [], deb = new Set(), petits = new Set(), vus = new Set();
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text())); p.on('request', r => r.url().startsWith('file:') || req.push(r.url()));
  await p.goto(PAGE);
  const act = (a, x = '') => p.locator(`[data-act=${a}]${x}`).first().tap();
  const ctrl = async nom => {
    const r = await p.evaluate(() => ({ o: document.documentElement.scrollWidth - innerWidth, f: [...document.querySelectorAll('.feuille,.paillasse,.pied')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className), dep: [...document.querySelectorAll('.paillasse *,.feuille *,.carte *')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1) && !e.closest('svg'); }).map(e => e.className || e.tagName).slice(0, 3), pt: [...document.querySelectorAll('button')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.width < 43.5 || q.height < 43.5); }).map(e => e.textContent.trim() + '|' + e.className) }));
    if (r.o > 0 || r.f.length || r.dep.length) deb.add(nom + JSON.stringify(r)); r.pt.forEach(x => petits.add(nom + ':' + x));
  };
  const shot = async n => { if (!vus.has(n)) { vus.add(n); await p.waitForTimeout(150); await p.screenshot({ path: SH + n + '.png', fullPage: !n.startsWith('corr') }); } };
  const tuile = async (id, z) => { await p.evaluate(id => [...document.querySelectorAll('.jeu [data-tuile]')].find(x => x.dataset.tuile === id).setAttribute('data-ici', 1), id); await p.locator('[data-ici]').tap(); if (z) { const l = p.locator(`.jeu [data-zone="${z}"]`); if (await l.count() && await p.locator('.sel[data-tuile]').count()) await l.tap({ position: { x: 20, y: 14 } }); } await p.evaluate(() => document.querySelector('[data-ici]')?.removeAttribute('data-ici')); };
  const glisse = async (id, z) => { const a = await p.locator(`.jeu [data-tuile="${id}"]`).first(); await a.scrollIntoViewIfNeeded(); const A = await a.boundingBox(), B = await p.locator(`.jeu [data-zone="${z}"]`).boundingBox(); await p.mouse.move(A.x + A.width / 2, A.y + 20); await p.mouse.down(); await p.mouse.move(A.x + 30, A.y - 10, { steps: 3 }); await p.mouse.move(B.x + B.width / 2, B.y + 30, { steps: 6 }); await p.mouse.up(); };
  const curseur = v => p.locator('.jeu input').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  const plus = async (k, d, n) => { for (let i = 0; i < n; i++) await p.locator(`.jeu [data-pas="${k}"][data-d="${d}"]`).tap(); };
  async function faire(faux) {
    const t = await p.evaluate(() => { const t = Interface.partie.tache(); return JSON.parse(JSON.stringify(t)); }), s = t.solution;
    await ctrl(t.type + '/' + t.titre); await shot('t-' + t.type + '-' + t.comp + '-' + t.titre.replace(/\W+/g, '').slice(0, 14));
    if (t.type === 'num') { const v = faux ? (t.pieges[0]?.v ?? 7777) : t.rep; let e = String(v).includes('e') ? String(v).replace('e', 'E') : String(Number(v.toPrecision(12))); e = e.replace('.', ','); for (const ch of e) await p.locator(`[data-k="${ch === 'E' ? '×10ˣ' : ch}"]`).tap(); }
    else if (t.type === 'choix') await p.locator(`.jeu [data-i="${faux ? (s + 1) % t.options.length : s}"]`).tap();
    else if (t.type === 'trous') { const ids = t.trous.map(x => x.id), val = ids.map(i => s[i]); const v = faux ? [...val.slice(1), val[0]] : val; for (let i = 0; i < ids.length; i++) await tuile(v[i], ids[i]); }
    else if (t.type === 'balance') for (const e in s) await plus(e, 1, s[e] + (faux ? 1 : 0));
    else if (t.type === 'protocole') { if (faux) await tuile('direct', 'banc'); else for (const g of s) await tuile(g, 'banc'); }
    else if (t.type === 'jauge') { const b = p.locator('[data-g]'); for (let i = 0; i < (faux ? 20 : 45); i++) await b.tap(); }
    else if (t.type === 'spectre' || t.type === 'etalon' || t.type === 'reacteur') await curseur(faux ? (t.type === 'reacteur' ? s - 1 : t.type === 'etalon' ? .5 : s === 516 ? 600 : s - 25) : s);
    else if (t.type === 'duel') { await tuile('oxyde', faux ? 'ox' : 'red'); await tuile('reduit', faux ? 'red' : 'ox'); for (let i = 0; i < t.n; i++) await glisse('e-red', 'ox'); }
    else if (t.type === 'gamma') { const non = faux ? !s.aucune : s.aucune; if (non) await p.locator('[data-rien]').tap(); else { await p.locator('.jeu [data-ox].present', { hasText: t.ox }).first().tap(); await p.locator('.jeu [data-red].present').filter({ hasText: new RegExp('^' + t.red + '$') }).tap(); } }
    else if (t.type === 'equation') { for (const k of ['g', 'd']) { for (const [n, f] of s[k]) { const base = t.base[k].some(x => x[1] === f); if (!base) await tuile(f, k); const i = await p.evaluate(([k, f]) => [...document.querySelectorAll(`.jeu [data-zone=${k}] .pas`)].findIndex(x => x.querySelector('.esp').textContent === f), [k, f]); await plus(k + i, 1, n - 1 + (faux && f !== 'e⁻' ? 1 : 0)); } } await shot('fin-equation' + (t.bilan ? '-bilan' : '')); }
    else if (t.type === 'multi') { await plus('k1', 1, s.k1 - 1 + (faux ? 1 : 0)); await plus('k2', 1, s.k2 - 1); }
    else if (t.type === 'pile') for (const [z, id] of Object.entries(faux ? { ...s, poleG: '+', poleD: '-' } : s)) await tuile(id, z);
    if (!((t.type === 'protocole') )) await act('verifier');
    if (faux) { await p.locator('.feuille').waitFor({ timeout: 3000 }); await ctrl('corr ' + t.type); await shot('corr-' + t.type); await act('reprendre'); return; }
    await p.locator('.pied.gagne').waitFor({ timeout: 3000 }).catch(async () => { throw new Error('non validé : ' + JSON.stringify(t) + ' ' + await p.locator('body').innerText()); });
    await ctrl('gagné ' + t.type); await shot('ok-' + t.type); await act('suite');
  }
  const niveau = async faux => { let k = 0; const typ = new Set(); while (await p.evaluate(() => !!Interface.partie?.tache()) && k++ < 30) { const ty = await p.evaluate(() => Interface.partie.tache().type); if (faux && !fait.has(ty)) { fait.add(ty); await faire(true); if (await p.locator('text=Plus d').count()) return; } await faire(false); } await p.locator('.resultat .etoiles').waitFor(); await ctrl('résultat'); };
  const fait = new Set();
  await shot('accueil'); await ctrl('accueil'); await act('carte'); await shot('carte'); await ctrl('carte');
  if (!MS.includes(0) || PART === 'fin') { await p.evaluate(() => { Moteur.etat.reglages.tout = true; Moteur.sauver(); }); await act('accueil'); await act('carte'); }
  for (const m of process.env.M ? MS : []) {
    await act('monde', `[data-m="${m}"]`); await shot('monde'); await ctrl('monde');
    for (let n = 0; n < 6; n++) { await act('niveau', n ? '' : '[data-n="0"]'); await niveau(true); await shot(n === 5 ? 'boss-resultat' : 'resultat'); }
    await act('bilan'); await ctrl('bilan'); await shot('bilan'); await p.locator('header [data-act=carte]').tap();
  }
  if (PART === 'fin') {
  { await act('final'); await niveau(false); await shot('final'); await act('carte'); }
  await act('accueil'); await act('revision'); await ctrl('révision'); await shot('revision'); await act('reviser'); await niveau2(); 
  async function niveau2() { let k = 0; while (await p.evaluate(() => !!Interface.partie?.tache()) && k++ < 30) await faire(false); await ctrl('série'); await shot('serie'); }
  await act('accueil'); await act('entrainement'); await ctrl('entraînement'); await act('libre', '[data-m="4"]'); await act('indice'); await shot('indice'); await niveau2(); await act('accueil');

  for (let i = 1; i < 8; i++) { await p.locator('[data-act=cours]').first().tap(); await p.locator(`.feuille [data-c="${i}"]`).tap(); await ctrl('cours ' + i); await p.waitForTimeout(350); await p.screenshot({ path: SH + 'cours' + i + '.png' }); await act('fermer'); }
  await act('reglages'); await ctrl('réglages'); await shot('reglages');
  const av = await p.evaluate(() => JSON.stringify(Moteur.etat.etoiles)); await p.reload(); const ap = await p.evaluate(() => JSON.stringify(Moteur.etat.etoiles));
  console.log('sauvegarde relue :', av === ap, Object.keys(JSON.parse(ap)).length, 'niveaux'); await act('reglages'); await act('reinit'); await act('effacer'); console.log('réinitialisé :', await p.evaluate(() => Object.keys(Moteur.etat.etoiles).length === 0));
  // Vrai glisser tactile et vraie pression longue
  await p.evaluate(() => { Moteur.etat.reglages.tout = true; }); const cdp = await c.newCDPSession(p);
  await act('carte'); await act('monde', '[data-m="3"]'); await act('niveau', '[data-n="0"]');
  const T = await p.evaluate(() => Interface.partie.tache()), id = T.solution.ox, bx = await p.locator(`[data-tuile="${id}"]`).boundingBox(), bz = await p.locator('[data-zone=ox]').boundingBox(), tt = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await tt('touchStart', bx.x + 20, bx.y + 20); for (let i = 1; i <= 6; i++) await tt('touchMove', bx.x + 20 + (bz.x + 10 - bx.x) * i / 6, bx.y + 20 + (bz.y - bx.y) * i / 6); await tt('touchEnd');
  console.log('glisser tactile :', (await p.locator('[data-zone=ox]').innerText()) === id);
  await p.waitForTimeout(450); await act('quitter'); await act('sortir'); await p.locator('header [data-act=carte]').tap(); await act('monde', '[data-m="1"]'); await act('niveau', '[data-n="3"]'); await p.evaluate(() => { const q = Interface.partie; q.b = 1; }); for (const g of await p.evaluate(() => { Interface.partie.b = 0; return Interface.partie.tache().solution; })) await p.locator(`[data-tuile="${g}"]`).tap(); await act('suite');
  const bv = await p.locator('[data-v]').boundingBox(); await tt('touchStart', bv.x + 30, bv.y + 20); await p.waitForTimeout(1500); await tt('touchEnd'); const n1 = await p.evaluate(() => Interface.meca.reponse()); await p.waitForTimeout(200); console.log('appui long :', n1 > .65 && n1 === await p.evaluate(() => Interface.meca.reponse()), n1);
  }
  console.log('types corrigés :', [...fait].join(' ')); console.log('erreurs console :', errs.length, errs.slice(0, 5)); console.log('requêtes réseau :', req.length); console.log('débordements :', [...deb].slice(0, 12)); console.log('boutons < 44 :', [...petits].slice(0, 15));
  if (PART === 'fin') {
  // Sans stockage
  const c2 = await b.newContext({ viewport: { width: 390, height: 800 } }); await c2.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('bloqué'); } })); const p2 = await c2.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(String(e))); await p2.goto(PAGE + '#tests'); await p2.locator('#bilan-tests').waitFor({ timeout: 60000 }); console.log('sans stockage :', e2.length, 'erreur ; tests intégrés, échecs :', await p2.locator('#bilan-tests').getAttribute('data-echecs'));
  }
  await b.close();
})().catch(e => { console.error('ÉCHEC', e.message.slice(0, 1500)); process.exit(1); });
