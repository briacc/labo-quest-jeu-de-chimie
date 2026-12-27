// Boutons − et + : un appui compte 1, même long, même si le téléphone perd le signal « doigt levé ».
// node tests/appui.js
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await c.newPage(), cdp = await c.newCDPSession(p);
  await p.goto(pathToFileURL(process.argv[2] || path.join(__dirname, '..', 'index.html')).href);
  const doigt = (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] });
  const total = () => p.evaluate(() => [...document.querySelectorAll('.jeu .coef')].reduce((s, e) => s + Number(e.textContent), 0));
  let ko = 0; const ok = (nom, vrai, v) => { console.log(vrai ? '✓' : '✗', nom, v); if (!vrai) ko++; };
  for (const [nom, gen] of [['balance', 'G.peser'], ['équation', '() => G.demiEquation(["MnO4"])'], ['multiplicateurs', '() => G.multiplicateurs()']]) {
    await p.evaluate(g => { Moteur.etat.reglages.tout = true; MONDES[0].niveaux[0].eps = [eval(g)]; }, gen);
    if (await p.locator('[data-act=quitter]').count()) { await p.locator('[data-act=quitter]').click(); await p.locator('[data-act=sortir]').click(); } else { await p.locator('[data-act=carte]').first().click(); await p.locator('[data-act=monde][data-m="0"]').click(); }
    await p.locator('[data-act=niveau][data-n="0"]').click();
    const presser = async (ms, sel = '.jeu [data-d="1"]') => { const q = await p.locator(sel).first().boundingBox(); await doigt('touchStart', { x: q.x + 20, y: q.y + 20 }); await p.waitForTimeout(ms); await doigt('touchEnd'); };
    const n0 = await total(); await presser(120); await p.waitForTimeout(1300); const n1 = await total(); ok(nom + ' : appui de 120 ms, +1 exactement', n1 === n0 + 1, `${n0} → ${n1}`);
    for (let i = 0; i < 3; i++) { await presser(60); await p.waitForTimeout(90); } await p.waitForTimeout(900); const n2 = await total(); ok(nom + ' : 3 appuis rapides, +3', n2 === n1 + 3, `${n1} → ${n2}`);
    await presser(900); const n3 = await total(); await p.waitForTimeout(900); const n4 = await total(); ok(nom + ' : appui long, +1 au plus', n4 <= n2 + 1 && n4 === n3, `${n2} → ${n3}, puis ${n4}`);
    const q = await p.locator('.jeu [data-d="1"]').first().boundingBox(); await p.mouse.move(q.x + 20, q.y + 20); await p.mouse.down(); await p.waitForTimeout(100); await p.mouse.up(); await p.waitForTimeout(800); const n5 = await total(); ok(nom + ' : clic de souris, +1', n5 === n4 + 1, `${n4} → ${n5}`);
    await p.locator('.jeu [data-d="-1"]').first().focus(); await p.keyboard.press('Enter'); const n6 = await total(); ok(nom + ' : clavier, −1', n6 === n5 - 1, `${n5} → ${n6}`);
    await p.locator('.jeu [data-d="1"]').first().evaluate(e => e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 9, pointerType: 'touch' }))); await p.waitForTimeout(1500); const n7 = await total(); ok(nom + ' : doigt levé jamais signalé, les valeurs ne défilent pas', n7 <= n6 + 1, `${n6} → ${n7}`);
  }
  await b.close(); process.exit(ko ? 1 : 0);
})();
