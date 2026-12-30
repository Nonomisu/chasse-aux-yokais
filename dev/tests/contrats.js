// Appli complète avec une base simulée : contrats d'Unegen enregistrés et suivis en direct, actualités, fiche, journée, connexion.
// Usage : python3 -m http.server 8765 (à la racine du dépôt), puis node dev/tests/contrats.js [largeur]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = +(process.argv[2] || 420), MOCK = path.join(__dirname, 'mockfb');
const ok = (c, l) => { console.log((c ? '  ok  ' : '  ÉCHEC ') + l); if (!c) process.exitCode = 1; };
(async () => { const b = await chromium.launch(), errs = [];
  const seed = { 'access/nono@test.fr': { player: 'nono', role: 'admin' }, 'access/jynette@test.fr': { player: 'jynette', role: 'joueur' }, 'access/eden@test.fr': { player: 'eden', role: 'joueur' } };
  // Sans projet Firebase : un message et un lien vers la version test, rien d'autre.
  { const p = await b.newPage({ viewport: { width: W, height: 900 } }); await p.route(/fonts\.g|gstatic/, r => r.fulfill({ body: r.request().url().includes('firebasejs') ? fs.readFileSync(path.join(MOCK, r.request().url().split('/').pop())) : '', contentType: r.request().url().includes('firebasejs') ? 'application/javascript' : 'text/css' }));
    if (/apiKey: ""/.test(fs.readFileSync(path.join(__dirname, '../../firebase-config.js'), 'utf8'))) { await p.goto('http://localhost:8765/'); await p.waitForTimeout(500); ok(await p.isVisible('#login-msg a[href="demo/"]') && !(await p.isVisible('#login-btn')), 'base non reliée : lien vers la version test'); }
    await p.close(); }
  const ctx = await b.newContext({ viewport: { width: W, height: 900 }, hasTouch: W < 800 });
  const jour = async iso => ctx.clock.setFixedTime(new Date(iso + 'T15:00:00'));
  await ctx.route('https://www.gstatic.com/firebasejs/**', r => r.fulfill({ body: fs.readFileSync(path.join(MOCK, r.request().url().split('/').pop())), contentType: 'application/javascript' }));
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ body: 'export const FIREBASE_SDK = "x"; export const firebaseConfig = { apiKey: "test", projectId: "test" };', contentType: 'application/javascript' }));
  await ctx.route('**fonts.g*.com**', r => r.fulfill({ body: '', contentType: 'text/css' })); await ctx.route('https://api.open-meteo.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  const open = async (email, first) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(email + ' : ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(email + ' console : ' + m.text()); });
    await p.addInitScript(([e, s]) => { window.name = e; window.MOCK_EMAIL = e; if (s && !localStorage.getItem('mockdb')) localStorage.setItem('mockdb', JSON.stringify(s)); }, [email, first ? seed : null]);
    await p.goto('http://localhost:8765/'); await p.waitForTimeout(500); if (await p.isVisible('#login-btn')) await p.click('#login-btn'); await p.waitForTimeout(1200); return p; };
  const base = p => p.evaluate(() => JSON.parse(localStorage.getItem('mockdb'))), large = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await jour('2027-01-20');
  let n = await open('nono@test.fr', true);
  ok(await n.isHidden('#login') && /Compendium/.test(await n.textContent('h1')), 'Nono connecté, Compendium affiché');
  // Premier jour où un contrat est proposé (tirage de la date seule).
  const J = await n.evaluate(() => { for (let i = 0; i < 40; i++) { const l = ctJour('2027-01-18', 7 * i), S = ctSemaine(l).filter(([, x]) => x.sit !== 'solo'); if (S.length) return [S[0][1].at, S[0][0]]; } });
  await n.close(); await jour(J[0]); n = await open('nono@test.fr'); const k = J[1];
  let d = await base(n); ok(d['news/contrat:' + k]?.to === 'nono', 'nouvelle « contrat proposé » pour Nono (' + J[0] + ')');
  await n.evaluate(() => go('unegen')); await n.waitForTimeout(300);
  ok(await n.isVisible('dialog.ct-win[open]'), 'fenêtre du contrat à l\'ouverture de la fiche d\'Unegen');
  const j = await open('jynette@test.fr'); await j.evaluate(() => go('unegen')); await j.waitForTimeout(300);
  ok(!(await j.$('dialog.ct-win[open]')), 'pas de fenêtre pour Jynette');
  for (let i = 0; i < 4 && !(await n.$(`[data-ct-ok="${k}"]`)); i++) { await n.click('[data-ct-nav="1"]'); await n.waitForTimeout(100); }
  await n.click(`dialog [data-ct-ok="${k}"]`); await n.waitForTimeout(500);
  d = await base(n); const pris = d['shared/contrats']?.items?.[k];
  ok(pris?.st === 'cours' && pris.cible && pris.gils && pris.par && pris.d === J[0], 'contrat accepté enregistré en entier (shared/contrats)');
  if (await n.$('dialog.ct-win[open]')) await n.evaluate(() => ctBox.close());
  await n.evaluate(() => { state.unegen.view = 'contrats'; renderChar('unegen'); }); await n.click(`[data-ct-av="${k}:hokkyoku"]`); await n.waitForTimeout(700);
  d = await base(n); ok(d['shared/contrats'].items[k].av?.hokkyoku === true && d[`news/contrat:${k}:hokkyoku`]?.to === 'jynette', 'compagne ajoutée, nouvelle pour Jynette');
  await j.evaluate(() => { state.unegen.view = 'contrats'; renderChar('unegen'); }); await j.waitForTimeout(300);
  const vu = await j.textContent('.ct'); ok(vu.includes(pris.cible) && /Hokkyoku/.test(vu) && !(await j.$('[data-ct-fini], [data-ct-av]')), 'Jynette suit le contrat en direct, sans pouvoir le modifier');
  ok(await large(n) && await large(j), 'contrats : pas de débordement');
  await j.evaluate(() => go('events')); await j.waitForTimeout(200); ok(await j.$('.ct-bande'), 'contrat au calendrier de Jynette');
  await n.waitForTimeout(800); await n.close(); n = await open('nono@test.fr'); await n.evaluate(() => go('unegen')); await n.waitForTimeout(300);
  ok(!(await n.evaluate(k => ctOffres().some(([o]) => o === k), k)) && await n.evaluate(k => ctCours().some(([o]) => o === k), k), 'après rechargement : contrat en cours, plus jamais reproposé');
  ok(await n.evaluate(() => state.unegen.checked.has(CONTRACT_ACT)), 'activité « Contrat de chasse » cochée sur la fiche du jour');
  await n.evaluate(() => { ctBox?.close(); state.unegen.view = 'contrats'; renderChar('unegen'); }); await n.click(`[data-ct-fini="${k}:ok"]`); await n.waitForTimeout(500);
  d = await base(n); ok(d['shared/contrats'].items[k].st === 'fini' && d['shared/contrats'].items[k].gain > 0 && await n.evaluate(() => ctRep().pts) > 0, 'contrat rempli : gains et réputation enregistrés');
  await n.click(`[data-ct-reprend="${k}"]`); await n.waitForTimeout(400); d = await base(n); ok(d['shared/contrats'].items[k].st === 'cours' && !('res' in d['shared/contrats'].items[k]), 'remis en cours');
  // Actualités
  await n.evaluate(() => go('actualites')); await n.click('[data-actu-neuf] summary'); await n.fill('#actu-title', 'Lueurs sur le canal'); await n.click('#actu-add'); await n.waitForTimeout(500);
  d = await base(n); const a = Object.entries(d['shared/actualites']?.items || {})[0]; ok(a?.[1].title === 'Lueurs sur le canal', 'actualité enregistrée (shared/actualites)');
  await j.evaluate(() => go('home')); await j.waitForTimeout(300); ok(/Lueurs sur le canal/.test(await j.textContent('.actu-band')), 'titre au bandeau de Jynette');
  // Journée validée
  await n.evaluate(() => { ctBox?.close(); state.unegen.view = 'jour'; go('unegen'); }); await n.waitForTimeout(300); await n.click('#done-unegen'); await n.waitForTimeout(900);
  d = await base(n); const m = d['days/unegen/months/' + J[0].slice(0, 7)]?.[String(+J[0].slice(8))]; ok(m?.done === true, 'journée d\'Unegen enregistrée');
  ok(d['today/unegen'] && !JSON.stringify(d).includes('couples/'), 'résumé du jour écrit, aucun espace de couple');
  for (const pg of ['home', 'journal', 'profils', 'events', 'actualites', 'enquetes', 'search', 'unegen', 'hokkyoku']) { await n.evaluate(x => { ctBox?.close(); go(x); }, pg); await n.waitForTimeout(150); if (!await large(n)) ok(false, 'débordement : ' + pg); }
  for (const v of ['fiche', 'history', 'liens']) { await n.evaluate(v => { state.unegen.view = v; renderChar('unegen'); }, v); await n.waitForTimeout(250); if (!await large(n)) ok(false, 'débordement : ' + v); }
  const x = await open('eden@test.fr'); ok(await x.isHidden('#login'), 'Eden, sans personnage, entre aussi'); 
  ok(!errs.length, 'aucune erreur ' + [...new Set(errs)].slice(0, 5).join(' | '));
  await b.close(); })();
