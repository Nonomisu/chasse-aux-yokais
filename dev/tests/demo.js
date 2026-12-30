// Version test (demo/index.html) : toutes les pages, vues par trois joueurs, sans erreur ni débordement.
// Usage : node dev/tests/demo.js [largeur]
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const w of [+(process.argv[2]||420)]){const c=await b.newContext({viewport:{width:w,height:900}}),p=await c.newPage();const E=[];p.on('pageerror',e=>E.push(e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&E.push(m.text()));
await p.goto('file://'+require('path').join(__dirname,'../../demo/index.html'));await p.evaluate(()=>ctVu(ctOffres().map(x=>x[0])));
const chk=async(n,shot)=>{await p.waitForTimeout(250);const o=await p.evaluate(()=>({o:document.documentElement.scrollWidth-innerWidth,t:/undefined|NaN|\[object/.exec(document.getElementById('view').innerText)?.[0],k:(document.body.innerText.match(/.{0,25}(khurdan|\biloh|yourte|\btribu\b|shaga|mongol).{0,25}/gi)||[])}));if(o.o>0||o.t||o.k.length)console.log(w,n,JSON.stringify(o));};
await chk('home',1);
for(const g of ['journal','profils','events','actualites','enquetes','search','unegen','hokkyoku']){await p.evaluate(g=>go(g),g);await chk(g,1);}
await p.evaluate(()=>go('journal'));await p.click('.yk-card');await chk('goryo',1);
await p.click('.yk .link[data-go="unegen"]');await chk('temoin');
for(const u of ['nono','jynette','eden']){await p.evaluate(u=>{go('home');document.querySelector(`[data-me=${u}]`).click()},u);
 for(const id of ['unegen','hokkyoku'])for(const v of ['jour','hist','fiche','liens']){await p.evaluate(([id,v])=>{go(id);const L=[...document.querySelectorAll('[role=tab]')];L[{jour:0,hist:1,fiche:2,liens:3}[v]].click()},[id,v]);await chk(`${u}-${id}-${v}`,u==='nono');
  if(v==='jour'){await p.evaluate(()=>document.querySelectorAll('#view details').forEach(d=>d.open=true));await chk(`${u}-${id}-jour-ouvert`,u==='nono');
    // toucher toutes les cases, menus, puces
    const n=await p.$$eval('#view input[type=checkbox]:not(:disabled)',l=>l.length);for(let i=0;i<n;i++){await p.evaluate(i=>{const x=[...document.querySelectorAll('#view input[type=checkbox]:not(:disabled)')][i];x?.click()},i);}await chk(`${u}-${id}-coche`);
    await p.evaluate(()=>document.querySelectorAll('#view select').forEach(s=>{if(!s.disabled&&s.options.length>1){s.selectedIndex=1;s.dispatchEvent(new Event('change',{bubbles:true}))}}));await chk(`${u}-${id}-listes`);}
  if(v==='hist'){await p.evaluate(()=>document.querySelector('.cal-day.filled')?.click());await chk(`${u}-${id}-jourpasse`)}}
 if(u==='eden'){await p.evaluate(()=>go('journal'));await p.click('.yk-card');console.log('MJ visible pour Eden :',await p.locator('.yk-mj').count());}}
console.log(w,'erreurs',E.length,[...new Set(E)].slice(0,8));await c.close();}
await b.close()})()
