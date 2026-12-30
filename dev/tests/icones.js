// Icônes au choix : chaque icône s'affiche dans la fenêtre, clés sans doublon, choix gardé dans la fiche.
// Usage : node dev/tests/icones.js [largeur] [image.png]
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const w=+(process.argv[2]||420);
const p=await b.newPage({viewport:{width:w,height:900}});const E=[];p.on('pageerror',e=>E.push(e.message));
await p.goto('file://'+require('path').join(__dirname,'../../demo/index.html'));
const ok=(n,v)=>{console.log(v?'  ok ':'  KO ',n);if(!v)process.exitCode=1};
const d=await p.evaluate(()=>{const k=FP_ICONS.flatMap(g=>g[1].map(x=>x[0]));return{n:k.length,u:new Set(k).size,noms:new Set(FP_ICONS.flatMap(g=>g[1].map(x=>x[1]))).size,sans:k.filter(x=>!FP_SVG[x]),orph:Object.keys(FP_SVG).filter(x=>!k.includes(x))}});
console.log(JSON.stringify(d));ok('clés et noms sans doublon',d.n===d.u&&d.n===d.noms);ok('chaque icône a son dessin',!d.sans.length);
await p.evaluate(()=>{ctVu(ctOffres().map(x=>x[0]));document.querySelector('[data-me=nono]').click();go('unegen');[...document.querySelectorAll('[role=tab]')][2].click()});
await p.evaluate(()=>[...document.querySelectorAll('#view button')].find(x=>/^(Modifier|Remplir)/.test(x.textContent.trim()))?.click());
await p.waitForTimeout(300);
const k=await p.evaluate(()=>{let x=document.querySelector('[data-fp-ic]');if(!x)document.querySelector('[data-fp-add]')?.click();x=document.querySelector('[data-fp-ic]');x.click();return x.dataset.fpIc});
const r=await p.evaluate(()=>{const D=document.querySelector('.fp-icons');const B=[...D.querySelectorAll('[data-fp-set]')].filter(x=>x.dataset.fpSet);return{n:B.length,vides:B.filter(x=>{const g=x.querySelector('svg');if(!g)return 1;const r=g.getBoundingClientRect();return r.width<20||!g.getBBox().width}).map(x=>x.dataset.fpSet),deb:B.filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.dataset.fpSet),page:document.documentElement.scrollWidth-innerWidth,boite:D.querySelector('.fp-ic-body').scrollWidth-D.querySelector('.fp-ic-body').clientWidth}});
console.log(JSON.stringify(r));ok('toutes affichées',r.n===d.n&&!r.vides.length);ok('aucun débordement',r.page<=0&&r.boite<=0&&!r.deb.length);
if(process.argv[3]){await p.evaluate(()=>{const B=document.querySelector('.fp-ic-body');B.style.overflow='visible';B.parentElement.style.maxHeight='none';B.parentElement.style.position='absolute'});await p.locator('.fp-icons').screenshot({path:process.argv[3]});}
await p.evaluate(()=>document.querySelector('.fp-icons [data-fp-set="glycine"]').click());
ok('choix gardé',await p.evaluate(k=>FICHES.unegen[k].some(x=>x.ic==='glycine')&&!document.querySelector('.fp-icons').open,k));
ok('aucune erreur '+E.join(' | '),!E.length);await b.close()})()
