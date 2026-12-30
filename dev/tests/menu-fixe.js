// La liste des noms (à gauche sur PC, en bas sur téléphone) ne bouge jamais d'elle-même quand on change de page.
// Usage : node dev/tests/menu-fixe.js [largeur] (version test ; petite fenêtre pour que la liste défile malgré le peu de personnages)
const { chromium } = require('playwright'); const path = require('path');
const W = +(process.argv[2] || 420), PC = W >= 832;
const ok = (c, l) => { console.log((c ? '  ok  ' : '  ÉCHEC ') + l); if (!c) process.exitCode = 1; };
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: PC ? W : 260, height: PC ? 110 : 700 } }), errs = []; p.on('pageerror', x => errs.push(x.message));
  await p.goto('file://' + path.join(__dirname, '../../demo/index.html')); await p.evaluate(() => ctVu(ctOffres().map(x => x[0]))); await p.waitForTimeout(300);
  const pos = () => p.evaluate(() => [document.querySelector('.nav').scrollTop, document.getElementById('navList').scrollLeft].map(Math.round).join());
  const put = v => p.evaluate(v => { document.querySelector('.nav').scrollTop = v; document.getElementById('navList').scrollLeft = v; }, v);
  let bouge = 0;
  for (const v of [0, 60, 99999]) { await put(v); const at = await pos(); if (at !== '0,0') bouge++;
    for (const x of await p.$$eval('#navList [data-go]', L => L.map(e => e.dataset.go))) { await p.evaluate(x => { go(x); document.querySelectorAll('dialog[open]').forEach(d => d.close()); }, x); ok(await pos() === at, `${x} : liste immobile (${at} -> ${await pos()})`); } }
  ok(bouge === 2, 'la liste défile bien à la main');
  ok(!errs.length, 'aucune erreur ' + errs.join(' | '));
  await b.close(); })();
