// Chasse aux Yokais — logique de l'appli (générée depuis l'aperçu, voir dev/build.py).
const ONIBI = '<svg class="onibi" viewBox="0 0 18 22" aria-hidden="true"><path fill="currentColor" fill-opacity=".32" d="M9 21.5c-4.4 0-7.3-3-7.3-6.7 0-3.6 2.9-5.5 4.9-8C8.3 4.6 8.7 2.6 8 .6c3.3 1.8 5.4 4.9 4.9 8.3 1.3-.4 2.2-1.3 2.6-2.5 1.2 2 1.9 4.2 1.9 6.9 0 4.6-3.7 8.2-8.4 8.2z"/><path fill="currentColor" d="M9 20c-3.3 0-5.4-2.3-5.4-5.1 0-2.8 2.2-4.2 3.8-6.1C8.6 7.3 9.2 5.6 8.8 3.4c2.4 1.5 3.6 3.9 3.2 6.4 1-.2 1.7-.8 2.1-1.7.8 1.4 1.2 3 1.2 4.9 0 3.9-2.8 7-6.3 7z"/><path d="M8.8 3.4C8 2.4 8.3 1.2 9.4 1.1" fill="none" stroke="currentColor" stroke-width=".9" stroke-linecap="round"/><ellipse cx="9" cy="15.4" rx="2.6" ry="3" fill="#f2fffd" fill-opacity=".85"/><circle cx="15.6" cy="3.4" r=".9" fill="currentColor" fill-opacity=".75"/><circle cx="2.6" cy="6.2" r=".6" fill="currentColor" fill-opacity=".55"/></svg>';   // feu follet japonais
const THEMES = {
  yokai: { cls: 't-yokai', bg:'#0b1517', gold:'#8fe6de', text:'#e2f4f2', dim:'#8aa6a4', rule:'rgba(143,230,222,.34)', display:'"Cinzel", serif', glyph:ONIBI },
  // Hokkyoku : glyphe onibi (feu follet japonais), petite flamme turquoise lumineuse.
  spectre:  { cls: 't-spectre', bg:'#0b1517', gold:'#8fe6de', text:'#e2f4f2', dim:'#8aa6a4', rule:'rgba(143,230,222,.34)', display:'"Cinzel", serif', glyph:ONIBI },
  unegen: { cls: 't-unegen', bg:'#0b1118', gold:'#a9d4e6', text:'#e9e6df', dim:'#95a1ad', rule:'rgba(169,212,230,.22)', display:'"Germania One", serif', glyph:'ᚢ' },
};
const CATS = { quotidien:'Quotidien', metier:'Charge & métier', liens:'Liens' };
// Catégories repliées (par personnage), gardées sur cet appareil.
const FOLDED = (() => { try { return new Set(JSON.parse(localStorage.getItem('rp-folded') || '[]')); } catch { return new Set(); } })();
const withOpen = new Set();   // sélecteurs « Avec d'autres personnages ? » ouverts (le temps de la session)
const isFolded = (id, k) => FOLDED.has(id + ':' + k);
const setFolded = (id, k, on) => { on ? FOLDED.add(id + ':' + k) : FOLDED.delete(id + ':' + k); try { localStorage.setItem('rp-folded', JSON.stringify([...FOLDED])); } catch {} };
// Catégories propres à un personnage (c.customCats) et activités déplacées d'une catégorie à l'autre (c.actCat),
// enregistrées sur la fiche du personnage.
const catsOf = c => [...Object.keys(CATS), ...(c.customCats || []).map(x => x.key)];
const catLabel = (c, k) => c.catNames?.[k] || CATS[k] || c.customCats?.find(x => x.key === k)?.label || k;   // c.catNames : noms changés des catégories de base
const renameCat = (c, k, v) => { const x = c.customCats?.find(y => y.key === k); if (x) x.label = v; else if (v === CATS[k]) delete c.catNames?.[k]; else (c.catNames ||= {})[k] = v; };
const pullAct = (c, a) => Object.values(c.acts).forEach(l => { const i = l.indexOf(a); if (i >= 0) l.splice(i, 1); });
const moveAct = (c, a, k) => { pullAct(c, a); (c.acts[k] ||= []).push(a); (c.actCat ||= {})[a] = k; };
const applyActLayout = c => Object.entries(c.actCat || {}).forEach(([a, k]) => {
  if (!catsOf(c).includes(k) || !Object.values(c.acts).some(l => l.includes(a))) return;
  pullAct(c, a); (c.acts[k] ||= []).push(a);
});
const APP_NAME = 'Chasse aux Yokais';
// ── Joueurs ────────────────────────────────────────────────────────────────
// id : identifiant technique (ne jamais le changer une fois des données saisies)
// color : bande des récaps Discord
// mj : maître du jeu par défaut ; l'admin en ajoute ou en retire dans « Administration · joueurs » (players/{id}.mj)
const PLAYERS = [
  { id:'nono',    name:'Nono',    color:'#4f8fd6', admin:true, mj:true },
  { id:'jynette', name:'Jynette', color:'#e38fa8', mj:true },
  { id:'eden',    name:'Eden',    color:'#5fb37a' },
  { id:'lou',     name:'Lou',     color:'#e0a050' },
  { id:'idriss',  name:'Idriss',  color:'#46b5b0' },
];

// ── Groupes (menu et filtres) ──────────────────────────────────────────────
const GROUP_DEFS = [
  { id:'Chasseurs', glyph:ONIBI },
];
const GROUPS = GROUP_DEFS.map(g => g.id);

// ── Personnages ────────────────────────────────────────────────────────────
// gender : 'm' ou 'f' (accords des textes : « Inspiré » / « Inspirée »…)
// mirror : fiche tenue dans Journée RP et recopiée chaque jour dans Chasse aux Yokais par le service du VPS (lecture seule ici)
// acts : activités de base, par catégorie ; chaque joueur peut ensuite en ajouter ou en retirer dans l'appli
const C = [
  { id:'unegen', name:'Unegen', surname:'Haragin', groups:['Chasseurs'], theme:'unegen', player:'nono', gender:'m', acts:{
    quotidien:['Entraînement physique','Baignade','Repos dans la clairière','Tourisme et Découverte'],
    metier:['Contrat de chasse','Troc','Commerce à Kugane','Navigation'] } },
  { id:'hokkyoku', name:'Hokkyoku', surname:'Asako', groups:['Chasseurs'], theme:'spectre', player:'jynette', gender:'f', acts:{} },
];

// Tranches horaires approximatives ; la journée RP commence à l'aube (5 h).
const SLOTS = [
  { id:'aube', label:'Aube', hint:'5 h – 8 h', icon:'aube' },
  { id:'matin', label:'Matin', hint:'8 h – 12 h', icon:'matin' },
  { id:'midi', label:'Midi', hint:'12 h – 14 h', icon:'midi' },
  { id:'aprem', label:'Après-midi', hint:'14 h – 18 h', icon:'aprem' },
  { id:'soir', label:'Soirée', hint:'18 h – 22 h', icon:'soir' },
  { id:'nuit', label:'Nuit', hint:'22 h – 5 h', icon:'nuit' },
];
// Petites icônes au trait, dessinées dans la couleur du thème.
const ICONS = {
  pin:   '<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/>',
  aube:  '<path d="M3 18h18"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 6v3M5.6 9.6l2 2M18.4 9.6l-2 2"/>',
  matin: '<circle cx="12" cy="13" r="3.5"/><path d="M12 5v2.5M12 18.5V21M4 13h2.5M17.5 13H20M6.3 7.3l1.8 1.8M15.9 16.9l1.8 1.8M17.7 7.3l-1.8 1.8M8.1 16.9l-1.8 1.8"/>',
  midi:  '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/>',
  aprem: '<circle cx="9" cy="10" r="3.5"/><path d="M9 3v1.5M3 10h1.5M4.8 5.8l1 1M13.2 5.8l-1 1"/><path d="M10 19h8a3 3 0 0 0 0-6 4.5 4.5 0 0 0-8.3 1.6A2.2 2.2 0 0 0 10 19z"/>',
  soir:  '<path d="M3 17h18M7 21h10"/><path d="M7 17a5 5 0 0 1 10 0"/><path d="M12 3v5M9.8 6l2.2 2.2L14.2 6"/>',
  nuit:  '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/><path d="M17 4l.6 1.4L19 6l-1.4.6L17 8l-.6-1.4L15 6l1.4-.6z"/>',
};
Object.assign(ICONS, {
  clouds:  '<path d="M7 18h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.4 1.8A3.2 3.2 0 0 0 7 18z"/>',
  fog:     '<path d="M4 9h16M6 13h12M4 17h16"/>',
  wind:    '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>',
  rain:    '<path d="M7 14h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.4 1.8A3.2 3.2 0 0 0 7 14z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
  thunder: '<path d="M7 13h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.4 1.8A3.2 3.2 0 0 0 7 13z"/><path d="M12.5 13l-2 4h3l-2 4"/>',
});
ICONS.lock = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
ICONS.temp = '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7.5"/><circle cx="12" cy="17.5" r="1.2"/>';
ICONS.snow = '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.8 4.6 12 6.4l2.2-1.8M9.8 19.4 12 17.6l2.2 1.8"/>';
ICONS.ground = '<path d="M3 19c3-2.2 6-2.2 9 0s6 2.2 9 0"/><path d="M12 4v9M8.1 6.2l7.8 4.6M8.1 10.8l7.8-4.6"/>';
ICONS.dice = '<path d="M7 9c-1.5-3.5 1-6 4-5.5 2 .3 2.6 1.5 4.5 1.4 3-.2 5 2.2 4.4 5-.3 1.4-1 2.2-.9 3.4.2 1.5 1.2 2.4.8 4-.7 2.6-3.7 3.6-6.2 2.8-1.4-.4-2.1-1.2-3.6-1.1-2 .2-3.2 1.4-5.2.5C2.6 18.4 2 16 3.4 14.2c.8-1 1.8-1.4 2-2.6.2-1-.1-1.7 1.6-2.6z"/><circle cx="12" cy="12" r="2.2"/>';
ICONS.hourglass = '<path d="M6 2h12M6 22h12M7 2c0 5 5 6.5 5 10s-5 5-5 10M17 2c0 5-5 6.5-5 10s5 5 5 10"/><path d="M9 19.5c1-1.2 2-1.7 3-1.7s2 .5 3 1.7"/>';
ICONS.flame = '<path d="M12 2.5c.6 3.6 6 6.2 6 11.5a6 6 0 0 1-12 0c0-2.8 1.4-4.7 2.8-5.9.2 2.1 1.1 3.4 2.4 3.9-.3-3.6.2-6.6.8-9.5z"/><path d="M12 21a2.5 2.5 0 0 1-2.5-2.5c0-1.6 1.3-2.6 2.5-4 1.2 1.4 2.5 2.4 2.5 4A2.5 2.5 0 0 1 12 21z"/>';
ICONS.globe = '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.3 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.3-3.8-8.5s1.2-6.1 3.8-8.5z"/>';
ICONS.route = '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>';
ICONS.warn = '<path d="M12 3.5 21.5 20h-19z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r=".6" style="fill:currentColor"/>';
ICONS.users = '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.4 3-5.3 6-5.3s5.4 1.9 6 5.3"/><circle cx="16.8" cy="8.8" r="2.6"/><path d="M16.5 14.3c2.4.2 4 1.8 4.5 4.6"/>';
ICONS.calendar = '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/>';
ICONS.box = '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>';
ICONS.search = '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>';
ICONS.map = '<path d="M3.5 6.5l5-2 7 2.5 5-2v13l-5 2-7-2.5-5 2z"/><path d="M8.5 4.5v13M15.5 7v13"/>';
ICONS.flag = '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>';
ICONS.zone = '<path d="M3 19 9.5 8l4 6.5 2.5-4L21 19z"/>';
ICONS.star = '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>';
ICONS.camera = '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>';
ICONS.plus = '<path d="M12 5v14M5 12h14"/>';
ICONS.minus = '<path d="M5 12h14"/>';
ICONS.gear = '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5"/><circle cx="12" cy="12" r="6.2"/>';
ICONS.pencil = '<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M13.5 7l3 3"/>';
ICONS.trash = '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>';
ICONS.check = '<path d="M5 12.5l4.5 4.5L19 7.5"/>';
ICONS.checks = '<path d="M2.5 12.5 6.5 16.5 14 8M10 15.5l1 1L21.5 6"/>';
ICONS.cross = '<path d="M6 6l12 12M18 6 6 18"/>';
ICONS.foldall = '<path d="M7 10l5-5 5 5M7 19l5-5 5 5"/>';
ICONS.unfoldall = '<path d="M7 5l5 5 5-5M7 14l5 5 5-5"/>';
ICONS.dice = '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" style="fill:currentColor"/><circle cx="15" cy="15" r="1" style="fill:currentColor"/><circle cx="15" cy="9" r="1" style="fill:currentColor"/><circle cx="9" cy="15" r="1" style="fill:currentColor"/>';
ICONS.heartbeat = '<path d="M3 12h4l2-4 3 8 2-5 1.5 1H21"/>';
ICONS.brain = '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h1V4H9zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3h-1V4h1z"/>';
ICONS.cake = '<path d="M4 20h16v-7H4z"/><path d="M4 15.5c2 1.3 4 1.3 6 0s4-1.3 6 0 3 1.3 4 0"/><path d="M12 13V9.5M12 7.5c-.9-.9-.9-2 0-3.5.9 1.5.9 2.6 0 3.5z"/>';
ICONS.ring = '<circle cx="12" cy="14.5" r="6"/><path d="M9.5 4.5h5L16 7l-4 2.5L8 7z"/>';
ICONS.target = '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>';
ICONS.eye = '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
// Icônes des états de nuit
ICONS.ghost = '<path d="M6 20V10a6 6 0 0 1 12 0v10l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5z"/><circle cx="10" cy="10" r=".9" style="fill:currentColor"/><circle cx="14" cy="10" r=".9" style="fill:currentColor"/>';
ICONS.wakeful = '<path d="M2 13s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 13 2 13z"/><circle cx="12" cy="13" r="2.6"/><path d="M12 2v2.5M5.5 4.5l1.3 2M18.5 4.5l-1.3 2"/>';
ICONS.zigzag = '<path d="M3 8l3-3 3 3 3-3 3 3 3-3 3 3M3 16l3-3 3 3 3-3 3 3 3-3 3 3"/>';
ICONS.cuddle = '<circle cx="8" cy="7" r="2.6"/><circle cx="16" cy="7" r="2.6"/><path d="M3.5 20c0-4 2-7 4.5-7 1.6 0 2.8.9 4 2.6 1.2-1.7 2.4-2.6 4-2.6 2.5 0 4.5 3 4.5 7"/>';
ICONS.feather = '<path d="M20 4c-7 0-12 5-12 12v4M8 16h6M10 12h7c2-2 3-5 3-8"/>';
ICONS.clock = '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>';
ICONS.bell = '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>';
ICONS.phone = '<path d="M7 3h4l1.5 5-2.5 1.5a11 11 0 0 0 4.5 4.5L16 11.5l5 1.5v4a2 2 0 0 1-2 2A16 16 0 0 1 5 5a2 2 0 0 1 2-2z"/>';
ICONS.pin = '<path d="M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>';
ICONS.disc = '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 6.2a5.8 5.8 0 0 1 5.8 5.8"/>';
ICONS.scroll = '<path d="M7 4h11v13a3 3 0 0 1-3 3H6"/><path d="M7 4a2 2 0 0 0-2 2v11a3 3 0 1 1-2 1h9v0a3 3 0 0 0 3 2"/><path d="M9 8.5h6M9 12h6"/>';
ICONS.torii = '<path d="M3 5c6 1.6 12 1.6 18 0M4.5 9.5h15M7.5 6.2V21M16.5 6.2V21M12 6.4v3"/>';
ICONS.lantern = '<path d="M9 5h6M9 19h6M12 2v3M12 19v3"/><path d="M8 5c-4 4-4 10 0 14M16 5c4 4 4 10 0 14M5.5 10h13M5.5 14h13"/>';
ICONS.book = '<path d="M12 6c-2.5-1.8-5.5-2-8.5-1.5v14c3-.5 6-.3 8.5 1.5 2.5-1.8 5.5-2 8.5-1.5v-14C17.5 4 14.5 4.2 12 6z"/><path d="M12 6v14"/>';
const icon = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
// Tranche proposée par défaut : celle choisie la dernière fois, sinon un indice du libellé.
const lastSlot = {};
const guessSlot = label => lastSlot[label] || (/nuit/i.test(label) ? ['nuit'] : /méditation/i.test(label) ? ['aube'] : null);
// Une activité peut couvrir plusieurs périodes : on les regroupe en une plage pour le résumé.
const spanOf = ids => {
  const idx = SLOTS.map((x, i) => ids.includes(x.id) ? i : -1).filter(i => i >= 0);
  if (!idx.length) return { key:'none', order:99, label:'Sans heure', hint:'', icon:'' };
  const first = SLOTS[idx[0]], last = SLOTS[idx[idx.length - 1]];
  const contiguous = idx[idx.length - 1] - idx[0] === idx.length - 1;
  if (idx.length === 1) return { key:first.id, order:idx[0], label:first.label, hint:first.hint, icon:first.icon };
  return contiguous
    ? { key:idx.join('-'), order:idx[0], label:`${first.label} → ${last.label}`, hint:`${first.hint.split(' – ')[0]} – ${last.hint.split(' – ')[1]}`, icon:first.icon }
    : { key:idx.join('-'), order:idx[0], label:idx.map(i => SLOTS[i].label).join(' + '), hint:'', icon:first.icon };
};

// État local de l'aperçu (non enregistré)
// Lieux du jour proposés par personnage (on peut en ajouter depuis la fiche).
const GROUP_PLACES = ['Shirogane', 'Kugane'];
const PLACES_OF = { unegen:[...GROUP_PLACES, 'Chez Unegen'], hokkyoku:[...GROUP_PLACES, 'Chez Hokkyoku'] };
const PLACES = Object.fromEntries(C.map(c => [c.id, PLACES_OF[c.id] || GROUP_PLACES]));
const initPlaces = () => C.forEach(c => {
  const list = PLACES[c.id] || [];
  c.places = list.filter(pl => PLACE_REGION[pl]);
  const regs = list.map(pl => PLACE_REGION[pl] || REGION_NAME[pl]).filter(Boolean);
  // Régions masquées par défaut sur certaines fiches ; elles restent ajoutables depuis « Autres ».
  const hidden = HIDDEN_REGIONS[c.id] || [];
  c.regions = REGION_ORDER.filter(r => !hidden.includes(r));
});
const state = {}; C.forEach(c => state[c.id] = { mood:'', checked:new Set(), specials:[], slots:{}, places:new Set(), done:false });
let current = 'home', filter = 'all', groupFilter = 'all';
// Droits : chacun modifie ses personnages, et ne fait que lire ceux de l'autre.
// « me » vient du compte Google connecté (fixé par sync.js avant le premier affichage).
let me = null;
const PLAYER_NAME = Object.fromEntries(PLAYERS.map(p => [p.id, p.name]));
// Admin : rôle lu dans Firestore par sync.js (window.RP_ADMIN) ; dans l'aperçu, celui de la config.
const isAdminMe = () => window.RP_ADMIN ?? !!PLAYERS.find(p => p.id === me)?.admin;
// ---------- Nouvelles : ce que l'autre joueur a ajouté sur vos personnages ----------
const NEWS = [];   // { to, text, charId, key, read, at (heure de création) }
let newsDayOpen = false;   // menu « Nouvelles du jour » ouvert ou replié (garde l'état entre deux affichages)
const playerOf = id => C.find(c => c.id === id)?.player;
const notify = (from, to, text, key) => {
  if (!isChar(to) || playerOf(from) === playerOf(to)) return;          // seulement d'un joueur à l'autre
  if (NEWS.some(n => n.key === key)) return;
  NEWS.unshift({ to: playerOf(to), text, charId: to, key, read: false, src: from, at: Date.now() });
};
const queName = n => (/^[aeiouéèh]/i.test(n) ? "qu'" : 'que ') + n;
const deName = n => (/^[aeiouéèh]/i.test(n) ? "d'" : 'de ') + n;
const pickLine = (list, key) => list[Math.floor(seeded(key) * list.length)];
// Retire les nouvelles du jour devenues fausses (nuit annulée, partenaire changé, protection cochée).
const dropNews = keys => { for (let i = NEWS.length - 1; i >= 0; i--) if (keys.includes(NEWS[i].key)) NEWS.splice(i, 1); window.RP_SYNC?.dropNews(keys); };
// ---------- Activités communes : d'autres personnages de l'appli cochés sur une activité (withActs[activité] = [ids]) ----------
const withOf = (wa, l) => (wa?.[l] || []).filter(isChar);
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];
const withTxt = (wa, l) => (w => w.length ? ' avec ' + andList(w.map(nameOf)) : '')(withOf(wa, l));
const withKey = (id, other, l) => 'with:' + keyOf(rpDay) + ':' + id + ':' + other + ':' + l;
// Pas d'activité commune sur un voyage (il a sa section).
const canShareAct = l => l !== 'Voyage' ;
const setWith = (id, l, other, on, quiet = false) => {
  const s = state[id], cur = new Set(withOf(s.withActs, l));
  on ? cur.add(other) : cur.delete(other);
  s.withActs ||= {};
  if (cur.size) s.withActs[l] = [...cur]; else delete s.withActs[l];
  if (on && !quiet) notify(id, other, `${nameOf(id)} a noté « ${l} » avec ${nameOf(other)}.`, withKey(id, other, l));
  else dropNews([withKey(id, other, l)]);
};
// Activités où un autre personnage (fiche validée) a mentionné celui-ci aujourd'hui.
const sharedActsOf = id => C.filter(x => x.id !== id && state[x.id]?.done).flatMap(x => Object.entries(state[x.id].withActs || {})
  .filter(([l, ids]) => ids.includes(id) && state[x.id].checked?.has(l) && !state[x.id].withFrom?.[l]).map(([l, ids]) => ({ from: x.id, act: l, others: ids.filter(o => o !== id && isChar(o)) })));
const sharedActsHtml = (id, canJoin) => {
  const L = sharedActsOf(id), E = evActsOf(id); if (!L.length && !E.length) return '';
  const evItems = E.map(x => `<div class="shared-item"><span>${icon(evType(x.e.type).icon)}Évènement RP : « ${esc(x.e.text)} »${goingOf(x.e).length > 1 ? ` avec ${esc(andList(goingOf(x.e).filter(o => o !== id).map(nameOf)))}` : ''}.</span>
    ${canJoin ? state[id].checked.has(x.act) ? '<small class="joined">✓ Sur la fiche</small>' : `<button type="button" class="join-btn" data-ev-act="${x.evId}">${icon('plus')}L'ajouter à la fiche ${deName(nameOf(id))}</button>` : ''}</div>`).join('');
  return `<div class="shared-acts"><p class="shared-h">${icon('users')}Activités communes du jour</p>${evItems}${L.map(a => `<div class="shared-item"><span>${esc(nameOf(a.from))} a noté « ${esc(a.act)} » avec ${esc(andList([nameOf(id), ...a.others.map(nameOf)]))}.</span>
    ${canJoin ? state[id].checked.has(a.act) ? '<small class="joined">✓ Sur la fiche</small>' : `${joinPickHtml(id, a)}<button type="button" class="join-btn" data-join-from="${a.from}" data-join-act="${esc(a.act)}">${icon('plus')}L'ajouter à la fiche ${deName(nameOf(id))}</button>` : ''}</div>`).join('')}</div>`;
};
// Reprend l'activité d'un autre personnage : cochée (en activité spéciale si elle n'est pas dans la liste), mêmes moments, mêmes personnages.
// Avant de reprendre une activité commune, on peut retirer des personnages proposés (l'auteur reste toujours).
const joinSkip = {};   // 'personnage|auteur|activité' → personnages retirés
const joinSkipOf = (id, from, l) => joinSkip[id + '|' + from + '|' + l] ||= new Set();
const joinPickHtml = (id, a) => { if (!a.others.length) return ''; const skip = joinSkipOf(id, a.from, a.act);
  return `<div class="join-pick" role="group" aria-label="Avec qui ?"><small>Avec :</small><span class="join-fixed">${esc(nameOf(a.from))}</span>${a.others.map(o =>
    `<button type="button" data-jp-who="${esc(o)}" data-jp-from="${a.from}" data-jp-act="${esc(a.act)}" aria-pressed="${!skip.has(o)}">${esc(nameOf(o))}</button>`).join('')}</div>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-jp-who]'); if (!b || !isChar(current)) return;
  const skip = joinSkipOf(current, b.dataset.jpFrom, b.dataset.jpAct), w = b.dataset.jpWho; skip.has(w) ? skip.delete(w) : skip.add(w);
  const y = window.scrollY; renderChar(current); window.scrollTo({ top: y }); });
const joinAct = (id, from, l) => {
  const skip = joinSkipOf(id, from, l);
  const s = state[id], c = C.find(x => x.id === id);
  if (!allActs(c).includes(l) && !s.specials.includes(l)) s.specials.push(l);
  s.checked.add(l);
  if (!s.slots[l] && state[from].slots?.[l]?.length) s.slots[l] = [...state[from].slots[l]];
  const told = new Set([playerOf(id)]);   // une seule nouvelle par joueur
  // Reprise : seul l'auteur est prévenu ; les autres personnages ont déjà eu la proposition de l'auteur (pas de nouvelle proposition).
  (s.withFrom ||= {})[l] = from;
  [from, ...withOf(state[from].withActs, l).filter(o => o !== id && !skip.has(o))].forEach(o => { setWith(id, l, o, true, o !== from || told.has(playerOf(o))); told.add(playerOf(o)); });
  saveComplement(id);
};
const clearWith = (id, l) => { const s = state[id]; withOf(s.withActs, l).forEach(o => dropNews([withKey(id, o, l)])); if (s.withActs) delete s.withActs[l]; if (s.withFrom) delete s.withFrom[l]; };
// ---------- Compléments des fiches recopiées de Journée RP ----------
// La fiche vient de Journée RP (lecture seule ici) ; son joueur peut y ajouter, dans cette appli seulement, les personnages
// présents sur une activité, les activités communes reprises d'autres fiches, et des activités propres au groupe.
// Enregistré à part (extras/{id}/months/{AAAA-MM}), jamais écrasé par la recopie, jamais renvoyé vers Journée RP.
const canComplete = id => isMirror(id) && playerOf(id) === me;
// Activités du jour venues de Journée RP (le reste a été ajouté ici).
const mirrorBase = id => new Set(window.RP_SYNC?.rawToday?.(id)?.checked?.$set || []);
const extraOf = id => {
  const s = state[id], base = mirrorBase(id), added = [...s.checked].filter(l => !base.has(l));
  return { added, slots: Object.fromEntries(added.filter(l => s.slots?.[l]?.length).map(l => [l, [...s.slots[l]]])), withActs: JSON.parse(JSON.stringify(s.withActs || {})), withFrom: { ...(s.withFrom || {}) },
    joinedOf: { ...(s.joinedOf || {}) } };
};
const saveComplement = id => { if (canComplete(id)) window.RP_SYNC?.saveExtra?.(id, extraOf(id)); };
const complOpen = new Set();
const withPickHtml = (id, label, attr) => { const withIds = withOf(state[id].withActs, label), fold = attr === 'x' ? 'data-xwith-fold' : 'data-with-fold';
  return `<details class="with-pick" ${fold}="${esc(label)}" ${(attr === 'x' ? complOpen : withOpen).has(id + ':' + label) ? 'open' : ''}>
    <summary>${icon('users')}<span>${withIds.length ? 'Avec ' + esc(andList(withIds.map(nameOf))) : 'Avec d\'autres personnages ?'}</span></summary>
    <div class="place-list subs" role="group" aria-label="Personnages présents">${C.filter(x => x.id !== id).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
      .map(x => `<button type="button" data-${attr === 'x' ? 'xshare' : 'share'}-act="${esc(label)}" data-${attr === 'x' ? 'xshare' : 'share'}="${x.id}" aria-pressed="${withIds.includes(x.id)}">${esc(x.name)}</button>`).join('')}</div></details>`; };
const complementHtml = id => {
  if (!canComplete(id)) return '';
  const s = state[id], c = C.find(x => x.id === id), base = mirrorBase(id), acts = [...s.checked].filter(canShareAct);
  return `<section class="compl"><p class="shared-h">${icon('users')}Compléments pour le groupe</p>
    <p class="reserved">La fiche vient de Journée RP. Ici, tu ajoutes seulement ce qui concerne le groupe ; Journée RP n'est pas modifié.</p>
    ${acts.map(l => `<div class="compl-act"><p class="compl-name">${esc(l)}${base.has(l) ? '' : ` <small>· ajoutée ici</small> <button type="button" class="link small" data-xdel="${esc(l)}" aria-label="Retirer ${esc(l)}">Retirer</button>`}</p>
      ${withPickHtml(id, l, 'x')}</div>`).join('') || '<p class="reserved">Aucune activité pour l\'instant aujourd\'hui.</p>'}
    <div class="special-row"><input type="text" id="xadd-${id}" data-list="xacts-${id}" placeholder="Ajouter une activité du groupe" enterkeyhint="done">
      <button type="button" class="btn" data-xadd="${id}">Ajouter</button></div>
    <datalist id="xacts-${id}">${allActs(c).filter(l => !s.checked.has(l) && l !== 'Voyage').map(l => `<option value="${esc(l)}">`).join('')}</datalist></section>`;
};
document.addEventListener('toggle', e => { const d = e.target; if (!d.matches?.('details[data-xwith-fold]')) return; const k = current + ':' + d.dataset.xwithFold; d.open ? complOpen.add(k) : complOpen.delete(k); }, true);
document.addEventListener('click', e => {
  const id = current; if (!canComplete(id)) return;
  const sh = e.target.closest('[data-xshare]'), del = e.target.closest('[data-xdel]'), add = e.target.closest('[data-xadd]'), join = e.target.closest('.compl-join');
  if (sh) { setWith(id, sh.dataset.xshareAct, sh.dataset.xshare, sh.getAttribute('aria-pressed') !== 'true'); saveComplement(id); return renderChar(id); }
  if (del) { const l = del.dataset.xdel, s = state[id]; s.checked.delete(l); delete s.slots[l]; clearWith(id, l); s.specials = s.specials.filter(x => x !== l); saveComplement(id); return renderChar(id); }
  if (add) { const f = document.getElementById('xadd-' + id), l = f.value.trim(); if (!l) return f.focus();
    const s = state[id], c = C.find(x => x.id === id); if (!allActs(c).includes(l) && !s.specials.includes(l)) s.specials.push(l);
    s.checked.add(l); saveComplement(id); return renderChar(id); }
});
document.addEventListener('keydown', e => { if (e.target.id?.startsWith?.('xadd-') && e.key === 'Enter') { e.preventDefault(); document.querySelector(`[data-xadd="${e.target.id.slice(5)}"]`)?.click(); } });

// ==== Humeurs : code commun à toutes les applis (garder les copies identiques) ====
// L'humeur du jour est une phrase libre (« Tendu après le conseil, apaisé par une chevauchée… »). Pour les statistiques et la
// frise du wrap, on y repère des mots d'humeur, rangés en grandes familles (masculin, féminin, pluriel). Une phrase peut relever de
// plusieurs familles ; un mot n'est reconnu qu'en début de mot (« détendu » ne compte pas comme « tendu »).
const MOOD_FAMILIES = [
  { id: 'serenite', label: 'Sérénité', color: '#7fb3a6', stems: ['serein', 'seren', 'sérén', 'satisf', 'apais', 'calme', 'paisib', 'tranquil', 'détend', 'zen(?!\\p{L})', 'reposé', 'soulag', 'confiant'] },
  { id: 'joie', label: 'Joie', color: '#e7c35a', stems: ['joyeu', 'joie', 'heureu', 'enjou', 'entrain', 'rieu', 'gaie?s?(?!\\p{L})', 'ravie?s?(?!\\p{L})', 'content', 'enthousias', 'euphori', 'amusé', 'radieu', 'guilleret', 'jovial', 'ri(?:t|ait|re)(?!\\p{L})', 'fier', 'fière'] },
  { id: 'tendresse', label: 'Tendresse', color: '#e38fa8', stems: ['tendr', 'amoureu', 'câlin', 'affectueu', 'complice', 'attendri', 'chaleureu', 'aimant', 'romantique'] },
  { id: 'determination', label: 'Détermination', color: '#c96f4a', stems: ['détermin', 'motiv', 'concentr', 'résolu', 'décidé', 'ambiti', 'combati', 'focalis', 'acharn', 'volontaire', 'impatient'] },
  { id: 'fatigue', label: 'Fatigue', color: '#b5a37c', stems: ['fatigu', 'épuis', 'lasse?s?(?!\\p{L})', 'éreint', 'crevé', 'exténu', 'somnol', 'vidé', 'courbatu', 'harassé', 'endolori'] },
  { id: 'tension', label: 'Tension', color: '#8a7f9e', stems: ['tendue?s?(?!\\p{L})', 'nerveu', 'inquie', 'inquiè', 'anxi', 'préoccup', 'stress', 'angoiss', 'crisp', 'méfian', 'sur (?:ses|leurs) gardes', 'tourment', 'troublé', 'perturb', 'mal à l[\'’]aise', 'gêné'] },
  { id: 'colere', label: 'Colère', color: '#c0504d', stems: ['irrit', 'agac', 'colère', 'furi', 'frustr', 'énerv', 'rageu', 'exaspér', 'grognon', 'contrari', 'bougon', 'vexé', 'ronchon', 'excédé', 'mauvaise humeur'] },
  { id: 'melancolie', label: 'Mélancolie', color: '#6f7fa6', stems: ['trist', 'mélancol', 'nostalg', 'pensi', 'seule?s?(?!\\p{L})', 'morose', 'abattu', 'déprim', 'songeu', 'chagrin', 'abattue', 'blessé', 'perdu', 'vide(?!\\p{L})', 'cafard'] },
];
MOOD_FAMILIES.forEach(f => { f.re = new RegExp('(?<!\\p{L})(?:' + f.stems.join('|') + ')', 'iu'); });
const moodFams = text => text ? MOOD_FAMILIES.filter(f => f.re.test(String(text))) : [];
// Familles d'humeur d'une liste de phrases, de la plus fréquente à la moins fréquente : [[libellé, nombre]].
const moodTally = texts => tally(texts.flatMap(t => moodFams(t).map(f => f.label)));
const moodFamOf = label => MOOD_FAMILIES.find(f => f.label === label) || null;
// ==== Fin du code commun des humeurs ====
// ---------- Actualités : bandeau de titres sur le Compendium, articles de journal sur leur page ----------
// shared/actualites = { items: { id: { title, desc, c (personnage qui l'annonce), anon (anonyme), p (joueur), at } } } (anciennes : text).
// items[id].fil : { clé: { k: 'a' (action) ou 's' (suite écrite par un MJ), t (texte), avec: { perso: jour }, c (perso de l'auteur), n (nouveau titre), p, at, j (jour RP) } }.
// Le bandeau de l'accueil ne montre que les titres ; la page « Actualités » montre les articles, façon journal. Les personnages y répondent par des
// actions (seuls, à plusieurs, ou simples propositions), un MJ y écrit les suites. Chaque joueur publie une actualité : un titre et un texte facultatif. Elle reste en ligne tant que
// personne ne l'archive (demande de Nono : pas de disparition au bout de 3 jours). L'auteur, un MJ ou l'admin peut l'archiver (arch : date),
// la remettre à la une ou la supprimer. Elle peut être anonyme : personne ne voit qui l'a publiée. Aucune actualité : pas de journal.
let ACTU = null;   // rempli par sync.js
const ACTU_KEEP = 300;
const actuView = { char: null, msg: '', del: null, open: null, form: null, edit: null, qui: null, txt: undefined, titre: '', neuf: false };
const actuTitle = x => x.title || x.text || '';
const actuItems = () => Object.entries(ACTU?.items || {}).filter(([, x]) => actuTitle(x)).sort((a, b) => b[1].at - a[1].at);
const actuLive = () => actuItems().filter(([, x]) => !x.arch).sort((a, b) => (b[1].une || b[1].at) - (a[1].une || a[1].at));
const actuOld = () => actuItems().filter(([, x]) => x.arch).sort((a, b) => b[1].arch - a[1].arch);
const actuWho = x => x.anon ? '' : x.c && isChar(x.c) ? nameOf(x.c) : PLAYER_NAME[x.p] || '';
const actuSave = f => { ACTU ||= { items: {} }; deepMerge(ACTU, JSON.parse(JSON.stringify(f))); window.RP_SYNC?.actuSet?.(f); };
const actuMine = () => C.filter(c => playerOf(c.id) === me);
const actuFil = x => Object.entries(x.fil || {}).filter(([, a]) => a && a.t).sort((a, b) => a[1].at - b[1].at);
const actuDid = a => Object.keys(a.avec || {}).filter(c => a.avec[c] && isChar(c));   // personnages qui font cette action
const actuKey = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const actuClean = (v, n) => String(v || '').trim().replace(/\n{3,}/g, '\n\n').slice(0, n);
const actuParas = t => String(t || '').split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
const actuCan = x => x.p === me || isAdminMe() || isMjMe();
// Une action se corrige ou se retire le jour même par son auteur, à tout moment par un MJ.
const actuCanAct = a => isMjMe() || a.p === me && a.j === isoDay(rpDay);
// Nouvelle (et notification) à d'autres joueurs, une seule fois par clé.
const actuNews = (id, kind, to, text) => to.filter(p => p !== me).forEach(p => { const key = `actu:${id}:${kind}:${p}`, n = { to: p, text, charId: null };
  if (window.RP_SYNC?.newsOnce) RP_SYNC.newsOnce(key, n); else if (!NEWS.some(x => x.key === key)) NEWS.unshift({ ...n, key, read: false, at: Date.now() }); });
const actuGo = (id, form) => { actuView.open = id; actuView.form = form || null; if (current !== 'actualites') go('actualites'); else actuRefresh();
  requestAnimationFrame(() => { const el = document.getElementById(form ? 'actu-act' : 'actu-' + id); el?.scrollIntoView({ block: form ? 'center' : 'start' }); }); };
// Bandeau de l'accueil : une bande où défilent les titres seuls (position calée sur l'heure, pour ne pas repartir du début à chaque
// mise à jour de l'écran). Toucher un titre ouvre son article sur la page « Actualités ».
function actuBandHtml() {
  const L = actuLive(); if (!L.length) return '';
  const item = ([id, x], tab = true) => `<button type="button" class="actu-item" data-actu-go="${id}"${tab ? '' : ' tabindex="-1"'}>${esc(actuTitle(x))}</button>`;
  const M = L.length > 1 ? L : [...L, ...L], line = tab => M.map((e, i) => item(e, tab && i < L.length)).join('<span class="actu-sep" aria-hidden="true">◆</span>') + '<span class="actu-sep" aria-hidden="true">◆</span>';
  const d = Math.max(18, Math.round(M.reduce((a, [, x]) => a + actuTitle(x).length + 10, 0) * .26));
  return `<section class="actu-band" aria-label="Actualités"><button type="button" class="actu-label" data-go="actualites">Actualités</button>
    <div class="actu-track"><div class="actu-run" style="--d:${d}s;animation-delay:-${((Date.now() / 1000) % d).toFixed(2)}s">
      <div class="actu-line">${line(true)}</div><div class="actu-line" aria-hidden="true">${line(false)}</div></div></div>
    <div class="actu-list">${L.map(e => item(e)).join('')}</div></section>`;
}
// Fil d'un article, dans l'ordre : actions des personnages (fiche à liseré) et suites écrites par un MJ (sceau rouge).
const actuActHtml = (id, k, a) => { const did = actuDid(a), can = actuMine().filter(c => !did.includes(c.id)), ed = actuView.edit === k;
  if (ed) return `<li class="gaz-act"><textarea id="actu-edit" maxlength="600" rows="3" aria-label="Corriger l'action">${esc(actuView.txt ?? a.t)}</textarea>
    <div class="gaz-tools"><button type="button" data-actu-edit-ok="${id}:${k}">Enregistrer</button><button type="button" data-actu-edit="">Annuler</button></div></li>`;
  return `<li class="gaz-act${did.length ? '' : ' prop'}"><p class="gaz-who">${did.length ? did.map(c => `<b><i style="background:${pColor(c)}"></i>${esc(nameOf(c))}</b>`).join('') : '<b>Action proposée</b>'}<small>${fmtAt(a.at)}${did.length ? '' : ` par ${esc(PLAYER_NAME[a.p] || '')}`}</small></p>
    ${actuParas(a.t)}
    <div class="gaz-mini">${can.map(c => `<button type="button" data-actu-join="${id}:${k}:${c.id}">${did.length ? `Aussi avec ${esc(c.name)}` : `Le faire avec ${esc(c.name)}`}</button>`).join('')}${actuMine().filter(c => did.includes(c.id) && a.c !== c.id).map(c => `<button type="button" data-actu-join="${id}:${k}:${c.id}">Retirer ${esc(c.name)}</button>`).join('')}
      ${actuCanAct(a) ? `<button type="button" data-actu-edit="${k}">Corriger</button><button type="button" data-actu-act-del="${id}:${k}">Retirer l'action</button>` : ''}</div></li>`; };
const actuSuiteHtml = (id, k, a) => `<li class="gaz-suite"><p class="gaz-stamp"><b>Suite</b><small>${fmtAt(a.at)}</small></p>${a.n && a.n !== actuTitle(ACTU.items[id]) ? `<h3>${esc(a.n)}</h3>` : ''}<div class="gaz-txt">${actuParas(a.t)}</div>
    ${isMjMe() ? `<div class="gaz-mini"><button type="button" data-actu-act-del="${id}:${k}">Retirer cette suite</button></div>` : ''}</li>`;
const actuFormHtml = id => { const f = actuView.form, mine = actuMine(), v = esc(actuView.txt || '');
  if (f === 'act') return `<div class="gaz-form"><label><span>Qui agit ?</span><select id="actu-qui">${mine.map(c => `<option value="${c.id}" ${actuView.qui === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="" ${actuView.qui === '' ? 'selected' : ''}>Personne : je propose l'action aux autres</option></select></label>
      <textarea id="actu-act" maxlength="600" rows="3" placeholder="Ex. : va voir la maison brûlée et y adresse des prières" aria-label="Action">${v}</textarea>
      <div class="gaz-tools"><button type="button" class="main" data-actu-send="${id}">Ajouter l'action</button><button type="button" data-actu-form="">Annuler</button></div></div>`;
  if (f === 'suite' && isMjMe()) return `<div class="gaz-form mj"><label><span>Nouveau titre (facultatif, il remplace celui du bandeau)</span><input type="text" id="actu-titre2" maxlength="90" value="${esc(actuView.titre || '')}"></label>
      <textarea id="actu-act" maxlength="1200" rows="4" placeholder="Ce qui s'est passé depuis, ce que les enquêteurs ont trouvé…" aria-label="Suite de l'actualité">${v}</textarea>
      <div class="gaz-tools"><button type="button" class="main" data-actu-send="${id}">Publier la suite</button><button type="button" data-actu-form="">Annuler</button></div></div>`;
  return `<div class="gaz-tools"><button type="button" class="main" data-actu-form="act">Agir</button>${isMjMe() ? '<button type="button" class="main red" data-actu-form="suite">Écrire la suite (MJ)</button>' : ''}</div>`; };
const actuPaper = ([id, x]) => { const F = actuFil(x), open = actuView.open === id, nA = F.filter(([, a]) => a.k !== 's').length, nS = F.length - nA, n = [nA ? `${nA} action${nA > 1 ? 's' : ''}` : '', nS ? `${nS} suite${nS > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
  const by = `${x.anon ? 'Source anonyme' : 'Rapporté par ' + esc(actuWho(x))} · ${fmtAt(x.at)}`;
  return `<li class="gaz${x.arch ? ' old' : ''}" id="actu-${id}"><button type="button" class="gaz-head" data-actu-open="${id}" aria-expanded="${open}"><span class="gaz-t">${esc(actuTitle(x))}</span><small>${by}${n ? ` · ${n}` : ''}</small></button>
    ${!open ? '' : `${x.titre0 && x.titre0 !== actuTitle(x) ? `<p class="gaz-first">Premier titre : ${esc(x.titre0)}</p>` : ''}${x.desc ? `<div class="gaz-txt first${x.desc.length > 160 ? ' cols' : ''}">${actuParas(x.desc)}</div>` : ''}
    ${F.length ? `<ol class="gaz-fil">${F.map(([k, a]) => a.k === 's' ? actuSuiteHtml(id, k, a) : actuActHtml(id, k, a)).join('')}</ol>` : ''}
    ${x.arch ? '' : actuFormHtml(id)}
    ${actuCan(x) ? `<div class="gaz-tools soft">${actuView.del === id ? `<span>Supprimer l'actualité, ses actions et ses suites ?</span><button type="button" data-actu-del-ok="${id}">Supprimer</button><button type="button" data-actu-del-no>Annuler</button>`
      : `<button type="button" data-actu-arch="${id}">${x.arch ? 'Remettre à la une' : 'Archiver'}</button><button type="button" data-actu-del="${id}">Supprimer</button>`}</div>` : ''}`}</li>`; };
// Sur la fiche du jour : les actualités en cours, ce que le personnage y a fait aujourd'hui, et « Agir ».
const actuDayActs = cid => actuItems().flatMap(([id, x]) => actuFil(x).filter(([, a]) => a.k !== 's' && a.avec?.[cid] && (a.avec[cid] === true ? a.j : a.avec[cid]) === isoDay(rpDay)).map(([, a]) => ({ id, titre: actuTitle(x), t: a.t })));
const actuDayHtml = cid => { const L = actuLive(), D = actuDayActs(cid); if (!L.length) return '';
  return `<section class="actu-day"><h2>Actualités</h2><ul>${L.map(([id, x]) => { const d = D.filter(a => a.id === id); return `<li><div><b>${esc(actuTitle(x))}</b>${d.map(a => `<small>${esc(a.t)}</small>`).join('')}</div><button type="button" class="btn small" data-actu-agir="${id}:${cid}">Agir</button></li>`; }).join('')}</ul></section>`; };
const actuDayRecap = cid => (D => D.length ? `<div class="recap-infos"><span>Actualités</span>${D.map(a => `<p>${esc(a.titre)} : ${esc(a.t)}</p>`).join('')}</div>` : '')(actuDayActs(cid));
function renderActus() {
  root.className = 't-yokai';
  const L = actuLive(), O = actuOld(), mine = actuMine(), pick = actuView.char === '__anon' || mine.some(c => c.id === actuView.char) ? actuView.char : '';
  if (actuView.open === null && L.length) actuView.open = L[0][0];   // le dernier article est ouvert d'office
  document.getElementById('view').innerHTML = `
    <p class="ev-back"><button type="button" class="link" data-go="home">‹ Compendium</button></p>
    <header><p class="kicker">${APP_NAME}</p><h1>Actualités</h1></header>
    <section class="actu-page">
      ${L.length ? `<ul class="gaz-ul">${L.map(actuPaper).join('')}</ul>` : '<p class="reserved">Aucune actualité en ce moment : le bandeau est caché sur le Compendium.</p>'}
      ${actuView.msg ? `<p class="reserved" aria-live="polite">${esc(actuView.msg)}</p>` : ''}
      <details class="ev-new"${actuView.neuf ? ' open' : ''} data-actu-neuf><summary>${icon('plus')}Publier une actualité</summary><div class="actu-form">
        <input type="text" id="actu-title" maxlength="90" placeholder="Titre : Incendie dans le quartier voisin…" aria-label="Titre de l'actualité">
        <textarea id="actu-desc" maxlength="1200" rows="4" placeholder="Description et détails (facultatif)" aria-label="Description"></textarea>
        <div class="actu-form-row"><label><span>Annoncée par</span><select id="actu-char"><option value="">${esc(PLAYER_NAME[me] || 'moi')} (joueur)</option>${mine.map(c => `<option value="${c.id}" ${c.id === pick ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="__anon" ${pick === '__anon' ? 'selected' : ''}>Anonyme (personne ne saura qui la publie)</option></select></label>
          <button type="button" class="btn" id="actu-add">${icon('plus')}Publier</button></div>
        <p class="reserved">Le titre défile en haut du Compendium jusqu'à ce que son auteur ou un MJ archive l'actualité.</p></div></details>
      ${O.length ? `<details class="ev-new actu-arch"${O.some(([id]) => id === actuView.open) ? ' open' : ''}><summary>${icon('clock')}Archives (${O.length})</summary><ul class="gaz-ul">${O.map(actuPaper).join('')}</ul></details>` : ''}
    </section>`;
}
const actuRefresh = () => { const y = window.scrollY, h = fullH(); current === 'actualites' ? renderActus() : current === 'home' ? renderHome() : null; holdHeight(h); window.scrollTo({ top: y }); holdPlace(null, y); };
const actuReset = () => Object.assign(actuView, { form: null, edit: null, txt: undefined, titre: '', del: null });
document.addEventListener('change', e => { if (e.target.id === 'actu-char') actuView.char = e.target.value; if (e.target.id === 'actu-qui') actuView.qui = e.target.value; });
document.addEventListener('input', e => { if (['actu-act', 'actu-edit'].includes(e.target.id)) actuView.txt = e.target.value; if (e.target.id === 'actu-titre2') actuView.titre = e.target.value; });
document.addEventListener('toggle', e => { if (e.target.matches?.('[data-actu-neuf]')) actuView.neuf = e.target.open; }, true);
document.addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if ((b = q('[data-actu-go]'))) { actuReset(); return actuGo(b.dataset.actuGo); }
  if ((b = q('[data-actu-agir]'))) { const [id, c] = b.dataset.actuAgir.split(':'); actuReset(); actuView.qui = c; return actuGo(id, 'act'); }
  if (current !== 'actualites') return;
  if ((b = q('[data-actu-open]'))) { const id = b.dataset.actuOpen; actuReset(); actuView.open = actuView.open === id ? '' : id; return actuRefresh(); }
  if ((b = q('[data-actu-form]'))) { actuReset(); actuView.form = b.dataset.actuForm || null; if (actuView.form === 'act' && !actuMine().some(c => c.id === actuView.qui)) actuView.qui = actuMine()[0]?.id || ''; actuRefresh(); document.getElementById('actu-act')?.focus({ preventScroll: true }); return; }
  if ((b = q('[data-actu-send]'))) { const id = b.dataset.actuSend, x = ACTU?.items?.[id], el = document.getElementById('actu-act'), k = actuKey(), at = Date.now(), j = isoDay(rpDay); if (!x) return;
    const t = actuClean(el.value, el.maxLength); if (!t) return el.focus();
    if (actuView.form === 'suite') { if (!isMjMe()) return; const n = document.getElementById('actu-titre2').value.trim().replace(/\s+/g, ' ').slice(0, 90);
      actuSave({ items: { [id]: { une: at, ...(n ? { title: n, titre0: x.titre0 || actuTitle(x) } : {}), fil: { [k]: { k: 's', t, ...(n ? { n } : {}), p: me, at, j } } } } });
      actuNews(id, k, PLAYERS.map(p => p.id), `Du nouveau dans l'actualité « ${n || actuTitle(x)} ».`); }
    else { const c = document.getElementById('actu-qui').value; if (c && playerOf(c) !== me) return;
      actuSave({ items: { [id]: { fil: { [k]: { k: 'a', t, ...(c ? { c, avec: { [c]: j } } : { avec: {} }), p: me, at, j } } } } });
      actuNews(id, k, [...new Set([x.p, ...PLAYERS.filter(p => p.mj).map(p => p.id)])], c ? `${nameOf(c)} agit dans l'actualité « ${actuTitle(x)} ».` : `${PLAYER_NAME[me]} propose une action dans l'actualité « ${actuTitle(x)} ».`); }
    actuReset(); return actuRefresh(); }
  if ((b = q('[data-actu-join]'))) { const [id, k, c] = b.dataset.actuJoin.split(':'), a = ACTU?.items?.[id]?.fil?.[k]; if (!a || playerOf(c) !== me) return;
    actuSave({ items: { [id]: { fil: { [k]: { avec: { [c]: a.avec?.[c] ? null : isoDay(rpDay) } } } } } }); return actuRefresh(); }
  if ((b = q('[data-actu-edit]'))) { const k = b.dataset.actuEdit; actuReset(); actuView.edit = k || null; return actuRefresh(); }
  if ((b = q('[data-actu-edit-ok]'))) { const [id, k] = b.dataset.actuEditOk.split(':'), a = ACTU?.items?.[id]?.fil?.[k], t = actuClean(document.getElementById('actu-edit').value, 600);
    if (a && t && actuCanAct(a)) actuSave({ items: { [id]: { fil: { [k]: { t } } } } }); actuReset(); return actuRefresh(); }
  if ((b = q('[data-actu-act-del]'))) { const [id, k] = b.dataset.actuActDel.split(':'), x = ACTU?.items?.[id], a = x?.fil?.[k]; if (!a || !(a.k === 's' ? isMjMe() : actuCanAct(a))) return;
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Toucher encore pour retirer'; return; }
    const left = actuFil(x).filter(([y, s]) => y !== k && s.k === 's' && s.n);
    actuSave({ items: { [id]: { ...(a.n && x.titre0 ? { title: left.length ? left[left.length - 1][1].n : x.titre0 } : {}), fil: { [k]: null } } } }); return actuRefresh(); }
  if (q('#actu-add')) { const t = document.getElementById('actu-title'), title = t.value.trim().replace(/\s+/g, ' ').slice(0, 90), desc = actuClean(document.getElementById('actu-desc').value, 1200);
    if (!title) { t.placeholder = 'Donne d\'abord un titre à l\'actualité.'; return t.focus(); }
    const who = document.getElementById('actu-char').value, id = actuKey();
    const old = actuOld().slice(ACTU_KEEP);   // on ne garde que les 300 dernières archives
    actuReset(); actuView.open = id; actuView.neuf = false; actuSave({ items: { [id]: { title, desc, ...(who && who !== '__anon' ? { c: who } : {}), anon: who === '__anon', p: me, at: Date.now() }, ...Object.fromEntries(old.map(([k]) => [k, null])) } });
    actuView.msg = `C'est en ligne${who === '__anon' ? ', sans nom' : ''} : le titre défile sur le Compendium.`; actuRefresh(); window.scrollTo({ top: 0 }); return; }
  if ((b = q('[data-actu-arch]'))) { const k = b.dataset.actuArch, x = ACTU?.items?.[k]; if (x && actuCan(x)) actuSave({ items: { [k]: x.arch ? { arch: null, une: Date.now() } : { arch: Date.now() } } }); actuReset(); return actuRefresh(); }
  if ((b = q('[data-actu-del]'))) { actuReset(); actuView.del = b.dataset.actuDel; return actuRefresh(); }
  if (q('[data-actu-del-no]')) { actuView.del = null; return actuRefresh(); }
  if ((b = q('[data-actu-del-ok]'))) { const x = ACTU?.items?.[b.dataset.actuDelOk]; if (x && actuCan(x)) actuSave({ items: { [b.dataset.actuDelOk]: null } }); actuReset(); actuView.open = null; return actuRefresh(); }
});
document.addEventListener('keydown', e => { if (e.target.id === 'actu-title' && e.key === 'Enter') { e.preventDefault(); document.getElementById('actu-desc')?.focus(); } });

const fmtAt = ms => fmtDay(new Date(ms));
// ---------- Historique chargé à la demande (liens, recherche) ----------
const histDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
// Charge les mois [de, à] (Date au 1er du mois) pour tout le groupe, puis réaffiche la page.
const loadMonths = async (from, n) => {
  if (!window.RP_SYNC) return;
  const todo = [];
  for (let i = 0; i < n; i++) { const d = new Date(from.getFullYear(), from.getMonth() + i, 1); if (!RP_SYNC.hasMonth(d.getFullYear(), d.getMonth())) todo.push(RP_SYNC.loadMonth(d.getFullYear(), d.getMonth())); }
  if (todo.length) await Promise.all(todo);
  return todo.length;
};
// Journées d'un personnage (historique + aujourd'hui) : [Date, entrée].
const daysOf = id => { const today = keyOf(rpDay);
  const h = Object.entries((typeof HISTORY === 'undefined' ? {} : HISTORY)[id] || {}).filter(([k]) => k !== today).map(([k, e]) => [histDate(k), e]);
  if (state[id]?.done || state[id]?.checked?.size) h.push([rpDay, state[id]]);
  return h; };

// ---------- Liens entre personnages : activités communes notées (withActs) ----------
const LINK_PERIODS = [{ id: 'mois', label: 'Ce mois-ci', months: 1 }, { id: '3mois', label: '3 derniers mois', months: 3 }, { id: 'annee', label: 'Cette année', months: null }];
const linksView = { period: 'mois', loading: false };
const periodStart = p => p.months ? new Date(rpDay.getFullYear(), rpDay.getMonth() - p.months + 1, 1) : new Date(rpDay.getFullYear(), 0, 1);
const linksCount = start => {
  const pairs = {};   // « a+b » → jours (chaque duo compte une fois par jour)
  for (const c of C) for (const [d, e] of daysOf(c.id)) {
    if (d < start || d > rpDay) continue;
    const k = keyOf(d);
    for (const [l, ids] of Object.entries(e.withActs || {})) {
      if (!(e.checked?.has?.(l) || e.checked?.includes?.(l))) continue;
      for (const o of ids) if (isChar(o) && o !== c.id) ((pairs[[c.id, o].sort().join('+')] ||= new Set())).add(k);
    }
  }
  return Object.entries(pairs).map(([p, s]) => ({ a: p.split('+')[0], b: p.split('+')[1], n: s.size })).sort((x, y) => y.n - x.n || nameOf(x.a).localeCompare(nameOf(y.a), 'fr'));
};
const pColor = id => PLAYERS.find(p => p.id === playerOf(id))?.color || 'var(--dim)';
const linksSvg = L => {
  const ids = [...new Set(L.flatMap(x => [x.a, x.b]))].sort((a, b) => playerOf(a).localeCompare(playerOf(b)) || nameOf(a).localeCompare(nameOf(b), 'fr'));
  if (ids.length < 2) return '';
  const R = 130, cx = 180, cy = 165, max = Math.max(...L.map(x => x.n)), pos = {};
  ids.forEach((id, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / ids.length; pos[id] = [cx + R * Math.cos(a), cy + R * Math.sin(a), a]; });
  return `<svg class="links-net" viewBox="0 0 360 330" role="img" aria-label="Réseau des personnages liés par des activités communes">
    ${L.map(x => `<line x1="${pos[x.a][0].toFixed(1)}" y1="${pos[x.a][1].toFixed(1)}" x2="${pos[x.b][0].toFixed(1)}" y2="${pos[x.b][1].toFixed(1)}" stroke-width="${(1 + 5 * x.n / max).toFixed(1)}" stroke-opacity="${(.35 + .55 * x.n / max).toFixed(2)}"><title>${esc(nameOf(x.a))} et ${esc(nameOf(x.b))} : ${x.n} jour${x.n > 1 ? 's' : ''}</title></line>`).join('')}
    ${ids.map(id => { const [x, y, a] = pos[id], right = Math.cos(a) >= 0;
      return `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${pColor(id)}"/><text x="${(x + (right ? 10 : -10)).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${right ? 'start' : 'end'}">${esc(nameOf(id))}</text></g>`; }).join('')}
  </svg>`;
};
// Onglet « Liens » d'un personnage : avec qui il passe ses journées, d'après les activités communes notées ; puis le réseau de tout le groupe.
const linkActs = (id, o, start) => { const n = {}; for (const [d, e] of daysOf(id)) if (d >= start && d <= rpDay) for (const [l, ids] of Object.entries(e.withActs || {})) if (ids.includes(o) && (e.checked?.has?.(l) || e.checked?.includes?.(l))) n[l] = (n[l] || 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([l]) => l); };
function renderLiens(id) {
  const c = C.find(x => x.id === id), t = THEMES[c.theme]; root.className = t.cls;
  const p = LINK_PERIODS.find(x => x.id === linksView.period), start = periodStart(p), L = linksCount(start);
  const W = L.filter(x => x.a === id || x.b === id).map(x => ({ o: x.a === id ? x.b : x.a, n: x.n })), max = W[0]?.n || 1;
  document.getElementById('view').innerHTML = `
    ${tabsHtml(id)}
    <header><p class="kicker">${t.glyph} ${c.groups.join(' · ')}</p><h1>${c.name}${c.surname ? `<small>${c.surname}</small>` : ''}</h1></header>
    <section class="liens"><h2>Liens</h2><p class="reserved">Avec qui ${c.name} passe ses journées, d'après les activités communes notées.</p>
      <div class="place-list" role="group" aria-label="Période">${LINK_PERIODS.map(x => `<button type="button" data-links-period="${x.id}" aria-pressed="${x.id === p.id}">${x.label}</button>`).join('')}</div>
      ${linksView.loading ? '<p class="reserved">Chargement de l\'historique…</p>' : ''}
      ${W.length ? `<ul class="duos">${W.map(x => `<li><span class="duo-names"><i class="yc-dot" style="background:${pColor(x.o)}"></i><button type="button" class="link" data-liens-de="${x.o}">${esc(nameOf(x.o))}</button><small>${(A => A.length ? esc(A.join(', ')) : '')([...new Set([...linkActs(id, x.o, start), ...linkActs(x.o, id, start)])].slice(0, 3))}</small></span>
        <span class="duo-bar"><i style="width:${Math.round(100 * x.n / max)}%"></i></span><b>${x.n} jour${x.n > 1 ? 's' : ''}</b></li>`).join('')}</ul>`
      : linksView.loading ? '' : '<p class="reserved">Aucune activité commune notée sur cette période. Sous une activité cochée, « Avec d\'autres personnages ? » permet d\'en noter.</p>'}</section>
    ${L.length && C.length > 2 ? `<section><h2>Le réseau du groupe</h2>${linksSvg(L)}</section>` : ''}`;
  bindTabs(id);
}
const openLinks = async period => {
  linksView.period = period || linksView.period; const here = () => state[current]?.view === 'liens';
  const p = LINK_PERIODS.find(x => x.id === linksView.period), start = periodStart(p);
  const n = (rpDay.getFullYear() - start.getFullYear()) * 12 + rpDay.getMonth() - start.getMonth() + 1;
  linksView.loading = !!window.RP_SYNC && Array.from({ length: n }, (_, i) => new Date(start.getFullYear(), start.getMonth() + i, 1)).some(d => !RP_SYNC.hasMonth(d.getFullYear(), d.getMonth()));
  if (here()) renderChar(current);
  if (linksView.loading) { await loadMonths(start, n).catch(console.error); linksView.loading = false; if (here()) renderChar(current); }
};

// ---------- Recherche dans l'historique ----------
const SEARCH_MONTHS = 18;   // profondeur chargée pour la recherche
const searchView = { q: '', who: '', loading: false, loaded: false };
const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Texte d'une journée pour la recherche : mood, activités (précisions, personnages présents), lieux, faits, infos, états.
const entryText = e => {
  const acts = [...(e.checked || [])].map(l => l + (e.details?.[l] ? ' : ' + e.details[l] : '') + (w => w.length ? ' avec ' + andList(w.map(nameOf)) : '')((e.withActs?.[l] || []).filter(isChar)));
  return [e.mood, ...acts, ...[...(e.places || [])], e.faits, e.infos, ...Object.values(e.stateNotes || {}), e.trip?.to ? legLabel(e.trip.to) : ''].filter(Boolean).join(' · ');
};
const snippet = (text, q) => { const i = norm(text).indexOf(norm(q)); if (i < 0) return esc(text.slice(0, 140));
  const a = Math.max(0, i - 60), b = Math.min(text.length, i + q.length + 80);
  return (a ? '…' : '') + esc(text.slice(a, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length, b)) + (b < text.length ? '…' : ''); };
const searchResults = () => {
  const q = searchView.q.trim(); if (q.length < 2) return [];
  const out = [];
  for (const c of C.filter(x => !searchView.who || x.id === searchView.who)) for (const [d, e] of daysOf(c.id)) {
    const t = entryText(e); if (norm(t).includes(norm(q))) out.push({ c, d, t });
  }
  return out.sort((a, b) => b.d - a.d).slice(0, 80);
};
const searchListHtml = () => { const q = searchView.q.trim(), R = searchResults();
  return q.length < 2 ? '<p class="reserved">Saisis au moins deux lettres.</p>'
    : `<p class="reserved">${R.length ? `${R.length}${R.length === 80 ? ' (ou plus)' : ''} journée${R.length > 1 ? 's' : ''} trouvée${R.length > 1 ? 's' : ''}` : 'Aucune journée trouvée.'}${searchView.loading ? ' · chargement de l\'historique…' : ''}</p>
    <ul class="search-res">${R.map(r => `<li><button type="button" class="search-hit" data-search-open="${r.c.id}:${keyOf(r.d)}">
      <span class="sr-head"><i class="yc-dot" style="background:${pColor(r.c.id)}"></i><b>${esc(r.c.name)}</b> <small>${fmtDay(r.d)}</small></span><span class="sr-text">${snippet(r.t, q)}</span></button></li>`).join('')}</ul>`; };
function renderSearch() {
  root.className = 't-yokai';
  document.getElementById('view').innerHTML = `
    <p class="ev-back"><button type="button" class="link" data-go="home">‹ Compendium</button></p>
    <header><p class="kicker">${APP_NAME}</p><h1>Rechercher</h1><p class="date">Dans les journées racontées : mood, activités, lieux, faits notoires…</p></header>
    <div class="search-form"><input type="search" id="search-q" value="${esc(searchView.q)}" placeholder="Ex. : temple, Kugane, prière…" enterkeyhint="search" autocomplete="off">
      <select id="search-who" aria-label="Personnage"><option value="">Tous les personnages</option>${[...C].sort((a, b) => a.name.localeCompare(b.name, 'fr')).map(c => `<option value="${c.id}" ${searchView.who === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
    <div id="search-out">${searchListHtml()}</div>`;
}
const openSearch = async () => {
  go('search'); document.getElementById('search-q')?.focus();
  if (searchView.loaded || !window.RP_SYNC) return;
  searchView.loading = true; document.getElementById('search-out') && (document.getElementById('search-out').innerHTML = searchListHtml());
  await loadMonths(new Date(rpDay.getFullYear(), rpDay.getMonth() - SEARCH_MONTHS + 1, 1), SEARCH_MONTHS).catch(console.error);
  searchView.loading = false; searchView.loaded = true;
  const o = document.getElementById('search-out'); if (o && current === 'search') o.innerHTML = searchListHtml();
};
document.addEventListener('input', e => { if (e.target.id === 'search-q') { searchView.q = e.target.value; const o = document.getElementById('search-out'); if (o) o.innerHTML = searchListHtml(); } });
document.addEventListener('change', e => { if (e.target.id === 'search-who') { searchView.who = e.target.value; const o = document.getElementById('search-out'); if (o) o.innerHTML = searchListHtml(); } });
document.addEventListener('click', e => {
  const lp = e.target.closest('[data-links-period]'), so = e.target.closest('[data-search-open]'), nav = e.target.closest('[data-open-page]');
  if (nav) return openSearch();
  const ld = e.target.closest('[data-liens-de]'); if (ld) { state[ld.dataset.liensDe].view = 'liens'; return go(ld.dataset.liensDe); }
  if (lp) return openLinks(lp.dataset.linksPeriod);
  if (so) { const [id, k] = so.dataset.searchOpen.split(':'), d = histDate(k), s = state[id];
    if (sameDay(d, rpDay)) { s.view = 'day'; return go(id); }
    s.view = 'history'; s.cal = { y: d.getFullYear(), m: d.getMonth() }; s.calSel = d; go(id); }
});

// ---------- Évènements du groupe : annoncés par un joueur, une nouvelle (et une notification) pour tous les autres ----------
const EVENT_TYPES = [
  { id:'rp', label:'Évènement RP', icon:'torii' },
  { id:'fete', label:'Fête ou rassemblement', icon:'lantern' },
  { id:'ceremonie', label:'Cérémonie', icon:'flame' },
  { id:'info', label:'Information importante', icon:'warn' },
  { id:'autre', label:'Autre annonce', icon:'flag' },
];
const GROUP_EVENTS = {};   // id → { type, text, by (joueur), at, until (AAAA-MM-JJ ou null) } — rempli par sync.js (shared/events)
const evType = t => EVENT_TYPES.find(x => x.id === t) || EVENT_TYPES[EVENT_TYPES.length - 1];
const evText = e => `${evType(e.type).label} : ${e.text}`;
// Date de l'évènement (AAAA-MM-JJ) ; sans date de fin, il ne figure au calendrier que ce jour-là mais reste annoncé jusqu'à son retrait.
const evStart = e => e.date || isoDay(new Date(e.at));
const evOn = (e, iso) => evStart(e) <= iso && iso <= (e.until || evStart(e));
const evWhen = e => { const a = evStart(e), t = isoDay(rpDay);
  return e.until && e.until !== a ? (a > t ? `du ${fmtIso(a)} au ${fmtIso(e.until)}` : `jusqu'au ${fmtIso(e.until)}`) : a > t ? `le ${fmtIso(a)}` : a === t ? "aujourd'hui" : `depuis le ${fmtIso(a)}`; };
const activeEvents = () => Object.entries(GROUP_EVENTS).filter(([, e]) => e && (!e.until || e.until >= isoDay(rpDay)))
  .sort((a, b) => evStart(a[1]).localeCompare(evStart(b[1])) || a[1].at - b[1].at);
const evView = { open: false, del: null, type: 'rp' };
const evCal = { y: null, m: null, sel: null };   // calendrier des évènements : mois affiché et jour choisi
const addGroupEvent = (type, text, until, date) => {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at = Date.now();
  date = date || isoDay(rpDay);
  const e = { type, text, by: me, at, date, until: until && until > date ? until : null };
  GROUP_EVENTS[id] = e; window.RP_SYNC?.saveEvent(id, e);
  const txt = evText(e) + (date > isoDay(rpDay) ? ` (${evWhen(e)})` : '');
  PLAYERS.filter(p => p.id !== me).forEach(p => NEWS.unshift({ to: p.id, text: txt, charId: null, key: 'event:' + id + ':' + p.id, read: false, at }));
  return id;
};
const removeGroupEvent = id => { delete GROUP_EVENTS[id]; window.RP_SYNC?.saveEvent(id, null); dropNews(PLAYERS.map(p => 'event:' + id + ':' + p.id)); };
const fmtIso = iso => { const [y, m, d] = iso.split('-').map(Number); return fmtDay(new Date(y, m - 1, d)); };
const isoDate = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
// Inscriptions : e.going = { personnage: joueur } (écrit champ par champ : deux inscriptions simultanées ne s'écrasent pas).
const goingOf = e => Object.keys(e?.going || {}).filter(isChar).sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'fr'));
const evFinished = e => !!e.until && e.until < isoDay(rpDay);   // sans date de fin : inscriptions ouvertes tant qu'il est annoncé
const setGoing = (evId, cid, on) => { const e = GROUP_EVENTS[evId]; if (!e) return; e.going ||= {};
  if (on) e.going[cid] = me; else delete e.going[cid]; window.RP_SYNC?.setGoing?.(evId, cid, on ? me : null); };
const goingHtml = (id, e) => { const g = goingOf(e), mine = C.filter(c => c.player === me);
  return `<div class="ev-going">${g.length ? `<p class="ev-who">${icon('users')}<span>${g.length} participant${g.length > 1 ? 's' : ''} : ${g.map(cid => `<i class="yc-dot" style="background:${PLAYERS.find(p => p.id === playerOf(cid))?.color}"></i>${esc(nameOf(cid))}`).join(', ')}</span></p>` : ''}
    ${evFinished(e) || !mine.length ? '' : `<div class="ev-join"><span>Je participe avec :</span><div class="place-list subs" role="group" aria-label="Participer avec">${mine.map(c => `<button type="button" data-ev-go="${id}:${c.id}" aria-pressed="${!!e.going?.[c.id]}">${esc(c.name)}</button>`).join('')}</div></div>`}</div>`; };
// Le jour J : l'évènement auquel un personnage participe peut être ajouté à sa fiche (avec les autres participants).
const evActLabel = e => e.text.length <= 60 ? e.text : evType(e.type).label;
const evActsOf = id => Object.entries(GROUP_EVENTS).filter(([, e]) => e && e.going?.[id] && evOn(e, isoDay(rpDay))).map(([evId, e]) => ({ evId, e, act: evActLabel(e) }));
const addEvAct = (id, evId) => {
  const e = GROUP_EVENTS[evId], s = state[id], c = C.find(x => x.id === id); if (!e) return;
  const l = evActLabel(e);
  if (!allActs(c).includes(l) && !s.specials.includes(l)) s.specials.push(l);
  s.checked.add(l);
  goingOf(e).filter(o => o !== id).forEach(o => setWith(id, l, o, true, true));   // les autres participants, sans nouvelle
  (s.withFrom ||= {})[l] = 'evenement';   // déjà dans l'évènement : pas re-proposé aux autres comme activité commune
  joinSave(id);
};
// Anniversaires des personnages : affichés au calendrier.
const calSpecials = d => C.filter(c => BIRTHDAYS[c.id] && bdayOn(BIRTHDAYS[c.id], d)).map(c => ({ ico: 'cake', t: 'Anniversaire ' + deName(c.name), cid: c.id }));
const calSpecialsHtml = d => calSpecials(d).map(x => `<p class="cal-sp">${icon(x.ico)}<span>${x.cid ? `<button type="button" class="link" data-go="${x.cid}">${esc(x.t)}</button>` : esc(x.t)}</span></p>`).join('');
// Le jour d'un anniversaire, le joueur du personnage prévient les autres (une seule fois : une nouvelle déjà créée n'est pas réécrite).
document.addEventListener('click', e => { const b = e.target.closest('[data-ev-act]'); if (!b || !isChar(current)) return; addEvAct(current, b.dataset.evAct); renderChar(current); });
let bdayNewsDone = false;
const birthdayNews = () => {
  if (bdayNewsDone || !me || !window.RP_SYNC?.newsOnce) return; bdayNewsDone = true;
  C.filter(c => c.player === me && BIRTHDAYS[c.id] && bdayOn(BIRTHDAYS[c.id], rpDay)).forEach(c =>
    PLAYERS.filter(p => p.id !== me).forEach(p => RP_SYNC.newsOnce('bday:' + isoDay(rpDay) + ':' + c.id + ':' + p.id, { to: p.id, text: `C'est l'anniversaire ${deName(c.name)} !`, charId: c.id })));
};
const evCardHtml = ([id, e]) => `<div class="g-event">${icon(evType(e.type).icon)}<div><b>${esc(evType(e.type).label)}</b><span>${esc(e.text)}</span>
      <small>${evWhen(e).replace(/^./, c => c.toUpperCase())} · annoncé par ${esc(PLAYER_NAME[e.by] || '?')}</small>${goingHtml(id, e)}</div>
      ${e.by === me || isAdminMe() ? evView.del === id ? `<span class="g-del"><button type="button" class="link small danger" data-ev-del-ok="${id}">Retirer l'annonce</button> <button type="button" class="link small" data-ev-del-no>Annuler</button></span>`
        : `<button type="button" class="link small ico-btn" data-ev-del="${id}" title="Retirer l'annonce" aria-label="Retirer l'annonce">${icon('trash')}</button>` : ''}</div>`;
const evFormHtml = date => `<details class="ev-new ev-announce"${evView.open ? ' open' : ''}><summary>${icon('plus')}Annoncer un évènement</summary>
      <div class="ev-form">
        <div class="place-list" role="group" aria-label="Type d'évènement">${EVENT_TYPES.map(t => `<button type="button" data-ev-type="${t.id}" aria-pressed="${evView.type === t.id}">${icon(t.icon)}${esc(t.label)}</button>`).join('')}</div>
        <input type="text" id="ev-text" maxlength="200" placeholder="Ex. : Veillée au temple, à 21 h" enterkeyhint="send">
        <div class="ev-dates"><label class="ev-until"><span>Date</span><input type="date" id="ev-date" value="${date}" min="${isoDay(rpDay)}"></label>
          <label class="ev-until"><span>Jusqu'au (facultatif)</span><input type="date" id="ev-until" min="${date}"></label></div>
        <button type="button" class="btn" id="ev-add">Annoncer à tout le groupe</button>
        <p class="reserved">Tous les autres joueurs recevront une nouvelle et une notification.</p>
      </div></details>`;
const groupEventsHtml = () => {
  const list = activeEvents();
  return `<section class="group-events"><h2>${icon('flag')}Évènements RP<button type="button" class="link ico-btn ev-cal-btn" data-go="events" title="Calendrier des évènements" aria-label="Calendrier des évènements">${icon('calendar')}</button></h2>
    ${calSpecialsHtml(rpDay)}
    ${list.map(evCardHtml).join('')}
    ${list.length || calSpecials(rpDay).length ? '' : '<p class="reserved">Aucun évènement en cours.</p>'}
    ${evFormHtml(isoDay(rpDay))}</section>`;
};
// Page « Calendrier des évènements » : un mois, les jours avec un évènement marqués ; le jour choisi en dessous.
function renderEvents() {
  root.className = 't-yokai';
  if (evCal.y === null) Object.assign(evCal, { y: rpDay.getFullYear(), m: rpDay.getMonth(), sel: isoDay(rpDay) });
  const { y, m } = evCal, n = daysIn(y, m), lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const all = Object.entries(GROUP_EVENTS).filter(([, e]) => e);
  const on = iso => all.filter(([, e]) => evOn(e, iso));
  const sel = evCal.sel, selList = sel ? on(sel) : [];
  document.getElementById('view').innerHTML = `
    <p class="ev-back"><button type="button" class="link" data-go="home">‹ Compendium</button></p>
    <header><p class="kicker">${APP_NAME}</p><h1>Évènements RP</h1></header>
    <section>
      <div class="cal-head"><button type="button" class="btn" data-ev-month="-1" aria-label="Mois précédent">‹</button>
        <h2>${MONTHS[m]} ${y}</h2>
        <button type="button" class="btn" data-ev-month="1" aria-label="Mois suivant">›</button></div>
      <div class="cal" role="grid">
        ${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<span class="cal-dow">${d}</span>`).join('')}
        ${'<span></span>'.repeat(lead)}
        ${Array.from({ length: n }, (_, i) => new Date(y, m, i + 1)).map(d => { const iso = isoDay(d), L = on(iso), sp = calSpecials(d), k = L.length + sp.length, ct = ctBande(iso);
          return `<button type="button" class="cal-day ${L.length ? 'filled ev-day' : sp.length ? 'sp-day' : ''} ${sameDay(d, rpDay) ? 'today' : ''} ${sel === iso ? 'sel' : ''}" data-ev-day="${iso}">
            <span class="n">${d.getDate()}</span>${L.length ? icon(evType(L[0][1].type).icon) : sp.length ? icon(sp[0].ico) : ''}${k > 1 ? `<i class="ev-count">${k}</i>` : ''}${ct}</button>`; }).join('')}
      </div>
      <p class="reserved cal-legend">${icon('cake')} anniversaires · les autres icônes : évènements annoncés · <i class="ct-bande"></i> contrats ${CONTRATS_DE.map(x => esc(deName(nameOf(x)))).join(', ')}</p>
      ${sel ? `<div class="day-detail"><h3>${fmtIso(sel)}</h3>
        ${calSpecialsHtml(isoDate(sel))}
        ${CONTRATS_DE.map(x => ctCalHtml(x, sel, true)).join('')}
        ${selList.length ? selList.map(evCardHtml).join('') : calSpecials(isoDate(sel)).length || ctLe(sel).length ? '' : '<p class="reserved">Aucun évènement ce jour-là.</p>'}</div>` : ''}
      ${evFormHtml(sel && sel >= isoDay(rpDay) ? sel : isoDay(rpDay))}
    </section>`;
}
// Réaffichage de l'accueil ou du calendrier sans saut de page (même cale que pour les fiches).
const openEventsOn = iso => {
  const d = /^\d{4}-\d\d-\d\d$/.test(iso || '') ? iso : isoDay(rpDay), [y, m] = d.split('-').map(Number);
  Object.assign(evCal, { y, m: m - 1, sel: d }); evView.del = null; go('events');
};
// Type de nouvelle (couleur) : personnage mentionné dans une activité commune ou enquête → vert.
const newsKind = n => /^(with|proj|actu):/.test(n.key || '') ? 'k-with' : 'k-other';
// Nouvelle cliquable : la fiche du personnage, ou le calendrier pour un évènement.
const newsLink = (n, inner) => n.charId ? `<button type="button" class="link" data-go="${n.charId}">${inner}</button>`
  : n.key?.startsWith('event:') ? `<button type="button" class="link" data-ev-open="${esc(n.key.split(':')[1])}">${inner}</button>`
  : n.key?.startsWith('actu:') ? `<button type="button" class="link" data-actu-go="${esc(n.key.split(':')[1])}">${inner}</button>`
  : n.key?.startsWith('proj:') ? `<button type="button" class="link" data-proj-open="${esc(n.key.split(':')[1])}">${inner}</button>` : `<span>${inner}</span>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-ev-open]'); if (!b) return;
  const ev = GROUP_EVENTS[b.dataset.evOpen]; openEventsOn(ev ? evStart(ev) : null); });
const evRefresh = () => {
  if (current !== 'events' && current !== 'home') return;
  const y = window.scrollY, h = fullH();
  current === 'events' ? renderEvents() : renderHome();
  holdHeight(h); window.scrollTo({ top: y }); holdPlace(null, y);
};
// Seul le formulaire des évènements (les enquêtes ont leur propre réglage).
document.addEventListener('toggle', e => { if (e.target.classList?.contains('ev-announce')) evView.open = e.target.open; }, true);
document.addEventListener('click', e => {
  const t = e.target.closest('[data-ev-type]'), add = e.target.closest('#ev-add'), del = e.target.closest('[data-ev-del]'), ok = e.target.closest('[data-ev-del-ok]');
  if (t) { evView.type = t.dataset.evType; document.querySelectorAll('[data-ev-type]').forEach(b => b.setAttribute('aria-pressed', b === t)); return; }
  const go = e.target.closest('[data-ev-go]');
  if (go) { const [evId, cid] = go.dataset.evGo.split(':'); setGoing(evId, cid, go.getAttribute('aria-pressed') !== 'true'); return evRefresh(); }
  const day = e.target.closest('[data-ev-day]'), mo = e.target.closest('[data-ev-month]');
  if (day) { evCal.sel = day.dataset.evDay; evView.del = null; return evRefresh(); }
  if (mo) { const d = new Date(evCal.y, evCal.m + +mo.dataset.evMonth, 1); Object.assign(evCal, { y: d.getFullYear(), m: d.getMonth() }); return evRefresh(); }
  if (e.target.closest('[data-ev-del-no]')) { evView.del = null; return evRefresh(); }
  if (del) { evView.del = del.dataset.evDel; return evRefresh(); }
  if (ok) { evView.del = null; removeGroupEvent(ok.dataset.evDelOk); return evRefresh(); }
  if (add) {
    const f = document.getElementById('ev-text'), text = f.value.trim(); if (!text) return f.focus();
    const date = document.getElementById('ev-date').value || isoDay(rpDay);
    addGroupEvent(evView.type, text, document.getElementById('ev-until').value || null, date < isoDay(rpDay) ? isoDay(rpDay) : date);
    evView.open = false;
    evRefresh();
  }
});
document.addEventListener('change', e => { if (e.target.id === 'ev-date') { const u = document.getElementById('ev-until'); if (u) u.min = e.target.value; } });
document.addEventListener('keydown', e => { if (e.target.id === 'ev-text' && e.key === 'Enter') { e.preventDefault(); document.getElementById('ev-add')?.click(); } });
// ---------- « J'y participe aussi » : se joindre à l'activité d'une fiche validée d'un autre joueur ----------
// joins/{id} = { host (fiche d'origine), act, chars: [personnages qui se joignent], p (joueur qui demande), day (AAAA-MM-JJ), at,
//   status: 'asked' | 'ok' | 'no', applied (ajouté sur les fiches des personnages qui se joignent) }.
// Le joueur de la fiche d'origine accepte d'un appui : la fiche reste validée et est republiée sur Discord.
const JOINS = {};
const joinView = { host: null, act: null, sel: new Set() };
const joinApplied = new Set(), joinRepostIds = new Set();
const joinsOf = host => Object.entries(JOINS).filter(([, j]) => j && j.host === host && j.day === isoDay(rpDay));
const joinPending = (host, act) => joinsOf(host).filter(([, j]) => j.act === act && j.status === 'asked');
const joinSave = id => isMirror(id) ? saveComplement(id) : window.RP_SYNC?.save?.();
const askJoin = (host, act, chars) => {
  if (!chars.length) return;
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at = Date.now();
  const j = { host, act, chars, p: me, day: isoDay(rpDay), at, status: 'asked' };
  JOINS[id] = j; window.RP_SYNC?.saveJoin?.(id, j);
  const hp = playerOf(host);
  if (hp && hp !== me) NEWS.unshift({ to: hp, text: `${andList(chars.map(nameOf))} ${chars.length > 1 ? 'ont' : 'a'} aussi participé à « ${act} » avec ${nameOf(host)}. À accepter sur sa fiche.`,
    charId: host, key: `join:${id}`, read: false, at });
};
const cancelJoin = id => { const j = JOINS[id]; if (!j || j.p !== me || j.status !== 'asked') return;
  delete JOINS[id]; window.RP_SYNC?.deleteJoin?.(id); dropNews([`join:${id}`]); };
const answerJoin = (id, ok) => {
  const j = JOINS[id], s = state[j?.host]; if (!j || j.status !== 'asked' || playerOf(j.host) !== me || !s) return;
  ok = ok && s.checked.has(j.act);
  if (ok) {   // la fiche d'abord, la réponse ensuite (une écriture peut recharger la fiche)
    j.chars.filter(isChar).forEach(c => setWith(j.host, j.act, c, true, true));
    joinSave(j.host);
    if (!isMirror(j.host) && s.done) joinRepost(j.host);   // fiche d'ici : republiée ; fiche recopiée : mise à jour par le suivi des recopies
  }
  j.status = ok ? 'ok' : 'no'; window.RP_SYNC?.updateJoin?.(id, { status: j.status });
  dropNews([`join:${id}`]);
  if (j.p !== me) NEWS.unshift({ to: j.p, text: ok ? `${nameOf(j.host)} accepte : ${andList(j.chars.map(nameOf))} ${j.chars.length > 1 ? 'sont ajoutés' : 'est ajouté·e'} à « ${j.act} ».`
      : `${nameOf(j.host)} n'a pas retenu la participation de ${andList(j.chars.map(nameOf))} à « ${j.act} ».`, charId: j.chars[0] || null, key: `join:${id}:${ok ? 'ok' : 'no'}`, read: false, at: Date.now() });
};
// Fiche d'ici déjà validée et modifiée : republiée sur Discord, une fois affichée (l'image est prise à l'écran).
const joinRepost = id => { if (current === id) { setTimeout(() => window.RP_DISCORD?.send?.(id), 400); joinRepostIds.delete(id); } else joinRepostIds.add(id); };
// Côté joueur qui s'est joint : une fois acceptée, l'activité s'ajoute sur la fiche de ses personnages (le même jour), sans tirage.
const applyJoins = () => {
  Object.entries(JOINS).forEach(([id, j]) => {
    // Demande faite depuis Journée RP : l'activité s'ajoute là-bas, sur la fiche d'origine du personnage (pas dans les compléments).
    if (!j || j.via === 'jrp' || j.p !== me || j.status !== 'ok' || j.applied || joinApplied.has(id) || j.day !== isoDay(rpDay)) return;
    joinApplied.add(id);
    j.chars.filter(c => isChar(c) && playerOf(c) === me && state[c]).forEach(c => {
      const s = state[c], cc = C.find(x => x.id === c);
      if (!allActs(cc).includes(j.act) && !s.specials.includes(j.act)) s.specials.push(j.act);
      s.checked.add(j.act);
      if (!s.slots[j.act]?.length && state[j.host]?.slots?.[j.act]?.length) s.slots[j.act] = [...state[j.host].slots[j.act]];
      (s.withFrom ||= {})[j.act] = j.host; (s.joinedOf ||= {})[j.act] = j.host;
      [j.host, ...j.chars.filter(o => o !== c)].forEach(o => setWith(c, j.act, o, true, true));
      joinSave(c);
      if (!isMirror(c) && s.done) joinRepost(c);
    });
    window.RP_SYNC?.updateJoin?.(id, { applied: true });
  });
};
// Sur la fiche validée d'un autre joueur : « J'y participe aussi » ; sur sa propre fiche : les demandes à accepter.
const joinsFicheHtml = id => {
  const s = state[id]; if (!s?.done || !isChar(id)) return '';
  const own = playerOf(id) === me, L = joinsOf(id);
  if (own) { const ask = L.filter(([, j]) => j.status === 'asked'); if (!ask.length) return '';
    return `<div class="joins"><p class="shared-h">${icon('users')}Ils y ont participé aussi</p>${ask.map(([jid, j]) => `<div class="shared-item"><span>${esc(PLAYER_NAME[j.p] || '?')} : ${esc(andList(j.chars.map(nameOf)))} ${j.chars.length > 1 ? 'ont' : 'a'} aussi participé à « ${esc(j.act)} ».</span>
      <span class="join-ans"><button type="button" class="btn small" data-join-ok="${jid}">Accepter</button><button type="button" class="link small" data-join-no="${jid}">Refuser</button></span></div>`).join('')}
      <p class="reserved">Accepter ajoute ${L.length > 1 ? 'ces personnages' : 'ce personnage'} sur la fiche, sans la rouvrir, et la republie sur Discord.</p></div>`; }
  const mine = C.filter(c => c.player === me && c.id !== id); if (!mine.length) return '';
  const acts = [...s.checked].filter(canShareAct); if (!acts.length) return '';
  const myAsk = L.filter(([, j]) => j.p === me && j.status === 'asked');
  const open = joinView.host === id;
  return `<details class="joins join-me"${open || myAsk.length ? ' open' : ''}><summary>${icon('plus')}J'y participe aussi</summary>
    <p class="reserved">Ton personnage était là ? Choisis l'activité : ${esc(PLAYER_NAME[playerOf(id)] || 'son joueur')} n'a plus qu'à accepter.</p>
    ${acts.map(l => { const w = withOf(s.withActs, l), pend = joinPending(id, l).flatMap(([, j]) => j.chars), free = mine.filter(c => !w.includes(c.id) && !pend.includes(c.id));
      const sel = open && joinView.act === l;
      return `<div class="join-act${sel ? ' on' : ''}"><div class="join-act-h"><span>${esc(l)}${w.length ? ` <small>avec ${esc(andList(w.map(nameOf)))}</small>` : ''}</span>
        ${free.length && !sel ? `<button type="button" class="link small" data-join-pick="${esc(l)}">J'y étais aussi</button>` : ''}</div>
        ${myAsk.filter(([, j]) => j.act === l).map(([jid, j]) => `<p class="join-wait"><small>En attente : ${esc(andList(j.chars.map(nameOf)))}</small> <button type="button" class="link small" data-join-cancel="${jid}">Annuler</button></p>`).join('')}
        ${sel ? `<div class="join-who"><small>Qui y était ?</small><div class="place-list subs" role="group" aria-label="Qui y était ?">${free.map(c => `<button type="button" data-join-who="${c.id}" aria-pressed="${joinView.sel.has(c.id)}">${esc(c.name)}</button>`).join('')}</div></div>
          <div class="mail-actions"><button type="button" class="btn small" data-join-send="${esc(l)}"${joinView.sel.size ? '' : ' disabled'}>Envoyer à ${esc(PLAYER_NAME[playerOf(id)] || 'son joueur')}</button><button type="button" class="link small" data-join-close>Annuler</button></div>` : ''}</div>`; }).join('')}
  </details>`;
};
const joinRefresh = () => { const y = window.scrollY, h = fullH(); renderChar(current); holdHeight(h); window.scrollTo({ top: y }); holdPlace(null, y); };
document.addEventListener('click', e => { const t = e.target; if (!isChar(current)) return;
  const pk = t.closest('[data-join-pick]'); if (pk) { const free = C.filter(c => c.player === me && c.id !== current);
    Object.assign(joinView, { host: current, act: pk.dataset.joinPick, sel: new Set() });
    const w = withOf(state[current].withActs, joinView.act), pend = joinPending(current, joinView.act).flatMap(([, j]) => j.chars), avail = free.filter(c => !w.includes(c.id) && !pend.includes(c.id));
    if (avail.length === 1) joinView.sel.add(avail[0].id); return joinRefresh(); }
  const wh = t.closest('[data-join-who]'); if (wh) { const c = wh.dataset.joinWho; joinView.sel.has(c) ? joinView.sel.delete(c) : joinView.sel.add(c); return joinRefresh(); }
  if (t.closest('[data-join-close]')) { Object.assign(joinView, { host: null, act: null, sel: new Set() }); return joinRefresh(); }
  const sd = t.closest('[data-join-send]'); if (sd && joinView.sel.size) { askJoin(current, sd.dataset.joinSend, [...joinView.sel]); Object.assign(joinView, { host: current, act: null, sel: new Set() }); return joinRefresh(); }
  const cc = t.closest('[data-join-cancel]'); if (cc) { cancelJoin(cc.dataset.joinCancel); return joinRefresh(); }
  const ok = t.closest('[data-join-ok]'); if (ok) { answerJoin(ok.dataset.joinOk, true); return joinRefresh(); }
  const no = t.closest('[data-join-no]'); if (no) { answerJoin(no.dataset.joinNo, false); return joinRefresh(); }
});
// ---------- Enquêtes : objectifs communs, des étapes qui avancent avec les activités liées ----------
// shared/projects : { id: { title, desc, by (joueur), at, v: 2, mode ('suite' : chaque étape se débloque quand la précédente est terminée,
//   'ensemble' : toutes les étapes avancent en même temps), steps: [{ name, goal, acts (actions liées à l'étape) }],
//   acts: [actions qui font avancer toute l'enquête], goal (total des étapes), done (date) ou null,
//   contrib: { 'personnage:AAAA-MM-JJ': { c, l (activité), p (joueur), s (étape avancée) } } } }
// Sans étape : un seul objectif (goal) et les actions de l'enquête. Anciennes enquêtes (étapes = simples noms répartis sur l'objectif) : lus à la suite.
// Une participation par personnage, par jour et par enquête. Une action pour toute l'enquête fait avancer l'étape en cours (à la suite)
// ou l'étape la moins avancée (ensemble). Les actions d'une étape verrouillée ou terminée ne se cochent pas.
// Chacun ouvre une enquête ou y participe ; seuls son auteur et l'admin le modifient, seul l'admin le supprime.
const PROJECTS = {};
const projView = { open: false, edit: null, del: null, acts: [], steps: [], mode: 'suite', showDone: false };
const projSteps = p => {
  const one = [{ name: null, goal: Math.max(1, +p.goal || 1), acts: [], who: [] }];
  if (p.v === 2) return p.steps?.length ? p.steps.map(x => ({ name: x.name || '', goal: Math.max(1, +x.goal || 1), acts: x.acts || [], who: (x.who || []).filter(isChar) })) : one;
  const L = (p.steps || []).filter(x => typeof x === 'string' && x); if (!L.length) return one;
  let prev = 0; return L.map((name, i) => { const at = Math.max(prev + 1, Math.round(p.goal * (i + 1) / L.length)), goal = at - prev; prev = at; return { name, goal, acts: [], who: [] }; });
};
const projNamed = p => projSteps(p)[0].name !== null;
const projMode = p => p.v === 2 && p.mode === 'ensemble' ? 'ensemble' : 'suite';
const projTotal = p => projSteps(p).reduce((a, x) => a + x.goal, 0);
// Participations par étape : chacune compte pour l'étape notée ; les anciennes (sans étape) remplissent les étapes dans l'ordre.
const projCounts = p => { const S = projSteps(p), n = S.map(() => 0), loose = [];
  Object.entries(p.contrib || {}).sort((a, b) => a[0].split(':').pop().localeCompare(b[0].split(':').pop()))
    .forEach(([, x]) => Number.isInteger(x?.s) && x.s >= 0 && x.s < S.length ? n[x.s]++ : loose.push(x));
  loose.forEach(() => { const i = S.findIndex((x, j) => n[j] < x.goal); n[i < 0 ? S.length - 1 : i]++; });
  return n; };
const projOpenSteps = (p, n = projCounts(p)) => { const S = projSteps(p), first = S.findIndex((x, i) => n[i] < x.goal);
  return S.map((x, i) => n[i] < x.goal && (projMode(p) === 'ensemble' || i === first)); };
const projAllDone = (p, n = projCounts(p)) => projSteps(p).every((x, i) => n[i] >= x.goal);
const projCount = p => { const S = projSteps(p), n = projCounts(p); return S.reduce((a, x, i) => a + Math.min(n[i], x.goal), 0); };
const projPct = p => Math.min(100, Math.round(projCount(p) / Math.max(1, projTotal(p)) * 100));
const projActsAll = p => [...new Set([...projSteps(p).flatMap(x => x.acts), ...(p.acts || [])])];
// Étape qu'une activité ferait avancer maintenant (-1 : étape verrouillée ou terminée).
// cid : personnage qui participerait (une étape réservée à certains personnages n'avance qu'avec eux) ; sans cid : pour n'importe qui.
const projAllowed = (st, cid) => !cid || !st.who?.length || st.who.includes(cid);
const projTarget = (p, l, n = projCounts(p), cid) => { const S = projSteps(p), open = projOpenSteps(p, n), ok = j => open[j] && projAllowed(S[j], cid);
  const i = S.findIndex((x, j) => ok(j) && x.acts.includes(l)); if (i >= 0) return i;
  if (!(p.acts || []).includes(l)) return -1;
  const cand = S.map((x, j) => j).filter(ok); if (!cand.length) return -1;
  return cand.sort((a, b) => n[a] / S[a].goal - n[b] / S[b].goal || a - b)[0]; };
const projList = done => Object.entries(PROJECTS).filter(([, p]) => p && !!p.done === done)
  .sort((a, b) => done ? b[1].done - a[1].done : a[1].at - b[1].at);
const canEditProj = p => p.by === me || isAdminMe();
const projWho = p => [...new Set(Object.values(p.contrib || {}).map(x => x.c))].filter(isChar).sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'fr'));
const contribKey = cid => cid + ':' + isoDay(rpDay);
const projId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// Nouvelle à tous les autres joueurs, une seule fois par clé (même si deux appareils terminent l'étape en même temps).
const projNews = (pid, kind, text) => PLAYERS.filter(p => p.id !== me).forEach(p => {
  const key = 'proj:' + pid + ':' + kind + ':' + p.id, n = { to: p.id, text, charId: null };
  if (window.RP_SYNC?.newsOnce) RP_SYNC.newsOnce(key, n); else if (!NEWS.some(x => x.key === key)) NEWS.unshift({ ...n, key, read: false, at: Date.now() });
});
const projBarHtml = p => { const S = projSteps(p), tot = projTotal(p); let acc = 0;
  return `<div class="proj-bar" role="progressbar" aria-label="Avancement" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${projCount(p)}"><i style="width:${projPct(p)}%"></i>${projNamed(p) ? S.slice(0, -1).map(x => `<em style="left:${(acc += x.goal) / tot * 100}%"></em>`).join('') : ''}</div>`; };
const saveProj = (pid, fields) => { Object.assign(PROJECTS[pid], fields); window.RP_SYNC?.saveProjectFields?.(pid, fields); };
// Participation d'un personnage aujourd'hui (l = activité, null pour annuler) ; étapes terminées et fin de l'enquête annoncées à tous.
const setContrib = (pid, cid, l) => {
  const p = PROJECTS[pid]; if (!p || (p.done && l)) return;
  const k = contribKey(cid), S = projSteps(p), before = projCounts(p);
  const s = l ? projTarget(p, l, before, cid) : -1; if (l && s < 0) return;
  p.contrib ||= {};
  if (l) p.contrib[k] = { c: cid, l, p: me, s }; else delete p.contrib[k];
  window.RP_SYNC?.setContrib?.(pid, k, l ? p.contrib[k] : null);
  if (!l) { if (p.done && !projAllDone(p)) saveProj(pid, { done: null }); return; }
  const n = projCounts(p);
  if (projAllDone(p, n)) { saveProj(pid, { done: Date.now() });
    return projNews(pid, 'fin', `Enquête « ${p.title} » résolue grâce à ${andList(projWho(p).map(nameOf))} !`); }
  if (!projNamed(p)) return;
  const open = projOpenSteps(p, n);
  S.forEach((x, i) => { if (before[i] < x.goal && n[i] >= x.goal) { const next = projMode(p) === 'suite' ? S.findIndex((y, j) => open[j]) : -1;
    projNews(pid, 'etape' + i, `Enquête « ${p.title} » : étape « ${x.name} » terminée${next >= 0 ? `, l'étape « ${S[next].name} » est débloquée` : ''} (${projCount(p)}/${projTotal(p)}).`); } });
};
// Depuis la fiche : l'activité liée est cochée (ajoutée en activité spéciale si besoin), puis la participation est comptée.
const doProjAct = (id, pid, l) => {
  const p = PROJECTS[pid]; if (!p || p.done || projTarget(p, l, undefined, id) < 0 || p.contrib?.[contribKey(id)]) return;
  const s = state[id], c = C.find(x => x.id === id);
  if (!allActs(c).includes(l) && !s.specials.includes(l)) s.specials.push(l);
  s.checked.add(l); saveComplement(id); setContrib(pid, id, l);
};
// Activité décochée sur la fiche : la participation du jour qu'elle avait donnée est retirée.
const projUncheck = (id, l) => projList(false).forEach(([pid, p]) => { if (p.contrib?.[contribKey(id)]?.l === l) setContrib(pid, id, null); });
// Sur la fiche : une catégorie par enquête en cours, qui disparaît quand elle est résolue.
const projFicheHtml = id => {
  const L = projList(false).filter(([, p]) => projActsAll(p).length); if (!L.length) return '';
  return `<div class="proj-cats">${L.map(([pid, p]) => { const S = projSteps(p), n = projCounts(p), open = projOpenSteps(p, n), named = projNamed(p), mine = p.contrib?.[contribKey(id)];
    const rows = projActsAll(p).map(l => { const t = projTarget(p, l, n, id), tAll = projTarget(p, l, n), si = S.findIndex(x => x.acts.includes(l));
      // Ouverte pour d'autres mais pas pour ce personnage : étape réservée.
      const tag = t < 0 && tAll >= 0 ? `Réservée à ${andList(S[tAll].who.map(nameOf))}` : !named ? '' : t >= 0 ? (si >= 0 && S[si].acts.includes(l) && t === si ? `Étape ${si + 1}` : 'Toute l\'enquête') : n[si] >= S[si].goal ? `Étape ${si + 1} terminée` : `Étape ${si + 1} verrouillée`;
      return { l, t, tag }; }).sort((a, b) => (a.t < 0) - (b.t < 0));
    const cur = S.map((x, i) => i).filter(i => open[i]);
    return `<details class="cat fold proj-cat" data-fold="proj-${pid}" ${isFolded(id, 'proj-' + pid) ? '' : 'open'}>
      <summary><h3>Enquête · ${esc(p.title)}<small> · ${projCount(p)}/${projTotal(p)}</small></h3></summary>
      <div class="proj-cat-in">${projBarHtml(p)}
      ${named && cur.length ? `<p class="proj-cat-now">${icon('target')}<span>${cur.length > 1 ? 'Étapes en cours' : 'Étape en cours'} : ${cur.map(i => `« ${esc(S[i].name)} » (${n[i]}/${S[i].goal})`).join(', ')}</span></p>` : ''}
      ${rows.map(r => `<div class="act-wrap"><label class="act proj-act${r.t < 0 ? ' locked' : ''}"><input type="checkbox" data-proj-do="${pid}" data-proj-act="${esc(r.l)}" ${mine?.l === r.l ? 'checked' : ''} ${r.t < 0 && mine?.l !== r.l || (mine && mine.l !== r.l) ? 'disabled' : ''}><span>${r.t < 0 ? icon('lock') : ''}${esc(r.l)}${r.tag ? `<small>${r.tag}</small>` : ''}</span></label></div>`).join('')}
      <p class="reserved">${mine ? `✓ ${esc(nameOf(id))} a fait avancer l'enquête aujourd'hui (${esc(mine.l)}). Décoche pour annuler.` : 'Une participation par jour ; l\'activité cochée s\'ajoute à la fiche.'}</p></div></details>`; }).join('')}</div>`;
};
const projCardHtml = ([pid, p]) => { const S = projSteps(p), n = projCounts(p), open = projOpenSteps(p, n), who = projWho(p), named = projNamed(p), tot = projTotal(p), prog = projCount(p);
  return `<div class="proj-card${p.done ? ' done' : ''}" id="proj-${pid}"><div class="proj-top"><b>${esc(p.title)}</b>
      ${canEditProj(p) ? `<button type="button" class="link small ico-btn" data-proj-edit="${pid}" title="Modifier l'enquête" aria-label="Modifier l'enquête">${icon('pencil')}</button>` : ''}
      ${isAdminMe() ? `<button type="button" class="link small ico-btn" data-proj-del="${pid}" title="Supprimer l'enquête" aria-label="Supprimer l'enquête">${icon('trash')}</button>` : ''}</div>
    ${p.desc ? `<p class="proj-desc">${esc(p.desc)}</p>` : ''}
    ${projBarHtml(p)}
    <p class="proj-num">${prog} / ${tot} participation${tot > 1 ? 's' : ''} · ${projPct(p)} %${p.done ? ' · résolue' : ''}${named && S.length > 1 ? ` · ${projMode(p) === 'suite' ? 'étapes l\'une après l\'autre' : 'étapes menées ensemble'}` : ''}</p>
    ${named ? `<ol class="proj-steps">${S.map((x, i) => { const st = n[i] >= x.goal ? 'ok' : open[i] ? 'on' : 'lock';
      return `<li class="${st}"><span>${st === 'ok' ? '✓ ' : st === 'lock' ? icon('lock') : ''}${esc(x.name)} <small>${Math.min(n[i], x.goal)}/${x.goal}${st === 'on' ? ' · en cours' : st === 'lock' ? ' · verrouillée' : ''}</small></span>${x.acts.length ? `<small class="proj-step-acts">${x.acts.map(esc).join(', ')}</small>` : ''}${x.who.length ? `<small class="proj-step-acts proj-step-who">${icon('users')}Réservée à ${esc(andList(x.who.map(nameOf)))}</small>` : ''}</li>`; }).join('')}</ol>` : ''}
    ${p.acts?.length ? `<p class="proj-acts">${icon('target')}${named ? 'Pour toute l\'enquête' : 'Activités liées'} : ${p.acts.map(esc).join(', ')}</p>` : ''}
    ${who.length ? `<p class="ev-who">${icon('users')}<span>${who.map(cid => `<i class="yc-dot" style="background:${PLAYERS.find(x => x.id === playerOf(cid))?.color}"></i>${esc(nameOf(cid))}`).join(', ')}</span></p>` : ''}
    <small>Lancé par ${esc(PLAYER_NAME[p.by] || '?')} le ${fmtDay(new Date(p.at))}${p.done ? ` · terminé le ${fmtDay(new Date(p.done))}` : ''}</small>
    ${projView.del === pid ? `<div class="proj-confirm"><span>Supprimer cette enquête et ses participations ?</span><button type="button" class="link small danger" data-proj-del-ok="${pid}">Supprimer</button><button type="button" class="link small" data-proj-del-no>Annuler</button></div>` : ''}</div>`; };
const projActChoices = () => [...new Set(C.flatMap(c => allActs(c)))].filter(l => !(typeof isPrivateAct === 'function' && isPrivateAct(l))).sort((a, b) => a.localeCompare(b, 'fr'));
const projChipsHtml = (list, del) => `<div class="proj-chosen">${list.map((l, j) => `<span>${esc(l)}<button type="button" class="link small" data-proj-act-del="${del}${j}" aria-label="Retirer ${esc(l)}">×</button></span>`).join('')}</div>`;
const projFormHtml = () => { const p = projView.edit ? PROJECTS[projView.edit] : null, V = projView, tot = V.steps.reduce((a, x) => a + (+x.goal || 1), 0);
  return `<details class="ev-new proj-new"${V.open || p ? ' open' : ''}><summary>${icon(p ? 'pencil' : 'plus')}${p ? 'Modifier l\'enquête' : 'Ouvrir une enquête'}</summary>
    <div class="ev-form proj-form">
      <input type="text" id="proj-title" maxlength="80" placeholder="Ex. : Les disparus du vieux puits" value="${esc(p?.title || '')}" aria-label="Nom de l'enquête">
      <textarea id="proj-desc" maxlength="400" placeholder="Description (facultatif)" aria-label="Description">${esc(p?.desc || '')}</textarea>
      <datalist id="proj-act-list">${projActChoices().map(l => `<option value="${esc(l)}">`).join('')}</datalist>
      <h4 class="proj-h">Étapes <small>(facultatif)</small></h4>
      ${V.steps.length > 1 ? `<div class="place-list proj-mode" role="group" aria-label="Déroulé des étapes">
        <button type="button" data-proj-mode="suite" aria-pressed="${V.mode !== 'ensemble'}">L'une après l'autre</button>
        <button type="button" data-proj-mode="ensemble" aria-pressed="${V.mode === 'ensemble'}">Toutes ensemble</button></div>
        <p class="reserved">${V.mode === 'ensemble' ? 'Toutes les étapes avancent en même temps.' : 'Chaque étape se débloque quand la précédente est terminée ; avant, ses actions ne se cochent pas.'}</p>` : ''}
      ${V.steps.map((x, i) => `<div class="proj-step-edit">
        <div class="proj-step-top"><b>${i + 1}.</b><input type="text" data-proj-step-name="${i}" maxlength="60" value="${esc(x.name)}" placeholder="Nom de l'étape (ex. : Rassembler les matériaux)" aria-label="Nom de l'étape ${i + 1}">
          <button type="button" class="link small ico-btn" data-proj-step-del="${i}" title="Retirer l'étape" aria-label="Retirer l'étape ${i + 1}">${icon('trash')}</button></div>
        <label class="proj-goal"><span>Objectif :</span><input type="number" data-proj-step-goal="${i}" min="1" max="200" step="1" value="${x.goal}"><span>participations</span></label>
        <div class="special-row"><input type="text" class="proj-step-act" data-pstep="${i}" data-list="proj-act-list" maxlength="60" placeholder="Action de cette étape" enterkeyhint="done" aria-label="Action de l'étape ${i + 1}"><button type="button" class="btn" data-proj-step-act-add="${i}">Ajouter</button></div>
        ${projChipsHtml(x.acts, i + ':')}
        <div class="special-row proj-who-row"><span class="proj-who-lbl">Personnages</span><select data-proj-who-add="${i}" aria-label="Réserver l'étape ${i + 1} à un personnage"><option value="">${x.who.length ? 'Ajouter un personnage…' : 'Ouverte à tous · la réserver à…'}</option>${C.filter(c => !x.who.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name, 'fr')).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
        ${x.who.length ? `<div class="proj-chosen proj-who">${x.who.map((cid, j) => `<span>${icon('users')}${esc(nameOf(cid))}<button type="button" class="link small" data-proj-who-del="${i}:${j}" aria-label="Retirer ${esc(nameOf(cid))}">×</button></span>`).join('')}</div>
          <p class="reserved">Seuls ces personnages peuvent faire avancer cette étape.</p>` : ''}</div>`).join('')}
      ${V.steps.length < 10 ? `<button type="button" class="link small proj-step-add" id="proj-step-add">${icon('plus')}Ajouter une étape</button>` : ''}
      <h4 class="proj-h">${V.steps.length ? 'Actions pour toute l\'enquête <small>(font avancer l\'étape en cours)</small>' : 'Activités liées <small>(au moins une)</small>'}</h4>
      <div class="special-row"><input type="text" id="proj-act" data-list="proj-act-list" maxlength="60" placeholder="Ex. : Interroger les voisins" enterkeyhint="done" aria-label="Action pour toute l'enquête"><button type="button" class="btn" id="proj-act-add">Ajouter</button></div>
      ${projChipsHtml(V.acts, '')}
      ${V.steps.length ? `<p class="proj-goal">Objectif total : ${tot} participation${tot > 1 ? 's' : ''}</p>`
        : `<label class="proj-goal"><span>Objectif :</span><input type="number" id="proj-goal" min="1" max="500" step="1" value="${p?.goal || 20}"><span>participations</span></label>`}
      <p class="proj-err reserved" id="proj-err" hidden></p>
      <div class="proj-confirm"><button type="button" class="btn" id="proj-save">${p ? 'Enregistrer' : 'Ouvrir l\'enquête'}</button>${p ? '<button type="button" class="link small" id="proj-cancel">Annuler</button>' : ''}</div>
      ${p ? '' : '<p class="reserved">Tous les autres joueurs recevront une nouvelle et une notification.</p>'}
    </div></details>`; };
// Encart de l'accueil : les enquêtes en cours, chacun avec sa barre.
const homeProjectsHtml = () => { const L = projList(false);
  return `<section class="group-events home-proj"><h2>${icon('target')}Enquêtes<button type="button" class="link ico-btn ev-cal-btn" data-go="enquetes" title="Toutes les enquêtes" aria-label="Toutes les enquêtes">${icon('search')}</button></h2>
    ${L.length ? L.map(([pid, p]) => `<button type="button" class="proj-mini" data-proj-open="${pid}"><span>${esc(p.title)}</span><small>${projCount(p)}/${projTotal(p)}</small>${projBarHtml(p)}</button>`).join('')
      : `<p class="reserved">Aucune enquête en cours. <button type="button" class="link" data-go="enquetes">Ouvrir une enquête</button></p>`}</section>`; };
function renderProjects() {
  root.className = 't-yokai';
  const on = projList(false), off = projList(true);
  document.getElementById('view').innerHTML = `
    <p class="ev-back"><button type="button" class="link" data-go="home">‹ Compendium</button></p>
    <header><p class="kicker">${APP_NAME}</p><h1>Enquêtes</h1></header>
    <section>
      <p class="reserved">Des pistes à suivre en groupe : chaque personnage les fait avancer depuis sa fiche, dans la catégorie de l'enquête (une participation par jour).</p>
      ${on.length ? on.map(projCardHtml).join('') : '<p class="reserved">Aucune enquête en cours.</p>'}
      ${projFormHtml()}
      ${off.length ? `<details class="ev-new"${projView.showDone ? ' open' : ''} id="proj-done-fold"><summary>${icon('check')}Enquêtes résolues (${off.length})</summary><div class="ev-form">${off.map(projCardHtml).join('')}</div></details>` : ''}
    </section>`;
}
const projRefresh = () => { const y = window.scrollY, h = fullH();
  current === 'enquetes' ? renderProjects() : current === 'home' ? renderHome() : isChar(current) ? renderChar(current) : null;
  holdHeight(h); window.scrollTo({ top: y }); holdPlace(null, y); };
document.addEventListener('toggle', e => { if (e.target.classList?.contains('proj-new')) projView.open = e.target.open;
  if (e.target.id === 'proj-done-fold') projView.showDone = e.target.open; }, true);
// Les champs du formulaire survivent au réaffichage (ajout ou retrait d'une étape, d'une activité).
const projDraft = {};
const keepProjForm = () => { ['proj-title', 'proj-desc', 'proj-goal'].forEach(k => { const el = document.getElementById(k); if (el) projDraft[k] = el.value; });
  document.querySelectorAll('[data-proj-step-name]').forEach(el => { const x = projView.steps[+el.dataset.projStepName]; if (x) x.name = el.value; });
  document.querySelectorAll('[data-proj-step-goal]').forEach(el => { const x = projView.steps[+el.dataset.projStepGoal]; if (x) x.goal = Math.max(1, Math.min(200, Math.round(+el.value) || 1)); }); };
const restoreProjForm = () => Object.entries(projDraft).forEach(([k, v]) => { const el = document.getElementById(k); if (el) el.value = v; });
const projRedraw = fn => { keepProjForm(); fn?.(); projRefresh(); restoreProjForm(); };
const projClean = v => (v || '').trim().replace(/\s+/g, ' ');
const projPush = (list, v) => { if (v && !list.includes(v) && list.length < 12) list.push(v); };
const projAddAct = () => { const f = document.getElementById('proj-act'), v = projClean(f?.value); if (!v) return f?.focus();
  projRedraw(() => projPush(projView.acts, v)); document.getElementById('proj-act')?.focus(); };
const projAddStepAct = i => { const f = document.querySelector(`.proj-step-act[data-pstep="${i}"]`), v = projClean(f?.value); if (!v) return f?.focus();
  projRedraw(() => projPush(projView.steps[i].acts, v)); document.querySelector(`.proj-step-act[data-pstep="${i}"]`)?.focus(); };
const projReset = () => { Object.assign(projView, { open: false, edit: null, acts: [], steps: [], mode: 'suite' }); Object.keys(projDraft).forEach(k => delete projDraft[k]); };
document.addEventListener('click', e => {
  const t = e.target;
  const open = t.closest('[data-proj-open]'); if (open) { projView.del = null; go('enquetes'); return document.getElementById('proj-' + open.dataset.projOpen)?.scrollIntoView({ block: 'center' }); }
  const pdo = t.closest('[data-proj-do]'); if (pdo && isChar(current)) { const pid = pdo.dataset.projDo, l = pdo.dataset.projAct, y = window.scrollY, h = fullH();
    if (PROJECTS[pid]?.contrib?.[contribKey(current)]?.l === l) setContrib(pid, current, null); else doProjAct(current, pid, l);
    renderChar(current); holdHeight(h); window.scrollTo({ top: y }); return holdPlace(null, y); }
  if (t.closest('#proj-act-add')) return projAddAct();
  const sa = t.closest('[data-proj-step-act-add]'); if (sa) return projAddStepAct(+sa.dataset.projStepActAdd);
  const ad = t.closest('[data-proj-act-del]'); if (ad) { const [a, b] = ad.dataset.projActDel.split(':');
    return projRedraw(() => b === undefined ? projView.acts.splice(+a, 1) : projView.steps[+a]?.acts.splice(+b, 1)); }
  if (t.closest('#proj-step-add')) { projRedraw(() => projView.steps.length < 10 && projView.steps.push({ name: '', goal: 5, acts: [], who: [] }));
    return document.querySelector(`[data-proj-step-name="${projView.steps.length - 1}"]`)?.focus(); }
  const wd = t.closest('[data-proj-who-del]'); if (wd) { const [a, b] = wd.dataset.projWhoDel.split(':'); return projRedraw(() => projView.steps[+a]?.who.splice(+b, 1)); }
  const sd = t.closest('[data-proj-step-del]'); if (sd) return projRedraw(() => projView.steps.splice(+sd.dataset.projStepDel, 1));
  const md = t.closest('[data-proj-mode]'); if (md) return projRedraw(() => { projView.mode = md.dataset.projMode; });
  const ed = t.closest('[data-proj-edit]'); if (ed) { const pid = ed.dataset.projEdit, p = PROJECTS[pid]; projReset();
    Object.assign(projView, { edit: pid, acts: [...(p.acts || [])], mode: projMode(p), steps: projNamed(p) ? projSteps(p).map(x => ({ ...x, acts: [...x.acts], who: [...x.who] })) : [] });
    renderProjects(); return document.querySelector('.proj-new')?.scrollIntoView({ block: 'start' }); }
  if (t.closest('#proj-cancel')) { projReset(); return projRefresh(); }
  const del = t.closest('[data-proj-del]'); if (del) { projView.del = del.dataset.projDel; return projRefresh(); }
  if (t.closest('[data-proj-del-no]')) { projView.del = null; return projRefresh(); }
  const ok = t.closest('[data-proj-del-ok]'); if (ok && isAdminMe()) { const pid = ok.dataset.projDelOk; delete PROJECTS[pid]; window.RP_SYNC?.saveProject?.(pid, null);
    dropNews(PLAYERS.flatMap(p => ['new', 'fin'].map(k => 'proj:' + pid + ':' + k + ':' + p.id))); projView.del = null; return projRefresh(); }
  if (t.closest('#proj-save')) {
    keepProjForm(); const V = projView;
    const title = projClean(document.getElementById('proj-title').value), desc = document.getElementById('proj-desc').value.trim();
    projPush(V.acts, projClean(document.getElementById('proj-act').value));
    document.querySelectorAll('.proj-step-act').forEach(el => projPush(V.steps[+el.dataset.pstep].acts, projClean(el.value)));
    const steps = V.steps.map(x => ({ name: projClean(x.name), goal: Math.max(1, Math.min(200, +x.goal || 1)), acts: [...x.acts], who: [...(x.who || [])] }));
    const err = document.getElementById('proj-err'), fail = m => { err.hidden = false; err.textContent = m; };
    if (!title) return fail('Donne un nom à l\'enquête.');
    const unnamed = steps.findIndex(x => !x.name); if (unnamed >= 0) return fail(`Donne un nom à l'étape ${unnamed + 1}.`);
    if (!V.acts.length && !steps.some(x => x.acts.length)) return fail('Ajoute au moins une activité liée.');
    const empty = V.acts.length ? null : steps.find(x => !x.acts.length);
    if (empty) return fail(`L'étape « ${empty.name} » n'a aucune action : ajoute-lui une action, ou une action pour toute l'enquête.`);
    const goal = steps.length ? steps.reduce((a, x) => a + x.goal, 0) : Math.max(1, Math.min(500, Math.round(+document.getElementById('proj-goal').value) || 20));
    const fields = { v: 2, title, desc, mode: steps.length > 1 && V.mode === 'ensemble' ? 'ensemble' : 'suite', acts: [...V.acts], steps, goal };
    if (V.edit) { const pid = V.edit, p = PROJECTS[pid];
      if (p && canEditProj(p)) { fields.done = projAllDone({ ...p, ...fields }) ? (p.done || Date.now()) : null; saveProj(pid, fields); } }
    else { const pid = projId(), p = { ...fields, by: me, at: Date.now(), done: null, contrib: {} };
      PROJECTS[pid] = p; window.RP_SYNC?.saveProject?.(pid, p);
      projNews(pid, 'new', `${PLAYER_NAME[me] || 'Un joueur'} ouvre une enquête : « ${title} ».`); }
    projReset(); projRefresh();
  }
});
document.addEventListener('change', e => { const w = e.target.closest?.('[data-proj-who-add]'); if (!w || !w.value) return; const x = projView.steps[+w.dataset.projWhoAdd], v = w.value;
  projRedraw(() => { x.who ||= []; if (!x.who.includes(v)) x.who.push(v); }); });
document.addEventListener('keydown', e => { if (e.key !== 'Enter') return;
  if (e.target.id === 'proj-act') { e.preventDefault(); projAddAct(); }
  if (e.target.classList?.contains('proj-step-act')) { e.preventDefault(); projAddStepAct(+e.target.dataset.pstep); } });

const MS_NEWS = {
  'Rencontre':   (a, b) => `${a} et ${b} se sont rencontrés !`,
  'Fiançailles': (a, b) => `${a} et ${b} sont fiancés !`,
  'Mariage':     (a, b) => `${a} et ${b} se sont mariés !`,
  'Grossesse':   (a, b) => `${a} et ${b} attendent un enfant !`,
  'Naissance':   (a, b) => `Une naissance chez ${a} et ${b} !`,
  'Séparation':  (a, b) => `${a} et ${b} se sont séparés…`,
};
// Toutes les nouvelles ne partent qu'une fois validée la fiche qui les a déclenchées.
const newsReady = n => !n.src || !!state[n.src]?.done;
const myNews = () => NEWS.filter(n => n.to === me && newsReady(n));
// Nouvelles reçues pendant la journée RP en cours (elle commence à 5 h), lues ou non : historique du jour.
const newsOfToday = () => myNews().filter(n => n.at && sameDay(new Date(n.at - 5 * 3600e3), rpDay)).sort((a, b) => b.at - a.at);
const newsHour = n => new Date(n.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const isMirror = id => !!C.find(c => c.id === id)?.mirror;
const canEdit = id => C.find(c => c.id === id)?.player === me && !isMirror(id);
const shown = c => (filter === 'all' || c.player === filter) && (groupFilter === 'all' || c.groups.includes(groupFilter));
const root = document.documentElement;
// ---------- Boutons flèches : remonter tout en haut, descendre tout en bas (au-dessus du menu sur téléphone) ----------
const initScrollBtns = () => {
  if (document.querySelector('.scroll-btns')) return;
  const box = document.createElement('div'); box.className = 'scroll-btns';
  const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  box.innerHTML = `<button type="button" id="scroll-top" title="Tout en haut" aria-label="Remonter tout en haut">${arrow('M12 19V5M5 12l7-7 7 7')}</button>
    <button type="button" id="scroll-bottom" title="Tout en bas" aria-label="Descendre tout en bas">${arrow('M12 5v14M5 12l7 7 7-7')}</button>`;
  document.body.appendChild(box);
  const up = box.querySelector('#scroll-top'), down = box.querySelector('#scroll-bottom');
  const fast = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  up.addEventListener('click', () => window.scrollTo({ top: 0, behavior: fast }));
  down.addEventListener('click', () => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: fast }));
  let t = 0;
  const update = () => { cancelAnimationFrame(t); t = requestAnimationFrame(() => {
    const nav = document.querySelector('.nav'), r = nav?.getBoundingClientRect();
    const atBottom = r && r.height && r.bottom >= innerHeight - 2 && r.width >= innerWidth * .9;   // menu en bas (téléphone)
    box.style.setProperty('--fab-bottom', `${(atBottom ? r.height : 0) + 12}px`);
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    up.hidden = y < 300; down.hidden = max - y < 300;
  }); };
  addEventListener('scroll', update, { passive: true }); addEventListener('resize', update);
  new MutationObserver(update).observe(document.body, { childList: true, subtree: true });
  update();
};
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', initScrollBtns) : initScrollBtns();
const esc = s => s.replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const vars = t => `--c-bg:${t.bg};--c-gold:${t.gold};--c-text:${t.text};--c-dim:${t.dim};--c-rule:${t.rule};--c-display:${t.display}`;
// La journée RP bascule à 5 h : avant 5 h, on est encore « hier ».
const rpDay = new Date(Date.now() - 5 * 3600e3);
const today = rpDay.toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' });
const dayKey = `${rpDay.getFullYear()}-${rpDay.getMonth() + 1}-${rpDay.getDate()}`;

// Calendrier éorzéen : une lune par mois réel, en alternance astrale / ombrale.
const moonIndex = rpDay.getMonth() + 1;                 // 1 à 12
const moonNum = Math.ceil(moonIndex / 2);
const moonKind = moonIndex % 2 ? 'astrale' : 'ombrale';
const ord = (n, fem) => n === 1 ? (fem ? '1re' : '1er') : n + 'e';
const eorzeaDate = `${ord(rpDay.getDate())} soleil de la ${ord(moonNum, true)} lune ${moonKind}`;
// Météo du jour : tirage pondéré, identique pour tous les personnages d'un même foyer
// et pour vous deux (graine = date RP + foyer, pas de hasard propre à l'appareil).
const W = {
  clear:  { label:'Temps clair', icon:'midi' },
  fair:   { label:'Beau temps', icon:'aprem' },
  clouds: { label:'Nuageux', icon:'clouds' },
  fog:    { label:'Brouillard', icon:'fog' },
  wind:   { label:'Venteux', icon:'wind' },
  gales:  { label:'Bourrasques', icon:'wind' },
  rain:   { label:'Pluie', icon:'rain' },
  thunder:{ label:'Orages', icon:'thunder' },
  snow:   { label:'Neige', icon:'snow' },
  blizzard:{ label:'Blizzard', icon:'snow' },
};
// Météo « classique » de FFXIV, pour les foyers sans zone précise.
const CLASSIC = { clear:15, fair:35, clouds:20, fog:10, rain:10, wind:5, thunder:5 };
const HOMES = {
  chasseurs: { label:'Hingashi', table:{ clear:25, fair:40, clouds:10, fog:8, rain:7, wind:5, gales:5 } },
};
const weatherOn = {};

// Température du jour, calée sur une ville réelle de référence.
// Dans l'aperçu : normales mensuelles + variation du jour (pas d'accès réseau ici).
// Dans l'appli : relevé réel du jour via Open-Meteo, mis en cache une fois par jour.
const CLIMATE = { // [maxima mensuels], [minima mensuels], °C
  compiegne:   [[6,8,12,15,19,22,24,24,20,15,10,7],        [1,1,3,5,9,12,14,14,11,8,4,2]],
  marrakech:   [[18,20,23,25,29,33,37,37,33,28,23,19],     [6,8,10,12,15,18,21,21,19,15,10,7]],
  varna:       [[6,7,11,16,21,26,29,29,25,19,13,8],         [-1,0,3,8,13,17,20,20,16,11,6,1]],
  erzurum:     [[-4,-2,4,13,18,24,29,29,24,16,7,-1],        [-16,-14,-8,1,5,9,13,13,8,3,-4,-12]],
  arizona:     [[19,21,24,29,34,39,38,37,35,30,23,18],     [5,6,9,12,17,22,25,24,21,15,8,4]],   // Shaaloani (type Tucson)
  cancun:      [[28,28,30,31,32,33,33,33,32,31,29,28],      [20,20,21,23,24,25,25,25,24,23,22,21]],
  jungle:      [[28,30,32,35,35,33,32,32,32,31,29,28],      [18,18,20,22,23,23,22,22,22,21,20,18]],
  kyoto:       [[9,10,14,20,25,28,32,33,29,23,17,12],        [1,1,4,9,14,19,23,24,20,13,7,3]],
  tehran:      [[8,11,16,22,28,34,37,35,31,24,16,10],       [1,3,7,12,17,22,25,24,20,14,7,3]],
  kerala:      [[32,33,34,34,33,29,28,28,29,30,31,31],     [22,23,24,25,25,23,23,23,23,23,23,22]], // forêt tropicale indienne
  pondy:       [[29,30,32,34,37,37,36,35,34,32,30,29],     [21,22,24,26,28,28,27,26,26,25,23,22]], // Pondichéry
  alps:        [[-1,0,4,8,13,17,20,19,15,10,4,0],           [-10,-10,-6,-2,2,6,8,8,4,0,-5,-9]],   // Alpes (Ishgard)
  tahiti:      [[31,31,31,31,30,29,28,28,29,29,30,31],     [23,23,23,23,22,21,20,20,21,22,22,23]],
  vietnam:     [[25,26,29,31,33,34,34,34,32,29,27,25],     [19,20,22,24,25,26,26,25,24,23,22,20]], // centre du Vietnam
  moscow:      [[-4,-3,3,12,19,22,24,22,16,8,1,-3],        [-10,-10,-5,2,8,12,14,12,7,2,-3,-8]],
  liujia:      [[-2,0,4,7,11,15,15,14,12,6,1,-1],           [-18,-16,-11,-6,-1,3,5,4,1,-6,-13,-17]],
  rubis:       [[1,4,10,17,23,27,29,29,25,18,9,3],         [-9,-6,0,7,13,18,22,22,16,9,0,-6]],  // côte proche de Pékin
  ulaanbaatar: [[-16,-11,-2,8,16,21,23,21,15,6,-5,-14], [-27,-24,-15,-6,1,7,11,9,2,-6,-16,-24]],
  beijing:     [[2,5,12,21,27,30,31,30,26,19,10,3],      [-9,-6,0,7,13,18,22,21,15,8,0,-7]],
  lisbon:      [[15,16,19,20,23,27,29,29,27,23,18,15],   [8,9,11,12,14,17,18,19,18,15,11,9]],
  paris:       [[7,9,13,16,20,23,25,25,21,16,11,8],        [3,3,5,7,11,14,16,16,13,10,6,4]],
  mumbai:      [[31,32,33,33,34,32,30,30,31,33,34,33],   [17,18,21,24,27,26,25,25,25,24,22,19]],
};
// Grandes régions, chacune avec son climat par défaut et ses lieux. On choisit une région par jour,
// puis un ou plusieurs lieux à l'intérieur (on y voyage facilement dans la journée).
const REGIONS = {
  eorzea:   { label:'Eorzea', city:'compiegne', zones:{
    noscea:        { label:'Noscea', city:'lisbon', places:['Limsa Lominsa', 'Brumée', 'Grand Bazar'] },
    sombrelinceul: { label:'Sombrelinceul', city:'compiegne', places:['Gridania', 'Lavandière'] },
    thanalan:      { label:'Thanalan', city:'marrakech', places:["Ul'dah", 'La Coupe'] },
    coerthas:      { label:'Coerthas', city:'alps', places:['Ishgard'] },                 // Alpes, neiges éternelles
    gyr:           { label:'Gyr Abania', city:'erzurum', places:['Ala Mhigo'] },          // Turquie montagneuse
  } },
  ilsabard: { label:'Ilsabard', city:'moscow', zones:{
    garlemald:     { label:'Garlemald', city:'moscow', places:[] },                       // Moscou
    werlyt:        { label:'Werlyt', city:'varna', places:['Rocasternes'] },              // mer Noire bulgare
    corvos:        { label:'Corvos', city:'tehran', places:[] },                          // Téhéran
  } },
  othard:   { label:'Othard', city:'beijing', zones:{
    steppe:        { label:"Steppe d'Azim", city:'ulaanbaatar', places:[] },
    yanxia:        { label:'Yanxia', city:'liujia', places:['Liujia', 'Doma', 'Porte des Cieux : Temple des Héritiers des Dosojins'] },
    rubis:         { label:'Mer de Rubis', city:'rubis', places:[] },
    hingashi:      { label:'Hingashi', city:'beijing', places:['Shirogane', 'Kugane', 'Chez Hokkyoku', 'Chez Unegen'] },
    nagxia:        { label:'Nagxia', city:'vietnam', places:[] },                         // centre du Vietnam
  } },
  thavnair: { label:'Thavnair', city:'mumbai', zones:{
    ile:           { label:'Île de Thavnair', city:'mumbai', places:['Radz-at-Han', 'Yedlihmad', 'Jungle des Sangha'] },
    mersdusud:     { label:'Îles des Mers du Sud', city:'tahiti', places:[] },            // Tahiti
  } },
  tural:    { label:'Tural', city:'cancun', places:['S9', "Elek'Trique", 'Les Faubourgs', 'Tuliyollal', "Yak T'el", 'Shaaloani'] },
  autres:   { label:'Autres', city:null, places:[] },   // lieux libres : climat du foyer
};
// Ordre d'affichage, identique sur toutes les fiches.
const REGION_ORDER = ['eorzea', 'ilsabard', 'othard', 'thavnair', 'tural', 'autres'];
const HIDDEN_REGIONS = {}, HIDDEN_ZONES = {};   // id → régions ou zones absentes de sa fiche
// Lieux visibles seulement par certains personnages : { lieu: [ids] }.
const PRIVATE_PLACES = {};
const canSee = (id, pl) => !PRIVATE_PLACES[pl] || PRIVATE_PLACES[pl].includes(id);
const PLACE_REGION = {}, ZONE_OF = {};
Object.entries(REGIONS).forEach(([r, x]) => {
  if (x.zones) x.places = Object.entries(x.zones).flatMap(([z, zone]) => zone.places.map(pl => (ZONE_OF[pl] = z, pl)));
  x.places.forEach(pl => PLACE_REGION[pl] = r);
});
const REGION_NAME = {};
// « Yak T'el » s'écrit ici comme dans le jeu ; Journée RP écrit encore « Yak'Tel » : à convertir à la recopie.
// Climat propre de certains lieux (ville réelle de référence).
const PLACE_CLIMATE = {
  'Grand Bazar':'lisbon', 'Limsa Lominsa':'lisbon', 'Brumée':'lisbon',     // Noscea : Portugal
  'Gridania':'compiegne', 'Lavandière':'compiegne',                  // Gridania : forêt de Compiègne
  "Ul'dah":'marrakech',                                             // Ul'dah : Maroc
  'Rocasternes':'varna', 'Ala Mhigo':'erzurum',                     // Gyr Abania : mer Noire / Turquie montagneuse
  'Shaaloani':'arizona',                                             // Shaaloani : plaines arides type Arizona
  'Tuliyollal':'cancun', "Yak T'el":'jungle',                        // Tural : côte caraïbe / jungle mexicaine
  'Liujia':'liujia', 'Shirogane':'beijing', 'Kugane':'beijing', 'Chez Hokkyoku':'beijing', 'Chez Unegen':'beijing', 'Doma':'kyoto',   // Doma : plaines tempérées et humides (type Kyoto)
  'Jungle des Sangha':'kerala', 'Yedlihmad':'pondy', 'Radz-at-Han':'mumbai',
  'Ishgard':'alps',
  'La Coupe':'marrakech',                                           // Thanalan, comme Ul'dah
};
const HOME_REGION = { chasseurs:'othard' };
const DEFAULT_CITY = { chasseurs:'beijing' };
// Exceptions, pour un personnage qui vit ailleurs : { id: ville }, { id: région }, { id: libellé }.
const DEFAULT_CITY_OF = {}, HOME_REGION_OF = {}, HOME_LABEL_OF = {};
const defaultCity = id => DEFAULT_CITY_OF[id] || DEFAULT_CITY[HOME_OF[id]] || null;
const homeRegion = id => HOME_REGION_OF[id] || HOME_REGION[HOME_OF[id]] || null;
const regionOf = id => state[id].region || homeRegion(id);
const climatesFor = id => {
  const t = state[id].trip;
  if (!t) return climatesAt(id, regionOf(id), state[id].places, state[id].zone);
  // Mode voyage : météo du départ, puis de l'arrivée.
  const leg = (l, tag) => !l.region ? [] : climatesAt(id, l.region, l.places, l.zone)
    .map(x => ({ ...x, where: `${tag} · ${x.where || REGIONS[l.region].label}` }));
  return [...leg(t.from, 'Départ'), ...leg(t.to, 'Arrivée')];
};
const TRAVEL_MODES = ['Éthérite', 'Monture', 'Bateau', 'Aéronef'];
// Durée d'un voyage (en minutes) : « 2 h 30 », « 45 min », « 3 j 4 h ».
const fmtDur = m => { m = Math.round(m || 0); const j = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mn = m % 60;
  return j ? `${j} j${h ? ' ' + h + ' h' : ''}` : h ? `${h} h${mn ? ' ' + String(mn).padStart(2, '0') : ''}` : `${mn} min`; };
const tripBits = t => [t.minutes ? fmtDur(t.minutes) : '', [...(t.modes || [])].join(', '), t.reason ? 'motif : ' + t.reason : ''].filter(Boolean).join(' · ');
const zoneOf = T => T.zone && REGIONS[T.region]?.zones?.[T.zone];
// Régions où l'on peut cocher des lieux de plusieurs zones le même jour (ex. Sombrelinceul et La Noscea).
const MULTI_ZONE = ['eorzea'];
const legLabel = l => !l || !l.region ? '…' : l.places.size ? [...l.places].join(', ') : zoneOf(l)?.label || REGIONS[l.region].label;
const climatesAt = (id, R, places, zone) => {
  const reg = REGIONS[R];
  if (!reg) return defaultCity(id) ? [{ city: defaultCity(id), where: HOME_LABEL_OF[id] || null }] : [];
  const byCity = {};
  [...places].filter(pl => PLACE_CLIMATE[pl]).forEach(pl => (byCity[PLACE_CLIMATE[pl]] ||= []).push(pl));
  const list = Object.entries(byCity).map(([city, pls]) => ({ city, where: pls.join(', ') }));
  if (list.length) return list;
  const z = zone && reg.zones?.[zone];
  if (z) return [{ city: z.city, where: z.label }];
  if (R === homeRegion(id) || !reg.city) return defaultCity(id) ? [{ city: defaultCity(id), where: reg.city ? (HOME_LABEL_OF[id] || null) : reg.label }] : [];
  return [{ city: reg.city, where: reg.label }];
};
const TEMP_CITY = id => climatesFor(id)[0]?.city || null;
const keyOf = day => `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
const tempAt = (city, day) => {
  const m = day.getMonth(), d = Math.round((seeded(keyOf(day) + ':t:' + city) - .5) * 6);
  return { max: CLIMATE[city][0][m] + d, min: CLIMATE[city][1][m] + d };
};
const deg = n => (n < 0 ? '−' + (-n) : n) + '°';
const HOME_OF = Object.fromEntries(C.map(c => [c.id, 'chasseurs']));   // tous rattachés à Hingashi
const seeded = str => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
// Météo cohérente avec la température : pour les personnages rattachés à une ville réelle,
// on part du climat du mois (fréquence des jours de pluie, vent, brouillard) et de l'écart
// du jour à la normale (plus chaud → plus dégagé, plus froid → plus couvert ou neigeux).
const WET = { // probabilité d'un jour de précipitations, par mois
  compiegne:   [.4,.35,.36,.34,.35,.3,.27,.26,.3,.36,.4,.42],
  marrakech:   [.1,.1,.1,.1,.06,.02,.01,.02,.04,.08,.1,.1],
  varna:       [.35,.3,.3,.3,.3,.25,.15,.12,.15,.25,.3,.35],
  erzurum:     [.3,.3,.35,.4,.45,.25,.1,.08,.1,.25,.25,.3],
  arizona:     [.08,.08,.06,.03,.02,.05,.3,.3,.15,.07,.05,.1],   // mousson d'été
  cancun:      [.2,.12,.1,.08,.15,.35,.3,.35,.5,.45,.3,.25],
  jungle:      [.4,.3,.25,.2,.35,.7,.75,.75,.8,.7,.55,.45],
  kyoto:       [.25,.28,.35,.35,.35,.5,.45,.3,.4,.3,.25,.22],
  tehran:      [.2,.2,.25,.2,.12,.03,.02,.02,.02,.1,.15,.2],
  kerala:      [.05,.05,.1,.25,.45,.85,.85,.8,.6,.6,.4,.1],
  pondy:       [.1,.05,.03,.05,.1,.15,.2,.25,.3,.5,.55,.3],
  alps:        [.4,.38,.42,.45,.5,.5,.48,.48,.42,.4,.42,.42],
  tahiti:      [.6,.55,.55,.45,.35,.25,.2,.2,.25,.35,.45,.55],
  vietnam:     [.3,.2,.15,.15,.25,.25,.25,.3,.5,.65,.6,.45],
  moscow:      [.45,.4,.35,.35,.35,.4,.4,.4,.4,.45,.5,.5],
  liujia:      [.2,.25,.3,.35,.3,.45,.6,.6,.4,.25,.2,.2],
  rubis:       [.06,.07,.1,.15,.2,.35,.5,.45,.25,.15,.1,.06],
  ulaanbaatar: [.08,.07,.08,.12,.2,.35,.45,.42,.25,.1,.08,.08],
  beijing:     [.05,.06,.1,.15,.2,.32,.48,.4,.22,.14,.08,.05],
  lisbon:      [.4,.36,.3,.34,.25,.1,.04,.05,.15,.32,.4,.42],
  paris:       [.38,.33,.34,.32,.34,.28,.25,.24,.27,.33,.37,.4],
  mumbai:      [.01,.01,.01,.01,.05,.6,.85,.8,.55,.12,.04,.01],
};
// Neige. Pour chaque lieu : mois de neige renforcée et fréquence,
// fenêtre de tirage de l'enneigement [mois, jour, durée], fenêtre du dégel, date limite du dégel,
// seuil de maximale sous lequel les précipitations tombent en neige, et seuil de redoux pour le dégel.
const SNOW = {
  // Steppe (Oulan-Bator) : sol enneigé de fin novembre / début décembre à mars.
  ulaanbaatar: { season:[10,11,0,1,2], boost:.28, start:[10,20,21], thaw:[2,1,31], latest:[3,15], line:1, melt:0 },
  // Liujia (haut plateau tibétain) : hivers très neigeux, neige au sol de fin octobre à avril.
  // Ala Mhigo (Turquie montagneuse) : sol enneigé de fin novembre / mi-décembre à mars.
  erzurum:     { season:[11,0,1,2], boost:.35, start:[10,25,21], thaw:[2,5,25], latest:[3,15], line:1, melt:2 },
  // Ishgard : neiges éternelles, la neige ne quitte jamais le sol.
  alps:        { eternal:true, season:[0,1,2,3,4,9,10,11], boost:.45, line:3 },
  // Garlemald (Moscou) : sol enneigé de mi-novembre à fin mars / avril.
  moscow:      { season:[10,11,0,1,2], boost:.45, start:[10,10,25], thaw:[2,15,25], latest:[3,20], line:1, melt:1 },
  liujia:      { season:[9,10,11,0,1,2,3], boost:.5, start:[9,15,21], thaw:[3,1,30], latest:[4,20], line:4, melt:4 },
};
// Premier jour de fonte de l'hiver qui se termine l'année y.
const thawDay = (city, y) => {
  const cfg = SNOW[city];
  const thawFrom = new Date(y, cfg.thaw[0], cfg.thaw[1] + Math.floor(seeded(city + ':thaw:' + (y - 1)) * cfg.thaw[2]));
  const latest = new Date(y, cfg.latest[0], cfg.latest[1]);
  for (let d = new Date(thawFrom); d < latest; d.setDate(d.getDate() + 1)) if (tempAt(city, d).max > cfg.melt) return new Date(d);
  return latest;
};
const snowCoverOn = (city, day) => {
  const cfg = SNOW[city]; if (!cfg) return false;
  if (cfg.eternal) return true;
  const y = day.getMonth() >= 6 ? day.getFullYear() : day.getFullYear() - 1;   // année de début de l'hiver
  const end = thawDay(city, y + 1);
  const start = new Date(y, cfg.start[0], cfg.start[1] + Math.floor(seeded(city + ':cover:' + y) * cfg.start[2]));
  if (day < start || day >= end) return false;
  for (let d = new Date(start); d <= day; d.setDate(d.getDate() + 1)) {
    const w = cityWeather(city, tempAt(city, d), d);
    if (w === W.snow || w === W.blizzard) return true;
  }
  return false;
};
const WINDY = { tehran:[2,3,4],  alps:[0,1,2,11], tahiti:[5,6,7],  varna:[0,1,11],  cancun:[8,9],  marrakech:[2,3,4], ulaanbaatar:[2,3,4,5], liujia:[0,1,2,3,11], rubis:[2,3,4,10], beijing:[3,4] };        // mois venteux (index 0 à 11)
const FOGGY = { kyoto:[5,10],  kerala:[11,0,1],  moscow:[9,10], vietnam:[0,1], alps:[9,10],  varna:[10,11,0,1],  jungle:[0,1,10,11],  compiegne:[9,10,11,0,1], rubis:[3,4,5,6,11,0], beijing:[0,1,10,11], lisbon:[9,10,11,0], paris:[9,10,11,0,1] };
const STORMY = { kyoto:[6,7,8],  tehran:[3,4],  kerala:[3,4,9,10], pondy:[9,10,11],  tahiti:[11,0,1,2], vietnam:[8,9,10], alps:[5,6,7], moscow:[5,6,7],  varna:[5,6], erzurum:[4,5],  cancun:[5,6,7,8,9], jungle:[4,5,6,7,8,9],  compiegne:[5,6,7], marrakech:[7,8], rubis:[5,6,7], mumbai:[5,9], beijing:[5,6,7], paris:[5,6,7], ulaanbaatar:[6,7] }; // pluies orageuses
// Blizzards de la steppe : seulement en décembre et janvier, par épisodes de 1 à 3 jours,
// environ 5 à 6 jours par mois (10 à 12 par an) ; une année sur dix environ est exceptionnelle (8 à 10 par mois).
const BLIZZARD = { ulaanbaatar: { months: [11, 0], perMonth: [5, 6], wild: [8, 10], wildOdds: .1 } };
const blizzCache = {};
const blizzardDays = (city, y, m) => blizzCache[city + y + '-' + m] ||= (() => {
  const B = BLIZZARD[city], days = new Set(); if (!B?.months.includes(m)) return days;
  const wild = seeded(city + ':blizz-year:' + y) < B.wildOdds, [lo, hi] = wild ? B.wild : B.perMonth;
  const n = lo + Math.floor(seeded(city + ':blizz-n:' + y + '-' + m) * (hi - lo + 1)), len = daysIn(y, m);
  for (let i = 0; days.size < n && i < 60; i++) {
    const start = 1 + Math.floor(seeded(city + ':blizz:' + y + '-' + m + ':' + i) * len), run = 1 + Math.floor(seeded(city + ':blizz-run:' + y + '-' + m + ':' + i) * 3);
    for (let d = start; d < start + run && d <= len && days.size < n; d++) days.add(d);
  }
  return days; })();
const cityWeather = (city, tp, day = rpDay) => {
  const m = day.getMonth(), dk = keyOf(day), dev = tp.max - CLIMATE[city][0][m];        // −3 à +3
  if (BLIZZARD[city] && blizzardDays(city, day.getFullYear(), m).has(day.getDate())) return W.blizzard;
  let base = WET[city][m];
  // Steppe en hiver : on force un peu la neige pour l'ambiance (environ un jour sur trois ou quatre).
  if (SNOW[city]?.season.includes(m)) base = Math.max(base, SNOW[city].boost);
  const wet = Math.min(.95, Math.max(0, base * (1 - dev / 5)));
  const r = seeded(dk + ':w:' + city), r2 = seeded(dk + ':w2:' + city);
  if (r < wet) {
    if (tp.max <= (SNOW[city]?.line ?? 1)) return !BLIZZARD[city] && tp.min <= -15 && r2 < .35 ? W.blizzard : W.snow;
    return (STORMY[city] || []).includes(m) && r2 < .45 ? W.thunder : W.rain;
  }
  if ((FOGGY[city] || []).includes(m) && r2 < .25) return W.fog;
  if ((WINDY[city] || []).includes(m) && r2 > .7) return r2 > .88 ? W.gales : W.wind;
  if (r < wet + .2) return W.clouds;
  return dev > 0 ? W.clear : W.fair;
};
// Conditions du jour : une entrée par climat (plusieurs seulement si l'on voyage en Eorzea).
const conditionsFor = id => {
  const home = HOMES[HOME_OF[id]]; if (!home) return [];
  const cl = climatesFor(id);   // un lieu à climat propre (ex. Tuliyollal) s'affiche même sans la case
  if (!cl.length && home.optIn && !weatherOn[HOME_OF[id]]) return [];
  if (cl.length) return cl.map(({ city, where }) => { const tp = tempAt(city, rpDay); return { ...cityWeather(city, tp), tp, where: where || home.label }; });
  if (home.fixed) {   // ciel immuable (Solution Nine) : seule la température varie d'un jour à l'autre
    const [lo, hi] = home.temp, min = lo + Math.round(seeded(dayKey + ':' + HOME_OF[id] + ':min') * 4), max = Math.min(hi, min + 5 + Math.round(seeded(dayKey + ':' + HOME_OF[id] + ':max') * 5));
    return [{ ...W[home.fixed], tp: { max, min }, where: home.label }];
  }
  let r = seeded(dayKey + ':' + HOME_OF[id]) * 100;
  for (const [k, w] of Object.entries(home.table)) { if ((r -= w) < 0) return [{ ...W[k], tp:null, where: home.label }]; }
  return [{ ...W.fair, tp:null, where: home.label }];
};
const weatherFor = id => conditionsFor(id)[0] || null;

// Couples : paires de personnages (aucune pour l'instant).
const PAIRS = [];
const pairOf = id => PAIRS.find(p => p.includes(id));
// Nuit calme : partagée entre les deux joueurs (cochée chez l'un, elle l'est chez l'autre).
const calmBy = {};   // id → { with } (personnage, PNJ ou null)
const CALM_LINES = [
  (a, b) => `${a} et ${b} ont passé une nuit calme ensemble.`,
  (a, b) => `Nuit paisible pour ${a} et ${b}.`,
  (a, b) => `${a} a passé une nuit tranquille en compagnie de ${b}.`,
  (a, b) => `Une nuit sans histoire, sous le même toit : ${a} et ${b}.`,
  (a, b) => `${a} et ${b} se sont endormis tôt, tout simplement.`,
  (a, b) => `Nuit calme et reposante pour ${a} et ${b}.`,
];
const calmKey = (a, b) => 'calm:' + keyOf(rpDay) + ':' + [a, b].sort().join('+');
const syncCalmState = id => { const s = state[id]; if (!s) return; s.nightStates ||= new Set(); calmBy[id] ? s.nightStates.add('Nuit calme') : s.nightStates.delete('Nuit calme'); };
const setCalm = (id, on, w) => {
  const unlink = x => { const o = calmBy[x]?.with; if (o && isChar(o) && calmBy[o]?.with === x) { delete calmBy[o]; syncCalmState(o); dropNews([calmKey(x, o)]); } delete calmBy[x]; syncCalmState(x); };
  unlink(id);
  if (!on) return;
  const p = w === undefined ? partnerOf(id) : (w || null);
  if (p && isChar(p)) unlink(p);
  calmBy[id] = { with: p }; syncCalmState(id);
  if (p && isChar(p)) {
    calmBy[p] = { with: id }; syncCalmState(p);
    const k = calmKey(id, p); notify(id, p, pickLine(CALM_LINES, k)(nameOf(p), nameOf(id)), k);   // la nouvelle parle d'abord du personnage du destinataire
  }
};
const calmWithOf = id => calmBy[id]?.with || null;
// Libellé « Nuit calme avec … » dans les résumés.
const calmLabel = (id, w) => 'Nuit calme' + (w ? ' avec ' + whoLabel(w) : '');
const isChar = x => C.some(c => c.id === x);
// Vue publique (images envoyées sur le salon Discord commun) : ni « Nuit précédente » ni « Nuit à venir » dans le récap.
let publicView = false;
// Lignes de nuit (nuit précédente, nuit à venir, historique) : visibles seulement du joueur du personnage
// et des joueurs de son couple ; jamais dans la vue publique (images Discord).
const seesNights = id => !publicView && (playerOf(id) === me || !!pairOf(id)?.some(x => playerOf(x) === me));
const partnerOf = id => pairOf(id)?.find(x => x !== id) || null;
const charByName = v => C.find(c => c.name.toLowerCase() === v.toLowerCase())?.id || null;
const whoLabel = x => isChar(x) ? nameOf(x) : x;
const nameOf = id => C.find(x => x.id === id).name;
// Journée jouée en RP : cochée par binôme (les deux fiches comptent comme remplies, même sans activités).
const rpPlayed = {};   // id → id du partenaire de jeu, ou 'pnj' (seul·e ou avec des PNJ)
const setRp = (id, on, w) => {
  const unlink = x => { const o = rpPlayed[x]; if (o && isChar(o) && rpPlayed[o] === x) delete rpPlayed[o]; delete rpPlayed[x]; };
  unlink(id);
  if (!on) return;
  const p = w || 'pnj';
  if (isChar(p)) unlink(p);
  rpPlayed[id] = p; if (isChar(p)) rpPlayed[p] = id;
};
const rpLabel = id => { const w = rpPlayed[id]; return w ? 'Journée jouée en RP' + (isChar(w) ? ' avec ' + nameOf(w) : '') : ''; };
// Activités qui n'apparaissent que sous condition (aucune pour l'instant) : { id: { activité: () => booléen } }.
const CONDITIONAL_ACTS = {};
const actAvailable = (id, label) => !CONDITIONAL_ACTS[id]?.[label] || CONDITIONAL_ACTS[id][label]();
// Activités avec une précision libre (affichée dans le résumé).
// « Contrat de chasse » : durée en jours, rang D → SSS, monstre traqué et lieu de la chasse.
// Le contrat court sur plusieurs jours : il se recoche tout seul chaque jour jusqu'à son terme (jour 2/3…).
const CONTRACT_ACT = 'Contrat de chasse';
const RANKS = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
const CONTRACTS = {};   // id → { start:'AAAA-MM-JJ', days, rank, monster, place }
const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayIndex = k => Math.round((new Date(isoDay(rpDay) + 'T12:00') - new Date(k.start + 'T12:00')) / 864e5) + 1;
const activeContract = id => { const p = contratDuJour(id); if (p) return p; const k = CONTRACTS[id]; if (!k) return null; const n = dayIndex(k);
  return n >= 1 && (!k.days || n <= k.days) ? { ...k, n } : null; };
const contractDay = k => !k.days ? `jour ${k.n}` : k.days === 1 ? '1 jour' : k.n === k.days ? `dernier jour (${k.n}/${k.days})` : `jour ${k.n}/${k.days}`;
const contractText = k => { if (!k) return ''; const bits = [!k.days ? `jour ${k.n}` : k.days === 1 ? '1 jour' : `jour ${k.n}/${k.days}`];
  if (k.rank) bits.unshift('rang ' + k.rank);
  const what = [k.monster, k.place].filter(Boolean).join(' · ');
  return ` (${bits.join(', ')})` + (what ? ' : ' + what : ''); };
// Activités dont la précision est tirée au sort quand on les coche (le tirage est gardé pour la journée).
const JUNK_ACT = 'Commande de malbouffe';
const RANDOM_ACTS = { [JUNK_ACT]: ['Maxi kebab « Fighter Bouffeur »', 'Pizza « Tartaglia »', 'Mégapizza 6 fromages', 'Tacos tulliyolois', 'Ramen', 'Sushis',
  'Pizza kebab', 'Poulet croustillant « Chik&Dip »', 'Burger smashé « Night Vision »', 'Panini « La mama del Arcadioni »', 'Triple burger frites',
  '« Le bouche artère », burger quatre étages', 'Crêpes sucrées', 'Crêpes salées « Thunder Fury »'] };
const drawFor = (label, not) => { const l = RANDOM_ACTS[label].filter(x => x !== not); return l[Math.floor(Math.random() * l.length)]; };
// Plat le plus commandé de l'année (wrap des personnages qui ont l'activité « Commande de malbouffe »).
const junkOfYear = (c, y) => tally(Array.from({ length: 366 }, (_, i) => new Date(y, 0, 1 + i)).filter(d => d.getFullYear() === y && d <= rpDay).map(d => {
  if (sameDay(d, rpDay)) return state[c.id].checked.has(JUNK_ACT) ? state[c.id].details?.[JUNK_ACT] : null;
  const e = typeof HISTORY === 'undefined' ? null : HISTORY[c.id]?.[keyOf(d)];
  return e && (e.checked?.has?.(JUNK_ACT) || e.checked?.includes?.(JUNK_ACT)) ? e.details?.[JUNK_ACT] : null;
}).filter(Boolean));
const DETAIL_ACTS = { 'Visite touristique':'Lieu visité (ex. : Phare de Limsa)', 'Tourisme et Découverte':'Lieu découvert (ex. : Château de Doma)' };
// Image du récap pour l'embed Discord : la fiche validée est convertie en PNG (sans le pied de page).
// Dans l'appli, ce PNG part en pièce jointe du webhook ; ici, on l'affiche pour vérifier le rendu.
const loadH2I = () => window.htmlToImage ? Promise.resolve(window.htmlToImage) : new Promise((ok, ko) => {
  const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js';
  sc.onload = () => ok(window.htmlToImage); sc.onerror = ko; document.head.appendChild(sc); });
const recapPng = async id => {
  const out = document.getElementById('png-out-' + id), card = document.querySelector('#view .recap');
  out.innerHTML = '<p class="reserved">Création de l\'image…</p>';
  try {
    const h2i = await loadH2I(); await document.fonts.ready;
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#111';
    card.classList.add('capturing');
    const url = await h2i.toPng(card, { pixelRatio: 2, backgroundColor: bg, cacheBust: true }).finally(() => card.classList.remove('capturing'));
    const name = `${id}-${isoDay(rpDay)}.png`;
    out.innerHTML = `<figure class="png-fig"><img src="${url}" alt="Image du récap envoyée sur Discord">
      <figcaption><a href="${url}" download="${name}">Télécharger l'image</a></figcaption></figure>`;
  } catch (e) { out.innerHTML = '<p class="reserved">Impossible de créer l\'image.</p>'; }
};
// ---------- Chronologie : états de la nuit (précédente et à venir) ----------
// Les états se cumulent, sauf Agité / Calme.
const NIGHT_STATES = ['Nuit calme', 'Cauchemar', 'Insomnie', 'A été agité', 'A été pot de colle', 'A été calme', "N'a pas été au lit en même temps"];
const NIGHT_EXCL = [['A été agité', 'A été calme']];
const NIGHT_ICON = { 'Nuit calme':'nuit', 'Cauchemar':'ghost', 'Insomnie':'wakeful', 'A été agité':'zigzag', 'A été pot de colle':'cuddle', 'A été calme':'feather', "N'a pas été au lit en même temps":'clock' };
const nightStatesText = (id, list, notes, calmW) => [...(list || [])].map(x => (x === 'Nuit calme' ? calmLabel(id, calmW) : physLabel(id, x)) + (notes?.[x] ? ` (${notes[x]})` : '')).join(', ');
// « Détails et précisions » sous chaque choix de nuit coché (scope : 'next' ou 'prev').
const nightNoteInput = () => '';   // pas de précisions sous les choix de nuit (celles déjà saisies restent affichées)
// Nuit précédente = la « nuit à venir » d'hier (même nuit), relue dans l'historique et modifiable ici.
const prevDay = () => { const d = new Date(rpDay); d.setDate(d.getDate() - 1); return d; };
const PREV_LOCAL = {};   // aperçu : pas d'historique réel
const prevEntry = id => (typeof HISTORY !== 'undefined' ? HISTORY[id]?.[keyOf(prevDay())] : PREV_LOCAL[id]) || null;
const setPrev = (id, patch) => {
  const d = prevDay(), cur = typeof HISTORY !== 'undefined' ? ((HISTORY[id] ||= {})[keyOf(d)] ||= {}) : (PREV_LOCAL[id] ||= {});
  Object.assign(cur, patch);
  window.RP_SYNC?.patchPast?.(id, d, patch);
};
const prevNight = id => { const e = prevEntry(id); return { states: [...(e?.nightStates || [])], note: e?.nightNote || '', notes: { ...(e?.nightNotes || {}) }, calmWith: e?.calmWith || null }; };
const prevNightLine = id => { const n = prevNight(id); if (!n.states.length && !n.note) return '';
  return `<p class="where">${icon('nuit')}<span>Nuit précédente : ${esc([nightStatesText(id, n.states, n.notes, n.calmWith), n.note].filter(Boolean).join(' · '))}</span></p>`; };
const nightLine = id => { const s = state[id];
  return s.nightStates?.size ? `<p class="where night-line">${icon('nuit')}<span>Nuit à venir : ${esc(nightStatesText(id, s.nightStates, s.nightNotes || {}, calmWithOf(id)))}</span></p>` : ''; };

// Situation spéciale (maladie, hospitalisation…) : reste affichée en haut de la fiche jusqu'à ce qu'on la retire.
const alerts = {};   // id → texte
// Évènements de groupe, reconductibles chaque jour jusqu'à leur fin.
const EVENTS = [];   // { id, label, group, except: [ids], active, today }
const eventsFor = c => EVENTS.filter(e => e.active && c.groups.includes(e.group) && !(e.except || []).includes(c.id));
const alertBlock = (id, editable) => {
  const a = alerts[id];
  if (a) return `<div class="alert" role="note">${icon('warn')}<p><strong>Attention</strong>${esc(a)}</p>${editable ? `<button type="button" class="link ico-btn" id="alert-off-${id}" title="Retirer" aria-label="Retirer">${icon('minus')}</button>` : ''}</div>`;
  if (!editable) return '';
  return state[id].alertEdit
    ? `<div class="alert edit">${icon('warn')}<input type="text" id="alert-text-${id}" placeholder="Ex. : blessure à l'épaule"><button type="button" class="btn" id="alert-save-${id}">Afficher</button></div>`
    : `<button type="button" class="link alert-add ico-btn" id="alert-add-${id}" title="Signaler une situation spéciale" aria-label="Signaler une situation spéciale">${icon('plus')}${icon('warn')}</button>`;
};
const eventsBlock = (c, editable) => eventsFor(c).map(e => editable
  ? `<div class="event">${icon('flag')}<label class="check-inline"><input type="checkbox" data-event="${e.id}" ${e.today ? 'checked' : ''}> ${esc(e.label)} — en vigueur aujourd'hui</label><button type="button" class="link ico-btn" data-event-end="${e.id}" title="Fin de l&#39;évènement" aria-label="Fin de l&#39;évènement">${icon('check')}</button></div>`
  : (e.today ? `<p class="where">${icon('flag')}<span>${esc(e.label)}</span></p>` : '')).join('');

// ---------- Fêtes saisonnières de FFXIV ----------
// Dates habituelles ; les dates exactes sont annoncées chaque année et pourront être ajustées.
const FESTIVALS = [
  { name:'Fête de la Transition', from:[11,31], to:[0,14] },
  { name:'La Valention', from:[1,1], to:[1,14] },
  { name:'Fête des Demoiselles', from:[2,1], to:[2,14] },
  { name:'Fête des Proeufs', from:[3,1], to:[3,14] },
  { name:'Festival du Gold Saucer', from:[4,15], to:[4,31] },
  { name:'Feux de la Mort', from:[7,1], to:[7,15] },
  { name:'Fête de la Commémoration', from:[7,20], to:[8,5] },
  { name:'Veillée des Saints', from:[9,18], to:[9,31] },
  { name:'La fête des étoiles', from:[11,15], to:[11,30] },
];
const md = (m, d) => m * 100 + d;
const festivalOn = day => {
  const x = md(day.getMonth(), day.getDate());
  return FESTIVALS.find(f => { const a = md(...f.from), b = md(...f.to); return a <= b ? x >= a && x <= b : x >= a || x <= b; }) || null;
};

// Les fêtes ne concernent que les personnages présents en Eorzea ce jour-là.
const inEorzeaToday = id => {
  const s = state[id];
  if (s.trip) return [s.trip.from, s.trip.to].some(l => l.region === 'eorzea');
  return (s.region || homeRegion(id)) === 'eorzea';
};
const inEorzeaRec = (c, rec) => rec?.real ? inEorzeaToday(c.id) : rec?.place ? PLACE_REGION[rec.place] === 'eorzea' : homeRegion(c.id) === 'eorzea';
const festivalFor = (c, d, rec) => inEorzeaRec(c, rec) ? festivalOn(d) : null;

// Anniversaires (dates éorzéennes des fiches converties : une lune par mois, astrale puis ombrale).
const BIRTHDAYS = { unegen:[11,12], hokkyoku:[1,29] };
const FRIENDS = [];
// Anniversaires vus dans un seul sens (qui voit → de qui).
const SEES_BIRTHDAY = {};
const linkedTo = id => [...new Set([...[...PAIRS, ...FRIENDS].filter(p => p.includes(id)).map(p => p.find(x => x !== id)), ...(SEES_BIRTHDAY[id] || [])])];
// Anniversaires de PNJ proches (enfants…), affichés sur les fiches indiquées.
const PNJ_BIRTHDAYS = [];   // { name, date: [mois − 1, jour], for: [ids] }
// Né un 29 février : fêté le 28 février les années non bissextiles.
const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const bdayOn = ([m, day], d) => d.getMonth() === m && (d.getDate() === day || (m === 1 && day === 29 && !isLeap(d.getFullYear()) && d.getDate() === 28));
const birthdaysOn = (id, d) => [...[id, ...linkedTo(id)].filter(x => BIRTHDAYS[x] && bdayOn(BIRTHDAYS[x], d)).map(x => [nameOf(x), BIRTHDAYS[x]]),
    ...PNJ_BIRTHDAYS.filter(b => b.for.includes(id) && bdayOn(b.date, d)).map(b => [b.name, b.date])]
  .map(([n, [m, day]]) => 'Anniversaire ' + (/^[aeiouéè]/i.test(n) ? "d'" : 'de ') + n + (day !== d.getDate() ? ` (${day} en réalité)` : ''));
const specialDays = (c, d, rec) => [...birthdaysOn(c.id, d), ...(f => f ? [f.name] : [])(festivalFor(c, d, rec))];

// ---------- États du jour : physique et mental ----------
// « En forme » exclut les autres états physiques ; Bon moral / Petit moral et Flemme / Productif s'excluent.
const PHYS = ['En forme', 'Fatigue', 'Douleur', 'Maladie', 'État second', 'En manque'];
const MENTAL = ['Bon moral', 'Petit moral', 'Nervosité', 'Inspiré', 'Flemme', 'Productif', 'Esprit travaillé'];
const MORAL = ['Bon moral', 'Petit moral'];
const MENTAL_EXCL = [MORAL, ['Flemme', 'Productif']];
// Chaque état coché a un champ de précision ; ces exemples s'affichent dans le champ.
const STATE_HINT = { 'Douleur':'blessure, articulation…', 'État second':"consommation d'alcool, de stupéfiant…",
  'En manque':'faim, sommeil, alcool, drogue…', 'Nervosité':'anxiété, stress, tension…', 'Esprit travaillé':'par le travail, la situation, une dispute…' };
// Libellés accordés selon le genre du personnage (config : gender).
const isFem = id => C.find(c => c.id === id)?.gender === 'f';
const FEM_LABEL = { 'Inspiré':'Inspirée', 'Productif':'Productive', 'A été agité':'A été agitée' };
const physLabel = (id, p) => isFem(id) && FEM_LABEL[p] || p;
const stateText = (id, p, notes) => physLabel(id, p) + (notes?.[p] ? ` (${notes[p]})` : '');
const statesLine = (id, list, notes, ico) => list?.length ? `<p class="where">${icon(ico)}<span>${esc(list.map(p => stateText(id, p, notes)).join(', '))}</span></p>` : '';

// ---------- Arcs narratifs (durent au-delà d'une journée) ----------
let arcSeq = 1;
const ARCS = {};   // id → arcs ; vide au départ
const arcsOf = id => (ARCS[id] ||= []);

// ---------- Historique (exemple généré pour l'aperçu) ----------
const MOODS = ['Serein', 'Fatigué mais satisfait', 'Tendu', 'Joyeux', 'Pensif', 'Irritable', 'Nostalgique', 'Déterminé',
  'Tendre', 'Inquiet', 'Plein d\'entrain', 'Mélancolique', 'Agacé par la météo', 'Apaisé'];
// Humeurs d'exemple accordées au genre du personnage.
const MOOD_FEM = { 'Serein':'Sereine', 'Fatigué mais satisfait':'Fatiguée mais satisfaite', 'Tendu':'Tendue', 'Joyeux':'Joyeuse',
  'Pensif':'Pensive', 'Déterminé':'Déterminée', 'Inquiet':'Inquiète', "Plein d'entrain":"Pleine d'entrain",
  'Agacé par la météo':'Agacée par la météo', 'Apaisé':'Apaisée' };
const MOOD_MASC = Object.fromEntries(Object.entries(MOOD_FEM).map(([m, f]) => [f, m]));
const moodFor = (id, m) => isFem(id) ? MOOD_FEM[m] || m : m;
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const allActs = c => Object.values(c.acts).flat();
const dayRecord = (c, d) => {
  const s = state[c.id], city = defaultCity(c.id);
  const cond = city ? (() => { const tp = tempAt(city, d); return { ...cityWeather(city, tp, d), tp }; })() : null;
  if (sameDay(d, rpDay)) {
    const filled = s.done || s.mood || s.checked.size || rpPlayed[c.id] || s.trip;
    return filled ? { rp: rpPlayed[c.id] || null, mood: s.mood, acts: [...s.checked], slots: s.slots, place: s.places.size ? [...s.places][0] : '', region: s.region || homeRegion(c.id),
      cond, trip: !!s.trip, tripInfo: s.trip ? { from: s.trip.from.region, to: s.trip.to.region, modes: [...(s.trip.modes || [])], minutes: s.trip.minutes || 0, reason: s.trip.reason || '' } : null,
      phys: [...(s.phys || [])], mental: [...(s.mental || [])], nightStates: [...(s.nightStates || [])], nightNote: s.nightNote || '', nightNotes: { ...(s.nightNotes || {}) }, calmWith: calmWithOf(c.id), faits: s.faits || '', notes: { ...(s.stateNotes || {}) }, withActs: { ...(s.withActs || {}) }, real: true } : null;
  }
  if (d > rpDay) return null;
  const e0 = HISTORY[c.id]?.[keyOf(d)];
  // Jouée en RP : notée sur sa fiche, ou sur celle de son partenaire de jeu (la sienne a pu ne pas être enregistrée)
  const rp = e0?.rp || C.find(x => x.id !== c.id && HISTORY[x.id]?.[keyOf(d)]?.rp === c.id)?.id || null;
  if (!rp && (!e0 || !(e0.done || e0.mood || e0.checked?.size || e0.checked?.length || e0.trip))) return null;
  const e = e0 || {};
  return { rp, mood: e.mood || '', acts: [...(e.checked || [])].filter(a => a !== 'Voyage'), slots: e.slots || {}, place: [...(e.places || [])][0] || '', region: e.region || homeRegion(c.id),
    cond, trip: !!e.trip,
    tripInfo: e.trip ? { from: e.trip.from?.region, to: e.trip.to?.region, modes: [...(e.trip.modes || [])], minutes: e.trip.minutes || 0, reason: e.trip.reason || '' } : null,
    phys: [...(e.phys || [])].filter(p => !MORAL.includes(p)), mental: [...(e.mental || []), ...[...(e.phys || [])].filter(p => MORAL.includes(p))],
    notes: e.stateNotes || {}, nightStates: [...(e.nightStates || [])], nightNote: e.nightNote || '', nightNotes: e.nightNotes || {}, calmWith: e.calmWith || null, withActs: e.withActs || {}, faits: e.faits || '', real: true };
};
// Journées enregistrées, par personnage puis par date (clé keyOf) — remplies par sync.js.
const HISTORY = {};
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
const tally = arr => Object.entries(arr.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1]);
const statsFor = (c, days) => {
  const recs = days.map(d => [d, dayRecord(c, d)]).filter(([, r]) => r);
  const temps = recs.filter(([, r]) => r.cond).map(([d, r]) => ({ d, max: r.cond.tp.max, min: r.cond.tp.min }));
  return {
    filled: recs.length, total: days.filter(d => d <= rpDay).length,
    acts: tally(recs.flatMap(([, r]) => r.acts)).slice(0, 3),
    places: tally(recs.map(([, r]) => r.place).filter(Boolean)).slice(0, 3),
    moods: tally(recs.map(([, r]) => r.mood).filter(Boolean)).slice(0, 2),
    weather: tally(recs.filter(([, r]) => r.cond).map(([, r]) => r.cond.label)).slice(0, 2),
    hottest: temps.reduce((a, b) => !a || b.max > a.max ? b : a, null),
    coldest: temps.reduce((a, b) => !a || b.min < a.min ? b : a, null),
    trips: recs.filter(([, r]) => r.trip).length,
    phys: tally(recs.flatMap(([, r]) => r.phys.map(p => physLabel(c.id, p)))).slice(0, 2),
    mental: tally(recs.flatMap(([, r]) => (r.mental || []).map(p => physLabel(c.id, p)))).slice(0, 2),
  };
};
// Wrap annuel : proposé à partir du 27 décembre, et dès 2027 (l'appli ouvre début 2027 : l'année 2026 serait vide).
let simulateWrapDay = false;   // aperçu secret de l'admin : simuler le 28 décembre
// Surprise : avant le 28 décembre, rien ne laisse deviner le wrap. Seul l'aperçu secret
// (lien terminé par #apercu-wrap) permet à Nono de le tester.
const wrapVisible = () => wrapReady() || (isAdminMe() && (() => { try { return location.hash === '#apercu-wrap'; } catch { return false; } })());
// Le wrap est disponible du 28 décembre au 9 janvier ; en janvier, il porte sur l'année écoulée.
// Ouverture avancée au 27 décembre à 14 h (heure de Paris), fermeture le 10 janvier à 5 h. Calculé à chaque appel,
// pour qu'une page restée ouverte voie le wrap apparaître sans être rechargée.
const wrapOpenNow = () => { const n = Date.now(), d = new Date(n - 5 * 3600e3); if (n < Date.parse('2027-12-01')) return false;
  return (d.getMonth() === 11 && (d.getDate() >= 28 || n >= Date.parse(`${d.getFullYear()}-12-27T14:00:00+01:00`))) || (d.getMonth() === 0 && d.getDate() <= 9); };
const wrapReady = () => simulateWrapDay || wrapOpenNow();
const wrapYear = () => rpDay.getMonth() === 0 ? rpDay.getFullYear() - 1 : rpDay.getFullYear();
const wrapBanner = (onClick) => wrapReady() ? `<div class="wrap-banner">${icon('star')}<div><b>Et si on revivait cette année ?</b>
  <span>Les wraps ${wrapYear()} sont prêts.</span></div>${onClick}</div>` : '';
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const fmtDay = d => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const listOf = pairs => pairs.length ? pairs.map(([k, n]) => `${esc(k)} <small>×${n}</small>`).join(', ') : '—';

// ---------- Wrap : statistiques amusantes ----------
const DIST = { // distances « éorzéennes » entre régions, en km (estimation fantaisiste)
  'eorzea-ilsabard':1500, 'eorzea-othard':6000, 'eorzea-thavnair':4000, 'eorzea-tural':8000,
  'ilsabard-othard':5000, 'ilsabard-thavnair':3500, 'ilsabard-tural':9000,
  'othard-thavnair':4500, 'othard-tural':7000, 'thavnair-tural':9000 };
const distOf = (a, b) => !a || !b ? 0 : a === b ? 300 : DIST[a + '-' + b] || DIST[b + '-' + a] || 2000;
const STOP = new Set(['mais', 'avec', 'pour', 'dans', 'plus', 'très', 'tout', 'bien', 'après', 'cette', 'entre', 'encore']);
const MOOD_COLORS = { Serein:'#7fb3a6', Joyeux:'#e7c35a', "Plein d'entrain":'#f0a35c', Tendre:'#e38fa8', Apaisé:'#8fc3d8', Pensif:'#9a9cc9',
  Nostalgique:'#a98bbf', Déterminé:'#c96f4a', Tendu:'#b86060', Irritable:'#c0504d', Inquiet:'#8a7f9e', Mélancolique:'#6f7fa6',
  'Fatigué mais satisfait':'#b5a37c', 'Agacé par la météo':'#7d8b8f' };
const SEASONS = ['hiver', 'hiver', 'printemps', 'printemps', 'printemps', 'été', 'été', 'été', 'automne', 'automne', 'automne', 'hiver'];
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const wrapExtras = (c, y) => {
  const fem = isFem(c.id), e = fem ? 'e' : '';
  const days = Array.from({ length:366 }, (_, i) => new Date(y, 0, 1 + i)).filter(d => d.getFullYear() === y && d <= rpDay);
  const recs = days.map(d => [d, dayRecord(c, d)]);
  const filled = recs.filter(([, r]) => r);
  // série la plus longue
  let best = 0, run = 0; recs.forEach(([, r]) => { run = r ? run + 1 : 0; best = Math.max(best, run); });
  // mot de l'année
  const words = tally(filled.flatMap(([, r]) => (r.mood || '').toLowerCase().match(/[a-zàâçéèêëîïôûùüÿœ']{4,}/g) || []).filter(w => !STOP.has(w)));
  // périodes de la journée
  const slotIds = filled.flatMap(([, r]) => Object.values(r.slots || {}).flat());
  const late = slotIds.filter(x => x === 'soir' || x === 'nuit').length, early = slotIds.filter(x => x === 'aube' || x === 'matin').length;
  // mois et saison
  const byMonth = tally(filled.map(([d]) => d.getMonth()));
  const bestMonth = byMonth.length ? +byMonth[0][0] : null;
  const seasons = tally(filled.map(([d]) => SEASONS[d.getMonth()]));
  // voyages
  const trips = filled.filter(([, r]) => r.tripInfo).map(([, r]) => r.tripInfo);
  const km = trips.reduce((a, t) => a + distOf(t.from, t.to), 0);
  const modes = tally(trips.flatMap(t => t.modes));
  const regions = new Set(filled.map(([, r]) => r.region).filter(Boolean));
  trips.forEach(t => { regions.add(t.from); regions.add(t.to); });
  const zones = new Set(filled.map(([, r]) => ZONE_OF[r.place] || PLACE_REGION[r.place]).filter(Boolean));
  const homeDays = filled.filter(([, r]) => !r.region || r.region === homeRegion(c.id)).length;
  // météo
  const withCond = filled.filter(([, r]) => r.cond);
  const rain = withCond.filter(([, r]) => ['Pluie', 'Orages'].includes(r.cond.label)).length;
  const snow = withCond.filter(([, r]) => ['Neige', 'Blizzard'].includes(r.cond.label)).length;
  const hot = withCond.reduce((a, [d, r]) => !a || r.cond.tp.max > a.t ? { t:r.cond.tp.max, d, where:r.place } : a, null);
  // liens
  const names = tally(filled.flatMap(([, r]) => r.acts.flatMap(a => [...(a.match(/(?:avec|de|à) ([A-ZÉ][\wéèï'-]+)/g) || []).map(m => m.replace(/^(avec|de|à) /, '')), ...withOf(r.withActs, a).map(nameOf)])
    .filter(n => !['Kugane', 'Werlyt', 'Bazar', 'Gridania', 'Ala', 'Rocasternes', 'Ul', 'La'].includes(n))));
  // fêtes et jours spéciaux
  const fests = new Set(filled.map(([d, r]) => festivalFor(c, d, r)?.name).filter(Boolean));
  const bdays = filled.filter(([d]) => birthdaysOn(c.id, d).length).length;
  // humour
  const physAll = filled.flatMap(([, r]) => r.phys);
  const drunk = physAll.filter(x => x === 'Ivresse').length, hurt = physAll.filter(x => x === 'Blessure').length;
  const actCount = tally(filled.flatMap(([, r]) => r.acts));
  const neglected = allActs(c).filter(a => !actCount.some(([k]) => k === a));
  const low = actCount.length && actCount[actCount.length - 1][1] <= actCount[0][1] / 4 ? actCount[actCount.length - 1] : null;
  const least = neglected.length ? [neglected[0], 0] : low;
  // frise des humeurs : humeur dominante de chaque mois
  const frieze = Array.from({ length:12 }, (_, m) => { const t = tally(filled.filter(([d]) => d.getMonth() === m).map(([, r]) => r.mood).filter(Boolean)); return t[0]?.[0] || null; });
  // titre de l'année
  const ratioHome = pct(homeDays, filled.length);
  const title = drunk >= 8 ? (fem ? 'La Fêtarde' : 'Le Fêtard')
    : trips.length >= 6 ? (fem ? "L'Aventurière" : "L'Aventurier")
    : ratioHome >= 85 ? (fem ? 'La Casanière' : 'Le Casanier')
    : "L'Insaisissable";
  const partner = pairOf(c.id)?.find(x => x !== c.id) || null;
  return { fem, filled, best, word: words[0]?.[0] || null, late, early, slotsTotal: slotIds.length,
    first: filled[0], last: filled[filled.length - 1], bestMonth, season: seasons[0]?.[0],
    trips, km, mode: modes[0]?.[0], regions, zones, ratioHome, rain, snow, hot,
    duo: names[0] || null,
    fests, bdays, drunk, hurt, least, frieze, title, partner };
};
// Temps de voyage cumulé dans l'année (minutes renseignées dans la section Voyage).
const travelTime = (c, y) => Array.from({ length:366 }, (_, i) => new Date(y, 0, 1 + i)).filter(d => d.getFullYear() === y && d <= rpDay)
  .reduce((a, d) => a + (dayRecord(c, d)?.tripInfo?.minutes || 0), 0);
// Palme du plus grand voyageur / de la plus grande voyageuse : tous personnages confondus (gardé en mémoire).
const travelCache = {};
const topTraveler = y => travelCache[y] ||= C.map(c => ({ id: c.id, min: travelTime(c, y) })).filter(x => x.min > 0).sort((a, b) => b.min - a.min)[0] || null;
const travelerTitle = id => isFem(id) ? 'Plus grande voyageuse' : 'Plus grand voyageur';
const faceStats = (c, y) => { const x = wrapExtras(c, y); return { name:c.name, days:x.filled.length, trips:x.trips.length, km:x.km, top: tally(x.filled.flatMap(([, r]) => r.acts))[0]?.[0] || '—' }; };
const wrapExtrasHtml = (c, y) => {
  const x = wrapExtras(c, y), lateRatio = pct(x.late, x.late + x.early);
  const card = (label, value, small = '') => `<div class="fx"><span class="fx-label">${label}</span><b>${value}</b>${small ? `<small>${small}</small>` : ''}</div>`;
  const p = x.partner && C.find(k => k.id === x.partner);
  const ps = p ? faceStats(p, y) : null, me = p ? faceStats(c, y) : null;
  return `
    <div class="wrap-title"><span>Titre de l'année</span><b>${x.title}</b></div>
    <h3 class="wrap-sec">Records</h3>
    <div class="fx-grid">
      ${card('Plus longue série', x.best + ' jours', "d'affilée")}
      ${x.word ? card("Mot de l'année", '« ' + esc(x.word) + ' »') : ''}
      ${x.slotsTotal ? card(lateRatio >= 50 ? 'Oiseau de nuit' : 'Lève-tôt', (lateRatio >= 50 ? lateRatio : 100 - lateRatio) + ' %', lateRatio >= 50 ? 'de ses activités le soir ou la nuit' : "de ses activités à l'aube ou le matin") : ''}
      ${(j => j ? card('Malbouffe de l\'année', esc(j[0]), `commandé ${j[1]} fois`) : '')(RANDOM_ACTS[JUNK_ACT] && allActs(c).includes(JUNK_ACT) ? junkOfYear(c, y)[0] : null)}
      ${x.bestMonth !== null ? card('Mois le plus rempli', MONTHS[x.bestMonth], 'saison préférée : ' + x.season) : ''}
    </div>
    ${x.first ? `<div class="mood-pair"><div><span>Premier mood</span><q>${esc(x.first[1].mood)}</q><small>${fmtDay(x.first[0])}</small></div>
      <div><span>Dernier mood</span><q>${esc(x.last[1].mood)}</q><small>${fmtDay(x.last[0])}</small></div></div>` : ''}
    <h3 class="wrap-sec">Voyages et météo</h3>
    <div class="fx-grid">
      ${card('Distance parcourue', x.km.toLocaleString('fr-FR') + ' km', x.mode ? 'surtout en ' + x.mode.toLowerCase() : 'sans quitter sa région')}
      ${(tt => tt ? card('Temps de voyage', fmtDur(tt), x.trips.length + ' voyage' + (x.trips.length > 1 ? 's' : '') + ' dans l\'année') : '')(travelTime(c, y))}
      ${(w => !w ? '' : w.id === c.id ? card('🏆 ' + travelerTitle(c.id), 'de l\'année', 'Palme décernée : ' + fmtDur(w.min) + ' sur les routes')
        : card(travelerTitle(w.id) + ' de l\'année', esc(nameOf(w.id)), fmtDur(w.min) + ' de voyage'))(topTraveler(y))}
      ${card('Régions visitées', x.regions.size, x.zones.size + ' zones et lieux distincts')}
      ${card('Chez soi', x.ratioHome + ' %', 'des journées dans sa région')}
      ${card('Sous la pluie', x.rain + ' jours', x.snow ? x.snow + ' jours de neige' : '')}
      ${x.hot ? card('Plus grosse chaleur', deg(x.hot.t), `le ${fmtDay(x.hot.d)}${x.hot.where ? ' à ' + esc(x.hot.where) : ''}`) : ''}
    </div>
    <h3 class="wrap-sec">Liens et fêtes</h3>
    <div class="fx-grid">
      ${x.duo ? card("Duo de l'année", esc(x.duo[0]), x.duo[1] + ' moments partagés') : ''}
      ${x.fests.size ? card('Fêtes vécues', x.fests.size, [...x.fests].slice(0, 3).join(', ')) : ''}
      ${x.bdays ? card('Anniversaires fêtés', x.bdays) : ''}
    </div>
    <h3 class="wrap-sec">Météo intérieure</h3>
    <div class="frieze">${x.frieze.map((mo, i) => `<span style="background:${mo ? MOOD_COLORS[mo] || MOOD_COLORS[MOOD_MASC[mo]] || '#888' : 'transparent'}" title="${MONTHS[i]} : ${mo ? esc(mo) : '—'}"><i>${MONTHS[i][0].toUpperCase()}</i></span>`).join('')}</div>
    <p class="reserved frieze-legend">${x.frieze.map((mo, i) => mo ? `${MONTHS[i].slice(0, 4)}. ${esc(mo).toLowerCase()}` : '').filter(Boolean).slice(0, 4).join(' · ')}…</p>
    <h3 class="wrap-sec">Mosaïque</h3>
    <div class="mosaic">${MONTHS.map((mo, i) => `<span><i>${mo.slice(0, 3)}.</i></span>`).join('')}</div>
    <p class="reserved">Dans l'appli, chaque case affichera une capture du mois.</p>
    ${ps ? `<h3 class="wrap-sec">Face-à-face</h3>
      <table class="duel"><thead><tr><th></th><th>${esc(me.name)}</th><th>${esc(ps.name)}</th></tr></thead><tbody>
        <tr><th>Journées</th><td>${me.days}</td><td>${ps.days}</td></tr>
        <tr><th>Voyages</th><td>${me.trips}</td><td>${ps.trips}</td></tr>
        <tr><th>Kilomètres</th><td>${me.km.toLocaleString('fr-FR')}</td><td>${ps.km.toLocaleString('fr-FR')}</td></tr>
        <tr><th>Activité phare</th><td>${esc(me.top)}</td><td>${esc(ps.top)}</td></tr></tbody></table>` : ''}
    ${`<h3 class="wrap-sec">Les petites hontes</h3>
    <ul class="shames">
      ${x.drunk ? `<li>A fini ivre ${x.drunk} fois.</li>` : `<li>Pas une seule ivresse. Exemplaire, ou très discret${x.fem ? 'e' : ''}.</li>`}
      ${x.hurt ? `<li>${x.hurt} blessure${x.hurt > 1 ? 's' : ''} au compteur.</li>` : ''}
      ${x.least ? `<li>Activité la plus négligée : « ${esc(x.least[0])} », ${x.least[1]} fois. ${c.name}, voyons.</li>` : ''}
    </ul>`}`;
};

// ---------- Onglets de la fiche : Journée / Historique / Fiche ----------
const tabsHtml = id => `<div class="tabs" role="tablist">
  <button type="button" role="tab" data-view="day" aria-selected="${!['history', 'fiche', 'liens', 'contrats'].includes(state[id].view)}">Journée</button>
  <button type="button" role="tab" data-view="history" aria-selected="${state[id].view === 'history'}">Historique</button>
  <button type="button" role="tab" data-view="fiche" aria-selected="${state[id].view === 'fiche'}">Fiche</button>
  <button type="button" role="tab" data-view="liens" aria-selected="${state[id].view === 'liens'}">Liens</button>${CONTRATS_DE.includes(id) ? `
  <button type="button" role="tab" data-view="contrats" aria-selected="${state[id].view === 'contrats'}">Contrats de chasse${(n => n ? `<span class="ct-n" aria-label="${n} en attente">${n}</span>` : '')(ctMien(id) ? ctOffres().length : 0)}</button>` : ''}</div>`;
const bindTabs = id => document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
  state[id].view = b.dataset.view; renderChar(id); window.scrollTo({ top:0 }); if (b.dataset.view === 'liens') openLinks();
}));

// ---------- Fiche de personnage (onglet « Fiche ») : même modèle que les Fiches RP de Nono ----------
// Rangée à côté des journées : days/{perso}/months/fiche (textes) et days/{perso}/months/fiche~{clé} (une image par document).
// Lue par tous les joueurs, écrite seulement par le joueur du personnage (règles des journées), y compris pour les
// personnages recopiés de Journée RP : la recopie ne touche jamais à ces documents.
const FICHES = {}, FP_IMG = {};       // id → fiche (null : jamais remplie) ; « id/clé » → image
const fpEdit = new Set(), fpOpen = new Set(), fpDirty = {}, fpTimer = {};
const canFiche = id => playerOf(id) === me;
const FP_GAL_MAX = 12;
// Tuto de remplissage de la « Fiche de jeu » (Google Docs) : lien ouvert par le bouton « ? ». Vide : le bouton est là, mais n'ouvre rien.
const FP_TUTO = 'https://docs.google.com/document/d/1OvyB27yX_A2pX0HIoK67exDa6-rhruyPQm4NjwMZFZs/edit?usp=sharing';
const fpTuto = () => FP_TUTO ? `<a class="fp-tuto" href="${esc(FP_TUTO)}" target="_blank" rel="noopener noreferrer" aria-label="Tuto : remplir la fiche de jeu" data-tip="Tuto">?</a>`
  : '<button type="button" class="fp-tuto" aria-label="Tuto : bientôt disponible" data-tip="Tuto">?</button>';
// ==== Règles des fiches de jeu : calcul des bonus (code commun : Iloh Khurdan, Fiches RP, Chasse aux Yokais) ====
// Aptitude : +50 par point. Compétence et arme : apprenti +100, amateur +200, spécialiste +300. Résistance : (+) +100, (++) +300. Malus : −300.
// Le bonus est toujours recalculé d'après les points ou le niveau. Fiches d'avant, sans niveau : l'ancien barème (+100, +300, +500) dit lequel c'était.
const REGLE = (() => {
  const s = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '', num = v => { const m = /[-+−–]?\s*\d+/.exec(s(v)); return m ? +m[0].replace(/[−–]/, '-').replace(/\s/g, '') : null; };
  const NIV = ['', 'Apprenti · 1 pt', 'Amateur · 2 pts', 'Spécialiste · 3 pts'], ANCIEN = { 100: 1, 300: 2, 500: 3 };
  const lu = v => /sp[ée]cialiste/i.test(v) ? 3 : /amateur/i.test(v) ? 2 : /apprenti/i.test(v) ? 1 : 0;
  const niv = r => lu(s(r.d)) || lu(s(r.v)) || ANCIEN[num(r.v)] || 0;
  const points = p => { const m = /^\s*\d+(\s*\+\s*\d+)*/.exec(s(p)); return m ? m[0].split('+').reduce((a, x) => a + +x, 0) : null; };   // « 2 + 1 pts » : 3
  const texte = n => n === null ? '' : n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';
  return { texte, resistances: ['Physique', 'Survie', 'Magie', 'Mental', 'Chaleur', 'Froid', 'Sang-froid'],
    aptitude: x => { const p = points(x?.p); return p === null ? num(x?.v) : p * 50; },
    points: x => { if (s(x?.p).trim()) return s(x.p); const v = num(x?.v); return v === null || v < 0 || v % 50 ? '' : `${v / 50} pt${v > 50 ? 's' : ''}`; },
    niveau: (k, r) => s(r.d).trim() || (k === 'resist' ? '' : NIV[niv(r)]),
    valeur: (k, r) => k === 'malus' ? -300 : k === 'resist' ? (/\+\s*\+/.test(s(r.d)) ? 300 : /\+/.test(s(r.d)) ? 100 : num(r.v)) : k === 'comp' || k === 'armes' ? (niv(r) * 100 || num(r.v)) : num(r.v),
    // Choix proposés : [valeur enregistrée, texte]. Un niveau écrit autrement avant reste proposé tel quel.
    choix(k, r) { const L = k === 'resist' ? ['(+)', '(++)'] : [...NIV.slice(1), ...(k === 'comp' ? ['Apprenti · racial', 'Amateur · racial', 'Spécialiste · racial'] : [])], now = this.niveau(k, r);
      return [['', 'Choisir'], ...(now && !L.includes(now) ? [now, ...L] : L).map(d => [d, [d, texte(this.valeur(k, d === now ? r : { d }))].filter(Boolean).join(' · ')])]; } };
})();
// ==== Fin du code commun : règles des fiches de jeu ====
const FP_STATS = [['con', 'Constitution', '#4f7fe0'], ['for', 'Force', '#e0794f'], ['dex', 'Dextérité', '#9bc46a'], ['agi', 'Agilité', '#e3a24f'],
  ['int', 'Intelligence', '#a08ee6'], ['eru', 'Magie', '#8cc8d0'], ['cha', 'Charisme', '#d98aab']];   // « eru » : clé d'avant (Érudisme), gardée
const FP_SVG = {
  coeur: '<svg class="fp-coeur" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.4 12.6C1 10.2 1.4 6.3 4.3 4.7 6.9 3.3 10 4.2 12 6.6c2-2.4 5.1-3.3 7.7-1.9 2.9 1.6 3.3 5.5.9 7.9Z"/></svg>',
  brise: '<svg class="fp-coeur" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.4 12.6C1 10.2 1.4 6.3 4.3 4.7 6.9 3.3 10 4.2 12 6.6c2-2.4 5.1-3.3 7.7-1.9 2.9 1.6 3.3 5.5.9 7.9Z"/><path d="M12 6.4 10.4 10l2.6 2.6-2 3.4 1 5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  yourte: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.6 20.4v-5.2c0-.8.4-1.5 1.1-1.9L12 8.4l8.3 4.9c.7.4 1.1 1.1 1.1 1.9v5.2Z" fill="currentColor"/><path d="M10.6 8.8 12 6.2l1.4 2.6Z" fill="currentColor"/><path d="M12 6.2V3.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M2.6 15.6h18.8" style="stroke:var(--fp-fond,var(--bg))" stroke-width=".8"/><path d="M10.3 20.4v-3.1a1.7 1.7 0 0 1 3.4 0v3.1Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  etal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.4 9.6 5 5.4h14l2.6 4.2Z" fill="currentColor"/><path d="M2.4 9.6c0 1 .8 1.6 1.6 1.6s1.6-.6 1.6-1.6c0 1 .8 1.6 1.6 1.6s1.6-.6 1.6-1.6c0 1 .8 1.6 1.6 1.6s1.6-.6 1.6-1.6c0 1 .8 1.6 1.6 1.6s1.6-.6 1.6-1.6c0 1 .8 1.6 1.6 1.6s1.6-.6 1.6-1.6c0 1 .8 1.6 1.6 1.6s1.6-.6 1.6-1.6Z" fill="currentColor"/><path d="M8.4 5.4 7.8 9.6M12 5.4v4.2M15.6 5.4l.6 4.2" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1"/><path d="M4 11.2v9.4M20 11.2v9.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><rect x="5.8" y="15.6" width="12.4" height="2.2" rx=".4" fill="currentColor"/><circle cx="8.6" cy="14.4" r="1.2" fill="currentColor"/><circle cx="12" cy="14.2" r="1.4" fill="currentColor"/><path d="M14.6 15.6l1.2-2.6 1.2 2.6Z" fill="currentColor"/><path d="M1.6 20.6h20.8" stroke="currentColor" stroke-width=".8" opacity=".5"/></svg>',
  temple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.6 19 7 8.6l3.2 5.4L14.4 6l8 13Z" fill="currentColor" opacity=".45"/><path d="M8.6 13.2c2 .4 4.6.4 6.8 0-.4.8-1.2 1.3-2 1.5h-2.8c-.8-.2-1.6-.7-2-1.5Z" fill="currentColor"/><path d="M12 10.6l1.4 2.4h-2.8Z" fill="currentColor"/><rect x="10" y="14.6" width="4" height="2.4" fill="currentColor"/><path d="M7.6 17c2.6.5 6.2.5 8.8 0-.5 1-1.4 1.6-2.4 1.8H10c-1-.2-1.9-.8-2.4-1.8Z" fill="currentColor"/><rect x="9.4" y="18.6" width="5.2" height="2.6" fill="currentColor"/><rect x="11.2" y="19.4" width="1.6" height="1.8" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  rapace: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9.4 1.6 6.6c.9 3 3.1 4.8 6 5.3l-3 1.2c2 1.5 4.4 1.8 6.4.9l-.6 3.4-1.7 3h6.6l-1.7-3-.6-3.4c2 .9 4.4.6 6.4-.9l-3-1.2c2.9-.5 5.1-2.3 6-5.3Z"/><circle cx="12" cy="7.6" r="2.1"/><path d="M13.6 7.2l2 .9-2 .7Z"/></svg>',
  cheval: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 21.6c-.2-3.6.6-6.4 2-8.6l-4.4.5C4.3 13.6 3.2 12.8 3.3 11.5c0-.8.5-1.4 1.1-1.8l5.9-4.6.5-2.6 2.1 1.9c3.9.3 6.9 3.6 6.9 8.4 0 3.4-.9 6.3-1.6 8.8Z"/><circle cx="10.4" cy="8.6" r=".9" style="fill:var(--fp-fond,var(--bg))"/><path d="M13.6 4.6c2 .6 3.6 2.4 4.2 4.8M15 4.2c2.4.9 3.9 3.1 4.2 5.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width=".8" stroke-linecap="round"/></svg>',
  patte: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11.5c2.7 0 5.2 2.8 5.2 5.4 0 2-1.4 3-3 3-1 0-1.500-.5-2.200-.5s-1.200.5-2.200.5c-1.600 0-3-1-3-3 0-2.600 2.500-5.400 5.200-5.400Z"/><ellipse cx="5.200" cy="11.600" rx="1.700" ry="2.200"/><ellipse cx="9.200" cy="7.200" rx="1.800" ry="2.400"/><ellipse cx="14.800" cy="7.200" rx="1.800" ry="2.400"/><ellipse cx="18.800" cy="11.600" rx="1.700" ry="2.200"/></svg>',
  arc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3c8.5 4 8.5 14 0 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M7 3v18" stroke="currentColor" stroke-width=".9"/><path d="M3.5 12h15M15.8 9.4 18.6 12l-2.8 2.6M5.5 10.4 3.5 12l2 1.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17.3C11 13.6 15 9 20.6 3c.4 5.6-4.6 11.3-11.8 16.2Z" fill="currentColor"/><path d="M4.6 15.6l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M6.3 18.3 3 21.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  bouclier: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="5.4" fill="none" stroke="currentColor" stroke-width=".8"/><circle cx="12" cy="12" r="2.1" fill="currentColor"/></svg>',
  autre: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 20 19 5M20 20 5 5M4.500 16.500l3 3M19.500 16.500l-3 3"/></svg>',
  maison: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 2.4 10.6h2.4V21h14.4V10.6h2.4Z" fill="currentColor"/><path d="M12 18.6l-3.3-3.2c-1-1-1-2.6 0-3.5.9-.8 2.3-.7 3.3.4 1-1.1 2.4-1.2 3.3-.4 1 .9 1 2.5 0 3.5Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  arbre: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6c3 0 5.2 2 5.4 4.6 2 .6 3.3 2.4 3.3 4.4 0 2.6-2.2 4.6-4.9 4.6H8.2c-2.7 0-4.9-2-4.9-4.6 0-2 1.3-3.8 3.3-4.4.2-2.6 2.4-4.6 5.4-4.6Z" fill="currentColor"/><path d="M12 21.4v-8.6M12 15.6l-2.6-2M12 14.2l2.4-1.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.4" stroke-linecap="round"/><path d="M10.8 16.2h2.4v5.2h-2.4Z" fill="currentColor"/><path d="M8.6 21.4h6.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  cle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7.4" cy="12" r="4.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11.8 12H21.2M18.4 12v3.4M15.4 12v2.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  demicoeur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6 3.6 12.4C1.2 10 1.6 6.2 4.4 4.6 6.9 3.2 10 4 12 6.4Z" fill="currentColor"/><path d="M12 20.6l8.4-8.2c2.4-2.4 2-6.2-.8-7.8-2.5-1.4-5.6-.6-7.6 1.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  moto: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.2" cy="16.4" r="3.3"/><circle cx="18.8" cy="16.4" r="3.3"/><path d="M5.2 16.4 9 12.6M18.8 16.4 15.6 9.2M14.4 8.8h2.6"/></g><path d="M8.2 11.6h6.4l1.8 3.6H11.2l-1.6 1.6H8.4Z" fill="currentColor"/><path d="M8.8 10.2h4.6l.8 1H8.4Z" fill="currentColor"/></svg>',
  haltere: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="10.6" width="10" height="2.8" rx="1" fill="currentColor"/><rect x="3.4" y="6.5" width="3.6" height="11" rx="1.2" fill="currentColor"/><rect x="17" y="6.5" width="3.6" height="11" rx="1.2" fill="currentColor"/><rect x="1.4" y="9" width="2" height="6" rx=".8" fill="currentColor"/><rect x="20.6" y="9" width="2" height="6" rx=".8" fill="currentColor"/></svg>',
  meditation: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.3" r="2.4" fill="currentColor"/><path d="M8.8 8.2h6.4l-.6 8.4H9.4Z" fill="currentColor"/><path d="M9.4 8.8C7.6 10.6 6.5 13.2 5.6 15.9M14.6 8.8c1.8 1.8 2.9 4.4 3.8 7.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M2.2 17.4c3.6-2.6 7.7-2.3 11.6.6-4 1.9-8 1.8-11.6-.6Z" fill="currentColor"/><path d="M21.8 17.4c-3.6-2.6-7.7-2.3-11.6.6 4 1.9 8 1.8 11.6-.6Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg));stroke-width:.9"/><circle cx="5.5" cy="16.2" r="1.15" fill="currentColor"/><circle cx="18.5" cy="16.2" r="1.15" fill="currentColor"/></svg>',
  engrenage: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="10.6" y="1.6" width="2.8" height="4.2" rx=".6" fill="currentColor" transform="rotate(0 12 12)"/><rect x="10.6" y="1.6" width="2.8" height="4.2" rx=".6" fill="currentColor" transform="rotate(45 12 12)"/><rect x="10.6" y="1.6" width="2.8" height="4.2" rx=".6" fill="currentColor" transform="rotate(90 12 12)"/><rect x="10.6" y="1.6" width="2.8" height="4.2" rx=".6" fill="currentColor" transform="rotate(135 12 12)"/><rect x="10.6" y="1.6" width="2.8" height="4.2" rx=".6" fill="currentColor" transform="rotate(180 12 12)"/><rect x="10.6" y="1.6" width="2.8" height="4.2" rx=".6" fill="currentColor" transform="rotate(225 12 12)"/><rect x="10.6" y="1.6" width="2.8" height="4.2" rx=".6" fill="currentColor" transform="rotate(270 12 12)"/><rect x="10.6" y="1.6" width="2.8" height="4.2" rx=".6" fill="currentColor" transform="rotate(315 12 12)"/><circle cx="12" cy="12" r="7" fill="currentColor"/><circle cx="12" cy="12" r="2.8" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  pieces: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="9.5" cy="18.4" rx="6.5" ry="2.4" fill="currentColor"/><ellipse cx="9.5" cy="15.2" rx="6.5" ry="2.4" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width=".9"/><ellipse cx="9.5" cy="12" rx="6.5" ry="2.4" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width=".9"/><circle cx="17.6" cy="7.4" r="4.6" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width=".9"/><circle cx="17.6" cy="7.4" r="2.4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width=".8"/></svg>',
  marmite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 11h15v5.5a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4Z" fill="currentColor"/><path d="M3.6 9.4h16.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M4.5 12.5H2.2M19.5 12.5h2.3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M9 7c-.8-1.2.8-2-.1-3.4M12 7c-.8-1.2.8-2-.1-3.4M15 7c-.8-1.2.8-2-.1-3.4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>',
  poing: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 9.6a2.1 2.1 0 0 1 2.1-2.1h8.2a2.7 2.7 0 0 1 2.7 2.7v4.6a5 5 0 0 1-5 5H10.6a4.1 4.1 0 0 1-4.1-4.1Z" fill="currentColor"/><path d="M10.3 7.8v3.6M13.2 7.8v3.6M16.1 7.8v3.6M6.8 13.2h5.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round"/><path d="M9.6 19.6h5.6v2.6H9.6Z" fill="currentColor"/></svg>',
  pied: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.4 9.2c2.9-.1 4.3 2.1 4 5.2-.3 2.9-1.2 4.3-1.3 6-.1 1.4-1.1 2.3-2.6 2.3-1.9 0-2.8-1.3-2.8-3.1 0-2 .9-3.3.8-5.3-.2-2.8.6-5.1 1.9-5.1Z" fill="currentColor"/><circle cx="10.4" cy="6.6" r="1.45" fill="currentColor"/><circle cx="12.9" cy="5.3" r="1.25" fill="currentColor"/><circle cx="15.1" cy="5.6" r="1.05" fill="currentColor"/><circle cx="16.8" cy="6.9" r=".9" fill="currentColor"/><circle cx="17.9" cy="8.7" r=".75" fill="currentColor"/></svg>',
  tonfa: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9.6" y="2.2" width="3.2" height="19.6" rx="1.4" fill="currentColor"/><path d="M12.6 7.4h4.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="15.6" y="7.4" width="2.4" height="5.2" rx="1.1" fill="currentColor"/></svg>',
  armepoing: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="5.6" cy="9" r="2.2"/><circle cx="10" cy="9" r="2.2"/><circle cx="14.4" cy="9" r="2.2"/><circle cx="18.8" cy="9" r="2.2"/></g><path d="M3.6 12.4h17.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M5.2 12.6c.6 4 3.3 6.4 6.8 6.4s6.2-2.4 6.8-6.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  hache: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-30 12 12)"><rect x="8.6" y="5" width="3" height="18" rx="1.5"/><path d="M6.8 3.4h5.4l3.4-2.2c2.4 2 3.6 4.4 3.6 7.1s-1.2 5.1-3.6 7.1l-3.4-2.2H9.6V7.4H6.8Z"/></g></svg>',
  lettre: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="1.6"/><path d="m3.4 6.6 8.6 6.6 8.6-6.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  ours: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.8 15c0-3.1 2.5-4.9 5.2-4.9s5.2 1.8 5.2 4.9c0 2.9-2.1 5.4-5.2 5.4S6.8 17.9 6.8 15Z"/><circle cx="4.9" cy="10.2" r="1.6"/><circle cx="7.6" cy="6.9" r="1.7"/><circle cx="12" cy="5.5" r="1.8"/><circle cx="16.4" cy="6.9" r="1.7"/><circle cx="19.1" cy="10.2" r="1.6"/><path d="M4.2 8.3l.4-1.3.7 1.2M7 4.9l.5-1.4.8 1.3M11.5 3.4l.5-1.4.5 1.4M15.7 4.8l.8-1.3.5 1.4M18.7 8.2l.7-1.2.4 1.3"/></svg>',
  fer: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(180 12 12)"><path d="M5.2 4.2v8.3a6.8 6.8 0 0 0 13.6 0V4.2" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/><g style="fill:var(--fp-fond,var(--bg))"><circle cx="5.2" cy="7" r=".7"/><circle cx="5.2" cy="10.6" r=".7"/><circle cx="18.8" cy="7" r=".7"/><circle cx="18.8" cy="10.6" r=".7"/><circle cx="7.4" cy="16.6" r=".7"/><circle cx="16.6" cy="16.6" r=".7"/></g></g></svg>',
  parole: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.4 3.5h15.2a2 2 0 0 1 2 2v9.2a2 2 0 0 1-2 2H11l-5 4.3v-4.3H4.4a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2Z" fill="currentColor"/><path d="M12 6.4v4.6" style="stroke:var(--fp-fond,var(--bg))" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="13.6" r="1.1" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  drapeau: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.4 2.6v19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M6.3 3.6h12.9l-3 4.2 3 4.2H6.3Z" fill="currentColor"/><circle cx="5.4" cy="2.2" r="1.2" fill="currentColor"/></svg>',
  livre: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.2C9.4 4.4 6 4 2.6 4.6v13.6c3.4-.6 6.8-.2 9.4 1.6Z" fill="currentColor"/><path d="M12 6.2c2.6-1.8 6-2.2 9.4-1.6v13.6c-3.4-.6-6.8-.2-9.4 1.6Z" fill="currentColor"/><path d="M12 6.2v13.6" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1"/><path d="M5 8.4c1.6-.2 3.1 0 4.6.6M5 11.4c1.6-.2 3.1 0 4.6.6M14.4 9c1.5-.6 3-.8 4.6-.6M14.4 12c1.5-.6 3-.8 4.6-.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width=".8" stroke-linecap="round"/></svg>',
  hachette: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.4 21.2 15.6 5.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12.4 6.2 15.4 2l2 1.3c2.8.1 4.6 2.3 4.2 5.5-2.3-.5-4 0-5.1.9Z" fill="currentColor"/></svg>',
  oeil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.8 12C4.4 7.4 8 5.2 12 5.2s7.6 2.2 10.2 6.8c-2.6 4.6-6.2 6.8-10.2 6.8S4.4 16.6 1.8 12Z" fill="currentColor"/><circle cx="12" cy="12" r="3.9" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/></svg>',
  fleches: '<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M4 20 19.5 4.5M20 20 4.5 4.5"/><path d="M15.6 4.2h4.2v4.2M8.4 4.2H4.2v4.2"/><path d="M4 20l2.6-.4M4 20l.4-2.6M6.2 21.2l1.8-1.8M2.8 17.8l1.8-1.8M20 20l-2.6-.4M20 20l-.4-2.6M17.8 21.2 16 19.4M21.2 17.8l-1.8-1.8"/></g></svg>',
  lance: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 20.4 16.4 7.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M15.6 8.4c.3-2.9 2.3-5.3 5.8-5.8-.5 3.5-2.9 5.5-5.8 5.8Z" fill="currentColor"/><path d="M14.2 8.2l1.6 1.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M14 10.6l-1.6 3M15.4 11.2l-.9 2.6" stroke="currentColor" stroke-width=".9" stroke-linecap="round"/><circle cx="3.6" cy="20.4" r="1.3" fill="currentColor"/></svg>',
  balbuzard: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 10.2C10.2 8.6 8.1 7.4 5.6 7.6L1.2 5.4c.6 2.9 2.5 4.8 5 5.4 2 .5 4 1.2 5.8 2.9 1.8-1.7 3.8-2.4 5.8-2.9 2.5-.6 4.4-2.5 5-5.4l-4.4 2.2c-2.5-.2-4.6 1-6.4 2.6Z"/><circle cx="12" cy="8.4" r="1.7"/><path d="M10.6 11.6h2.8l-.3 3.4 1 1.6h-4.2l1-1.6Z"/><path d="M11 16.2v1.4M13 16.2v1.4" fill="none" stroke="currentColor" stroke-width=".9" stroke-linecap="round"/><path d="M7.4 19.6c1.9-1.6 5.3-1.6 7.2 0-1.9 1.6-5.3 1.6-7.2 0Z"/><path d="M14.2 19.6l2.4-1.5v3Z"/></svg>',
  eclair: '<svg class="fp-coeur" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.4 12.6C1 10.2 1.4 6.3 4.3 4.7 6.9 3.3 10 4.2 12 6.6c2-2.4 5.1-3.3 7.7-1.9 2.9 1.6 3.3 5.5.9 7.9Z"/><path d="M13.2 6.4 9.6 12.6h2.8l-1.4 5.2 4-7h-2.8Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  boule: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1v4.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="12" cy="13.6" r="8.4"/><g fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1"><path d="M4 11h16M3.8 16.2h16.4M5.6 7.8h12.8M6 19.4h12"/><ellipse cx="12" cy="13.6" rx="3.6" ry="8.4"/><path d="M12 5.2v16.8"/></g><path d="M20.6 2.4l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6Z"/></svg>',
  gourmand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 14.8C6.6 12 7 7.4 10.2 4.6c3.2-2.8 7.6-2.7 9.8-.4.5.5.9 1.2 1.1 1.9-1.3-.2-2.4.7-2.3 2-1.3.1-2 1.3-1.5 2.5-1.1.5-1.3 1.8-.6 2.7-2.3 2.2-5.2 3.2-7.5 1.5Z" fill="currentColor"/><path d="M9.8 14.2 5.6 18.4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="3.9" cy="18.3" r="1.7" fill="currentColor"/><circle cx="5.7" cy="20.1" r="1.7" fill="currentColor"/><path d="M10 10.4c.1-1.8 1-3.2 2.4-4.1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round"/></svg>',
  placide: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16.6C8.8 13 8.9 7.6 12 3.6c3.1 4 3.2 9.4 0 13Z" fill="currentColor"/><path d="M10.7 16.7C6.9 15.3 5 11.7 5.5 7.3c1.2.5 2.2 1.2 3 2-.3 2.7.4 5.3 2.2 7.4ZM13.3 16.7c3.8-1.4 5.7-5 5.2-9.4-1.2.5-2.2 1.2-3 2 .3 2.7-.4 5.3-2.2 7.4Z" fill="currentColor"/><path d="M9 16.9c-3.5.3-6.2-1.6-7.4-4.9 1.1-.2 2.2-.2 3.2.1.8 2.2 2.2 3.9 4.2 4.8ZM15 16.9c3.5.3 6.2-1.6 7.4-4.9-1.1-.2-2.2-.2-3.2.1-.8 2.2-2.2 3.9-4.2 4.8Z" fill="currentColor"/><path d="M4.4 19.2h15.2M8 21.6h8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
  fier: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4" r="2.5"/><path d="M8 7.6h8l-1.5 7H9.5Z"/><path d="M8.6 8.5 4.2 11.4l4.9 3M15.4 8.5l4.4 2.9-4.9 3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.5 14.2h5l1.9 7.6h-2.7L12 17.4l-1.7 4.4H7.6Z"/></svg>',
  courageux: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8c2.7 1.7 5.6 2.6 8.8 2.7v7c0 5-3.3 8.7-8.8 10.9-5.5-2.2-8.8-5.9-8.8-10.9v-7c3.2-.1 6.1-1 8.8-2.7Z" fill="currentColor"/><path d="M12 17.2 7.3 12.5c-1.3-1.3-1.2-3.4.3-4.3 1.5-.9 3.2-.4 4.4 1 1.2-1.4 2.9-1.9 4.4-1 1.5.9 1.6 3 .3 4.3Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  leader: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="11.2" r="2.1"/><circle cx="19" cy="11.2" r="2.1"/><path d="M1.4 20.6v-2.8c0-2.2 1.5-3.6 3.6-3.6s3.6 1.4 3.6 3.6v2.8ZM15.4 20.6v-2.8c0-2.2 1.5-3.6 3.6-3.6s3.6 1.4 3.6 3.6v2.8Z"/><path d="M6.6 22v-5.2c0-3.2 2.2-5.2 5.4-5.2s5.4 2 5.4 5.2V22Z" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2"/><circle cx="12" cy="8.7" r="2.5"/><path d="M12 .8l.8 1.7 1.8.2-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.2Z"/></svg>',
  lecture: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="3.2" fill="currentColor"/><path d="M12 12.8C9.4 10.8 6 10 2.4 10.2v9.4c3.6-.2 7 .5 9.6 2.4Z" fill="currentColor"/><path d="M12 12.8c2.6-2 6-2.8 9.6-2.6v9.4c-3.6-.2-7 .5-9.6 2.4Z" fill="currentColor"/><path d="M12 12.8V22" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1"/></svg>',
  feuille: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 3.2C11.4 2.8 4.6 6.4 4.2 12.6c-.2 2.6 1 4.8 3 6 6.6 1.2 13.4-4.2 13.6-15.4Z" fill="currentColor"/><path d="M16.6 7.4C11.8 10.2 8.4 14 6.6 18.6M12.2 10.6l-.4-3.4M9.4 13.6l-.6-3.2M11.4 11.4l4 .8M9 14.4l3.8.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round"/><path d="M6.8 18 4 22" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  traces: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(6.6 17.8) rotate(-8) scale(1.12)"><path d="M-.5-4.2C-2.9-3.4-3.7.2-3 3.4c.8.9 2 .7 2.5-.2Z" fill="currentColor"/><path d="M.5-4.2C2.9-3.4 3.7.2 3 3.4 2.2 4.3 1 4.1.5 3.2Z" fill="currentColor"/></g><g transform="translate(16.6 12.4) rotate(12) scale(1.12)"><path d="M-.5-4.2C-2.9-3.4-3.7.2-3 3.4c.8.9 2 .7 2.5-.2Z" fill="currentColor"/><path d="M.5-4.2C2.9-3.4 3.7.2 3 3.4 2.2 4.3 1 4.1.5 3.2Z" fill="currentColor"/></g><g transform="translate(7.8 6) rotate(-8) scale(1.12)"><path d="M-.5-4.2C-2.9-3.4-3.7.2-3 3.4c.8.9 2 .7 2.5-.2Z" fill="currentColor"/><path d="M.5-4.2C2.9-3.4 3.7.2 3 3.4 2.2 4.3 1 4.1.5 3.2Z" fill="currentColor"/></g></svg>',
  main: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12.6V5.4M11.2 11.6V3.4M14.4 11.6V4.2M17.4 12.6V6.8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M6.7 11.4h12v4.2c0 3.8-2.5 6.4-6 6.4-2.8 0-4.5-1.2-5.9-3.4l-3.7-5.2c-.6-.9-.4-1.9.3-2.4.8-.5 1.7-.3 2.3.4l1 1.2Z" fill="currentColor"/><path d="M9.6 17.6c1.8-2 4-2.8 6.6-2.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round"/></svg>',
  soinbete: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.6 3 12.8C.6 10.4 1 6.2 4 4.5 6.7 3 9.9 3.9 12 6.4c2.1-2.5 5.3-3.4 8-1.9 3 1.7 3.4 5.9 1 8.3Z" fill="currentColor"/><g style="fill:var(--fp-fond,var(--bg))"><path d="M12 11.4c1.7 0 3.2 1.7 3.2 3.2 0 1.2-.9 1.7-1.8 1.7-.6 0-.9-.3-1.4-.3s-.8.3-1.4.3c-.9 0-1.8-.5-1.8-1.7 0-1.5 1.5-3.2 3.2-3.2Z"/><ellipse cx="7.7" cy="11.3" rx="1.1" ry="1.4"/><ellipse cx="10.4" cy="9" rx="1.1" ry="1.5"/><ellipse cx="13.6" cy="9" rx="1.1" ry="1.5"/><ellipse cx="16.3" cy="11.3" rx="1.1" ry="1.4"/></g></svg>',
  plume: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.4 2.4C13.4 2.6 7.6 6.6 6.2 15.4l2 1.8c7.6-.6 12.4-5.6 13.2-14.8Z" fill="currentColor"/><path d="M17.4 6.4C12.8 9.2 9.4 12.8 7 17.4M13.2 14.4l-2.4-1.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round"/><path d="M7.2 16.2 3.8 21.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M8.4 21.4h11.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  percearmure: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3.4c2.4 1.5 5 2.3 8 2.4v6.2c0 4.5-3 7.9-8 9.9-5-2-8-5.4-8-9.9V5.8c3-.1 5.6-.9 8-2.4Z" fill="currentColor"/><path d="M8.8 13.6 5.4 12.2M9.4 14.8l-1.8 3.4M11 15.2l1.4 3M8.9 12.4 7.6 9" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round"/><path d="M22 1.8 12.6 11.2" style="stroke:var(--fp-fond,var(--bg))" stroke-width="4.2"/><path d="M8.6 15.2c.3-2.9 1.5-4.7 4-5.5l1.6 1.6c-.8 2.5-2.7 3.6-5.6 3.9Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1"/><path d="M22.2 1.6 13.4 10.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  javelot: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 17.2 15 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M13.6 4.6 19 1.6 15.6 6.8Z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/><path d="M7 21.2 18.4 9.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M17 9.4l5.4-3-3.4 5.2Z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/><path d="M7.2 10.8l2 2M11.2 15l2 2" stroke="currentColor" stroke-width="2.6"/></svg>',
  baton: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 20 4" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M9 12.6l2.4 2.4M10.8 10.8l2.4 2.4M12.6 9l2.4 2.4" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1"/><path d="M4.6 17l2.4 2.4M17 4.6 19.4 7" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1"/></svg>',
  desordre: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.4 18.6c3.6 2.6 6.4-1 5.2-5.2C6.4 9 9 4.4 13.2 4.8c4.4.4 5.8 5.8 2.6 8.4-3 2.4-7.4.6-6.8-3 .5-3.2 5.4-4.6 8.4-1.4 3.2 3.4 1.6 9.2-2.8 10.2-3.4.8-5.8-1.8-4.4-4.2 1.8-3 7.6-1.4 11.2 2.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  couronne: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.8 16.8 2.4 7.2l5 3.8L12 4l4.6 7 5-3.8-1.4 9.6Z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/><circle cx="2.5" cy="6" r="1.4" fill="currentColor"/><circle cx="12" cy="2.9" r="1.5" fill="currentColor"/><circle cx="21.5" cy="6" r="1.4" fill="currentColor"/><rect x="3.6" y="18.6" width="16.8" height="2.8" rx=".8" fill="currentColor"/></svg>',
  gemme: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 3.6h11.6l4.4 5.8L12 21.8 1.8 9.4Z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/><path d="M2.4 9.4h19.2M8 9.4l4 11.6 4-11.6M8 9.4l2-5.6M16 9.4l-2-5.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linejoin="round"/></svg>',
  arbalete: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.4 11.4C4.6 6.6 8 4.8 12 4.8s7.4 1.8 9.6 6.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M2.4 11.4 12 14.6l9.6-3.2" fill="none" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"/><path d="M10.4 6h3.2v13.4l-1 2.6h-1.2l-1-2.6Z" fill="currentColor"/><path d="M12 7.4v6.8" style="stroke:var(--fp-fond,var(--bg))" stroke-width=".9" stroke-linecap="round"/><path d="M12 .8l2 3.4h-4Z" fill="currentColor"/><path d="M13.4 17.2h2.4v1.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  flamme: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 1.8c.6 3.6 6.6 6 6.6 12.4 0 4.6-3.2 7.8-7.2 7.8s-7.2-3-7.2-7.4c0-3 1.6-5 3-6.6.2 1.6.8 2.6 1.8 3.2-.2-3.6.6-7 3-9.4Z" fill="currentColor"/><path d="M12.2 12.6c.4 1.8 2.8 2.8 2.8 5.2 0 1.7-1.3 2.9-3 2.9s-3-1.2-3-2.9c0-1.3.7-2.1 1.4-2.8.1.7.4 1.1.8 1.3-.1-1.4.2-2.7 1-3.7Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  joie: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5.8" fill="currentColor"/><path d="M12 1.8v1.8M12 20.4v1.8M1.8 12h1.8M20.4 12h1.8M4.8 4.8l1.3 1.3M17.9 17.9l1.3 1.3M19.2 4.8l-1.3 1.3M6.1 17.9l-1.3 1.3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.2 13c1.3 2.1 4.3 2.1 5.6 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="10.4" r="0.85" style="fill:var(--fp-fond,var(--bg))"/><circle cx="14" cy="10.4" r="0.85" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  ruse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 2.6 8.8 6.8h6.4l6-4.2-.5 10.4L12 21.8 3.3 13Z" fill="currentColor"/><path d="M3.6 13.2c3.8-.6 6.4 1.4 8.4 5.4 2-4 4.6-6 8.4-5.4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.6" cy="11" r="1.05" style="fill:var(--fp-fond,var(--bg))"/><circle cx="15.4" cy="11" r="1.05" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  sagesse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 2.6c2.2 1.7 4.4 2.2 7.4 2.2s5.2-.5 7.4-2.2c.9 3.2.9 6.2.7 9.4-.1 5.8-3.5 9.6-8.1 9.6S4 17.8 3.9 12c-.2-3.2-.2-6.2.7-9.4Z" fill="currentColor"/><circle cx="8.3" cy="9.8" r="2.8" style="fill:var(--fp-fond,var(--bg))"/><circle cx="15.7" cy="9.8" r="2.8" style="fill:var(--fp-fond,var(--bg))"/><circle cx="8.3" cy="9.8" r="1.25" fill="currentColor"/><circle cx="15.7" cy="9.8" r="1.25" fill="currentColor"/><path d="M12 11.4l1.4 2.3L12 16l-1.4-2.3Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.6 17.4l1.1 1 1.1-1M13.2 17.4l1.1 1 1.1-1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  loyaute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.8 4.4h8.4c1.7 2 2.2 5 1.9 8.6-.4 4.8-2.7 8.2-6.1 8.2s-5.7-3.4-6.1-8.2c-.3-3.6.2-6.6 1.9-8.6Z" fill="currentColor"/><path d="M8.4 3.6C4.6 2.8 2 5.4 1.5 9.6c-.4 3 .5 5.2 2 5.4 1.9.2 3-2 3.2-4.8.2-2.4.7-4.2 1.7-6.6Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linejoin="round"/><g transform="matrix(-1 0 0 1 24 0)"><path d="M8.4 3.6C4.6 2.8 2 5.4 1.5 9.6c-.4 3 .5 5.2 2 5.4 1.9.2 3-2 3.2-4.8.2-2.4.7-4.2 1.7-6.6Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linejoin="round"/></g><circle cx="9.5" cy="10.2" r="1" style="fill:var(--fp-fond,var(--bg))"/><circle cx="14.5" cy="10.2" r="1" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.3 14.2h3.4L12 16.2Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 16v1.2c-.7 1.1-1.9 1.1-2.5.3M12 17.2c.7 1.1 1.9 1.1 2.5.3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  generosite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path transform="translate(12.6 7) scale(0.62)" d="M0 8.2-7.6.7C-9.7-1.5-9.3-5-6.7-6.4-4.4-7.7-1.7-6.9 0-4.7 1.7-6.9 4.4-7.7 6.7-6.4 9.3-5 9.7-1.5 7.6.7Z" fill="currentColor"/><rect x="1.6" y="14" width="3.6" height="7.6" rx=".7" fill="currentColor"/><path d="M6.4 14.8c2-1.5 4.4-1.3 6.2.2h3c1 0 1.7.6 1.7 1.5l3-1.8c.9-.5 1.9-.2 2.2.5.3.7 0 1.4-.8 1.9l-6 3.7c-.7.4-1.4.6-2.2.5l-7.1-.9Z" fill="currentColor"/><path d="M11.2 18h4.2c1.1 0 1.8-.6 1.9-1.5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  protection: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4" r="2.6" fill="currentColor"/><path d="M12 7.4c-5 .6-8.9 5.4-9.6 14.2h19.2C20.9 12.8 17 8 12 7.4Z" fill="currentColor"/><circle cx="8.7" cy="14.6" r="1.5" style="fill:var(--fp-fond,var(--bg))"/><circle cx="15.3" cy="14.6" r="1.5" style="fill:var(--fp-fond,var(--bg))"/><path d="M6.3 21.7v-2.1c0-1.7 1-2.7 2.4-2.7s2.4 1 2.4 2.7v2.1ZM12.9 21.7v-2.1c0-1.7 1-2.7 2.4-2.7s2.4 1 2.4 2.7v2.1Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  patience: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.2 2.8h13.6M5.2 21.2h13.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.6 3.6h10.8c0 4.2-3.4 5.8-4.2 8.4.8 2.6 4.2 4.2 4.2 8.4H6.6c0-4.2 3.4-5.8 4.2-8.4-.8-2.6-4.2-4.2-4.2-8.4Z" fill="currentColor"/><path d="M8.1 4.8h7.8c-.2 1-.6 1.7-1.1 2.4H9.2c-.5-.7-.9-1.4-1.1-2.4Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 13.2c.7 1.4 2 2.5 3 3.9-1-.5-1.9-.7-3-.7s-2 .2-3 .7c1-1.4 2.3-2.5 3-3.9Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  curiosite: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.6 15.6 20.8 20.8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.9 8.6c.2-2.5 4.4-2.5 4.2.1-.1 1.5-2 1.5-2 3.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10.1" cy="13.9" r="0.95" fill="currentColor"/></svg>',
  reverie: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.4 2.6C7.6 2.2 2.6 6.6 2.6 12.4c0 5.2 4.2 9.4 9.4 9.4 4.4 0 8-2.8 9.2-6.8-5.8 2.2-11.4-1.6-11.4-6.8 0-2.2 1.3-4.3 3.6-5.6Z" fill="currentColor"/><path d="M18 2.1999999999999997l1.0080000000000002 2.5919999999999996 2.5919999999999996 1.0080000000000002-2.5919999999999996 1.0080000000000002-1.0080000000000002 2.5919999999999996-1.0080000000000002-2.5919999999999996-2.5919999999999996-1.0080000000000002 2.5919999999999996-1.0080000000000002Z" fill="currentColor"/><path d="M14.6 9.5l0.644 1.6559999999999997 1.6559999999999997 0.644-1.6559999999999997 0.644-0.644 1.6559999999999997-0.644-1.6559999999999997-1.6559999999999997-0.644 1.6559999999999997-0.644Z" fill="currentColor"/></svg>',
  determination: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.4 21.4 9.2 9l3.4 5 2.2-3 7.8 10.4Z" fill="currentColor"/><path d="M6.7 14.6l1.7 1.2 1.3-1.4 1.6 1.3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.2 9.4V2.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.2 2.2h7.2l-2 2.2 2 2.2H9.2Z" fill="currentColor"/></svg>',
  justice: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.4v16.4M4.8 6.2h14.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="3.2" r="1.7" fill="currentColor"/><path d="M7.6 21h8.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.8 6.4 2 13M4.8 6.4 7.6 13M19.2 6.4 16.4 13M19.2 6.4 22 13" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M1 13h7.6a3.8 3.8 0 0 1-7.6 0ZM15.4 13H23a3.8 3.8 0 0 1-7.6 0Z" fill="currentColor"/></svg>',
  farces: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.2 16.6C5.2 12.4 4.2 9.8 2 9c2.8-3.8 7-2.8 8 1.4.1-3.4.8-5.8 2-7.8 1.2 2 1.9 4.4 2 7.8 1-4.2 5.2-5.2 8-1.4-2.2.8-3.2 3.4-3.2 7.6Z" fill="currentColor"/><circle cx="2.4" cy="10.8" r="1.7" fill="currentColor"/><circle cx="21.6" cy="10.8" r="1.7" fill="currentColor"/><circle cx="12" cy="2.8" r="1.7" fill="currentColor"/><rect x="4.6" y="18" width="14.8" height="3.2" rx="1.2" fill="currentColor"/><path d="M10 10.6c.2 2 .2 3.6 0 5.8M14 10.6c-.2 2-.2 3.6 0 5.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  douceur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 13v9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 20.6c-.6-3.2-3-4.8-6.8-4.6.6 3.4 3 5 6.8 4.6ZM12 18.8c.6-2.8 2.8-4.2 6.4-4-.6 3-2.8 4.4-6.4 4Z" fill="currentColor"/><g transform="rotate(0 12 8)"><path d="M12 8C9.8 6.2 9.8 3 12 1.2 14.2 3 14.2 6.2 12 8Z" fill="currentColor"/></g><g transform="rotate(60 12 8)"><path d="M12 8C9.8 6.2 9.8 3 12 1.2 14.2 3 14.2 6.2 12 8Z" fill="currentColor"/></g><g transform="rotate(120 12 8)"><path d="M12 8C9.8 6.2 9.8 3 12 1.2 14.2 3 14.2 6.2 12 8Z" fill="currentColor"/></g><g transform="rotate(180 12 8)"><path d="M12 8C9.8 6.2 9.8 3 12 1.2 14.2 3 14.2 6.2 12 8Z" fill="currentColor"/></g><g transform="rotate(240 12 8)"><path d="M12 8C9.8 6.2 9.8 3 12 1.2 14.2 3 14.2 6.2 12 8Z" fill="currentColor"/></g><g transform="rotate(300 12 8)"><path d="M12 8C9.8 6.2 9.8 3 12 1.2 14.2 3 14.2 6.2 12 8Z" fill="currentColor"/></g><circle cx="12" cy="8" r="2.1" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="8" r="1.2" fill="currentColor"/></svg>',
  honneur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.4 1.8h5L13 7.6l-3.6 2.6ZM18.6 1.8h-5L11 7.6l3.6 2.6Z" fill="currentColor"/><circle cx="12" cy="15.2" r="7.2" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1"/><path d="M12 10.6l1.4 3 3.2.4-2.4 2.2.7 3.2-2.9-1.6-2.9 1.6.7-3.2L7.4 14l3.2-.4Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  inventivite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4c-4 0-7 3-7 6.8 0 2.6 1.3 4.3 2.6 5.7.8.9 1.2 1.6 1.3 2.5h6.2c.1-.9.5-1.6 1.3-2.5 1.3-1.4 2.6-3.1 2.6-5.7 0-3.8-3-6.8-7-6.8Z" fill="currentColor"/><path d="M9.4 9.4l1.3 1.4L12 9.4l1.3 1.4 1.3-1.4M10.7 11v5.6M13.3 11v5.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.4 19.2h5.2M10.4 21.6h3.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  force: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 20.8C2 16.6 2.4 12.2 4 8.4L6.6 3c.4-.9 1.2-1.4 2.2-1.4h3c1.3 0 2.1 1.2 1.6 2.4l-.9 2c-.3.7-1 1-1.7.9l-1.3-.2-.7 4.9c1.5-1.7 3.5-2.6 5.7-2.6 4.2 0 7.1 2.8 7.1 6.3 0 4.1-3.7 6.7-8.9 6.7-3.3 0-6.4-.4-9.3-1.2Z" fill="currentColor"/><path d="M8.6 12c-.6 1.2-.8 2.3-.6 3.6M12.2 15.6c1.5 1.2 3.5 1.3 5.2.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  agilite: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-10 9.4 9)"><path d="M9.2 11C6.6 8.4 6.4 4 8.4.9c2.4 2.4 3 6.6 2 10Z" fill="currentColor"/><path d="M8.7 4c.5 1.8.6 3.4.5 5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="matrix(-1 0 0 1 24 0)"><g transform="rotate(-10 9.4 9)"><path d="M9.2 11C6.6 8.4 6.4 4 8.4.9c2.4 2.4 3 6.6 2 10Z" fill="currentColor"/><path d="M8.7 4c.5 1.8.6 3.4.5 5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></g></g><path d="M12 9.2c3.9 0 6.6 2.7 6.6 6.2s-2.7 6.6-6.6 6.6-6.6-3.1-6.6-6.6 2.7-6.2 6.6-6.2Z" fill="currentColor"/><circle cx="9.2" cy="14.4" r="1.05" style="fill:var(--fp-fond,var(--bg))"/><circle cx="14.8" cy="14.4" r="1.05" style="fill:var(--fp-fond,var(--bg))"/><path d="M11 16.8h2l-1 1.3Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 18v1.2M3 16.4l3.8.4M3.4 19.4l3.6-.8M21 16.4l-3.8.4M20.6 19.4l-3.6-.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  precision: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.4" cy="13.6" r="8.4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10.4" cy="13.6" r="4.4" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="10.4" cy="13.6" r="1.4" fill="currentColor"/><path d="M10.4 13.6 20 4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.6 13.4 19 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.2 6.8V3.6L20.4.8l.7 2.1 2.1.7-2.8 3.2Z" fill="currentColor"/></svg>',
  perseverance: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 16.4v3.4M15.4 16.4v3.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 16.8l2.4-1.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 15.8C3 9.6 6.4 5.8 11 5.8s8 3.8 8 10Z" fill="currentColor"/><path d="M17.4 16.6c0-4 1.2-6.8 3.3-6.8 1.5 0 2.5 1 2.5 2.5 0 1.6-1.2 2.3-2.5 2.5-.3 1.1-1 1.8-2 1.8Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linejoin="round"/><circle cx="21.2" cy="12" r="0.65" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.4 6.6 7 11l4 2.4 4-2.4-1.4-4.4M7 11l-3.6 1.4M15 11l3.4 1.4M11 13.4v2.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  hospitalite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 9.8h9.6c1.5 1.6 2.2 3.4 2.2 5.4 0 2.8-1.2 4.8-3 6.2H7.4c-1.8-1.4-3-3.4-3-6.2 0-2 .7-3.8 2.2-5.4Z" fill="currentColor"/><path d="M18 17c2.2-1 2-4.6 4.2-5.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.2 12C2.6 10.6 1.2 12.6 1.6 14.8s2 3.4 3.4 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="6.4" y="7.2" width="10" height="1.7" rx="0.8" fill="currentColor"/><circle cx="11.4" cy="5.8" r="1.4" fill="currentColor"/><path d="M9 3.8c-.8-.9.7-1.5 0-2.4M13.8 3.8c-.8-.9.7-1.5 0-2.4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sangfroid: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 12)"><path d="M12 12V2.2M12 5.6 9.6 3.6M12 5.6l2.4-2M12 8.8 10.2 7.4M12 8.8l1.8-1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(60 12 12)"><path d="M12 12V2.2M12 5.6 9.6 3.6M12 5.6l2.4-2M12 8.8 10.2 7.4M12 8.8l1.8-1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(120 12 12)"><path d="M12 12V2.2M12 5.6 9.6 3.6M12 5.6l2.4-2M12 8.8 10.2 7.4M12 8.8l1.8-1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(180 12 12)"><path d="M12 12V2.2M12 5.6 9.6 3.6M12 5.6l2.4-2M12 8.8 10.2 7.4M12 8.8l1.8-1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(240 12 12)"><path d="M12 12V2.2M12 5.6 9.6 3.6M12 5.6l2.4-2M12 8.8 10.2 7.4M12 8.8l1.8-1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(300 12 12)"><path d="M12 12V2.2M12 5.6 9.6 3.6M12 5.6l2.4-2M12 8.8 10.2 7.4M12 8.8l1.8-1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
  liberte: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-45 12 12)"><path d="M8.2 8.2H5.4a3.8 3.8 0 0 0 0 7.6h2.8M15.8 8.2h2.8a3.8 3.8 0 0 1 0 7.6h-2.8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.8 12h3M15.2 12h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M9.2 6.2 8 3.4M6.2 9.2 3.4 8M14.8 17.8l1.2 2.8M17.8 14.8l2.8 1.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  colere: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.4 9.8h7.2l6.6 11.8H1.8Z" fill="currentColor"/><path d="M8.8 9.7h6.4l1.2 3.3c-.8 1-1.7-.4-2.3.4-.6.8-.2 3.2-1.5 3.2s-.9-2.5-1.7-3c-.8-.4-1.7.7-2.7-.5Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 7.2V2.2M8.6 7 6 3.4M15.4 7 18 3.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="3.8" cy="6.6" r="1.1" fill="currentColor"/><circle cx="20.2" cy="6.6" r="1.1" fill="currentColor"/></svg>',
  entetement: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.4 6.6h7.2l-1 10.2c-.2 2.4-1.2 4.2-2.6 4.2s-2.4-1.8-2.6-4.2Z" fill="currentColor"/><path d="M9.2 5.4C5.4 2.8 1.6 5.8 1.9 10.4c.3 4 4.3 5.4 5.8 2.8 1.1-2-.5-4-2.3-3.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><g transform="matrix(-1 0 0 1 24 0)"><path d="M9.2 5.4C5.4 2.8 1.6 5.8 1.9 10.4c.3 4 4.3 5.4 5.8 2.8 1.1-2-.5-4-2.3-3.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="10.3" cy="11" r="0.85" style="fill:var(--fp-fond,var(--bg))"/><circle cx="13.7" cy="11" r="0.85" style="fill:var(--fp-fond,var(--bg))"/><path d="M11 18l1 .8 1-.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  paresse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.2 8.4v12.4M2.2 17.8h19.6v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="13.4" r="2.2" fill="currentColor"/><path d="M9.4 16v-2.2c0-1.3.9-2.2 2.2-2.2h6c2.6 0 4.2 1.7 4.2 4.4Z" fill="currentColor"/><path d="M10.6 5.8h3L10.6 9.4h3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 2.2h4L16 7h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bavardage: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.8 9.6V8.4c0-1 .8-1.8 1.8-1.8h0V4.2c0-1-.8-1.8-1.8-1.8H3.2c-1 0-1.8.8-1.8 1.8v5c0 1 .8 1.8 1.8 1.8h.4v3L6.8 11h1.4Z" fill="currentColor"/><path d="M8.4 6.6h12.2c1.3 0 2.2.9 2.2 2.2v6.8c0 1.3-.9 2.2-2.2 2.2h-.8v4l-4.8-4H8.4c-1.3 0-2.2-.9-2.2-2.2V8.8c0-1.3.9-2.2 2.2-2.2Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.3" stroke-linejoin="round"/><circle cx="10.4" cy="12.2" r="1.15" style="fill:var(--fp-fond,var(--bg))"/><circle cx="14.5" cy="12.2" r="1.15" style="fill:var(--fp-fond,var(--bg))"/><circle cx="18.6" cy="12.2" r="1.15" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  melancolie: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 14C3.8 14 1.8 12.2 1.8 9.7c0-2.3 1.7-4 4-4.2C6.7 3.3 8.9 2 11.5 2c3.2 0 5.7 2 6.3 4.9 2.5.1 4.4 1.6 4.4 3.7 0 2-1.7 3.4-4 3.4Z" fill="currentColor"/><path d="M6.8 16.2c1.1 1.5 1.6 2.3 1.6 3a1.6 1.6 0 0 1-3.2 0c0-.7.5-1.5 1.6-3Z" fill="currentColor"/><path d="M12.2 17.6c1.1 1.5 1.6 2.3 1.6 3a1.6 1.6 0 0 1-3.2 0c0-.7.5-1.5 1.6-3Z" fill="currentColor"/><path d="M17.4 16.2c1.1 1.5 1.6 2.3 1.6 3a1.6 1.6 0 0 1-3.2 0c0-.7.5-1.5 1.6-3Z" fill="currentColor"/></svg>',
  mefiance: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.4 9.2 10.8 12.6c-.3 2.9-2.3 4.7-4.7 4.7-3 0-5-3.1-4.7-8.1Z" fill="currentColor"/><circle cx="6.7" cy="13.4" r="1.45" style="fill:var(--fp-fond,var(--bg))"/><path d="M2 5l8.2 3.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><g transform="matrix(-1 0 0 1 24 0)"><path d="M1.4 9.2 10.8 12.6c-.3 2.9-2.3 4.7-4.7 4.7-3 0-5-3.1-4.7-8.1Z" fill="currentColor"/><circle cx="6.7" cy="13.4" r="1.45" style="fill:var(--fp-fond,var(--bg))"/><path d="M2 5l8.2 3.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
  impulsivite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.4 1.4 4 13.8h6.4L8.6 22.6 20 9.6h-6.8Z" fill="currentColor"/></svg>',
  solitude: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.4" fill="currentColor"/><path d="M5.2 23.6C5.2 18.6 6.2 15 9 12.2L5.8 9.6l5.2-.6 5-5c.8-.7 1.9.1 1.6 1.1l-.8 2.3 1.5-.5c.9-.2 1.5.8.9 1.5l-3.2 4c.6 2.4.8 6.2 2.2 11.2Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  vanite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.6 2 14.6C1.6 7.8 6.2 2.4 12 2.4s10.4 5.4 10 12.2Z" fill="currentColor"/><circle cx="5.2" cy="12.2" r="1.2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="7.6" cy="7.6" r="1.2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="5.6" r="1.2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="16.4" cy="7.6" r="1.2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="18.8" cy="12.2" r="1.2" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 9.2c1.2 0 1.9.9 1.9 2 0 1.5-.3 2.3.7 3.7 1.7 2.4.5 6.5-2.6 6.5s-4.3-4.1-2.6-6.5c1-1.4.7-2.2.7-3.7 0-1.1.7-2 1.9-2Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linejoin="round"/></svg>',
  maladresse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.6 2.4h8.8v2.2l-1.4 2c3 1.5 4.8 4 4.8 7.2 0 3.6-2.2 6.4-4.8 7.8H9c-2.6-1.4-4.8-4.2-4.8-7.8 0-3.2 1.8-5.7 4.8-7.2l-1.4-2Z" fill="currentColor"/><path d="M13.6 2.2 11 7.4l3.2 3-4 3.6 2.8 3.2-1.8 4.6M14.2 10.4l5.4 1M10.2 14l-5.6 1.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  jalousie: '<svg viewBox="0 0 24 24" aria-hidden="true"><path transform="translate(12 13) scale(1.22)" d="M0 8.2-7.6.7C-9.7-1.5-9.3-5-6.7-6.4-4.4-7.7-1.7-6.9 0-4.7 1.7-6.9 4.4-7.7 6.7-6.4 9.3-5 9.7-1.5 7.6.7Z" fill="currentColor"/><path d="M4.8 11.2c2-2.9 4.4-4.3 7.2-4.3s5.2 1.4 7.2 4.3c-2 2.9-4.4 4.3-7.2 4.3s-5.2-1.4-7.2-4.3Z" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="11.2" r="2.7" fill="currentColor"/><circle cx="12" cy="11.2" r="1" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  avarice: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.4 10.4V8.2c0-2.8 1.8-4.6 4.6-4.6h10c2.8 0 4.6 1.8 4.6 4.6v2.2Z" fill="currentColor"/><path d="M2.4 11.8h19.2v7.4c0 .8-.6 1.4-1.4 1.4H3.8c-.8 0-1.4-.6-1.4-1.4Z" fill="currentColor"/><rect x="9.2" y="9.2" width="5.6" height="6.2" rx="1" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1"/><circle cx="12" cy="11.8" r="0.9" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 12v1.5M6 3.8v6.4M18 3.8v6.4M6 12.2v8M18 12.2v8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mensonge: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.2 6.6c3.8 1 7.2.2 10.8-1.6 3.6 1.8 7 2.6 10.8 1.6.5 6.4-1.9 11.6-6.3 11.6-2.2 0-3.2-2-4.5-2s-2.3 2-4.5 2C3.1 18.2.7 13 1.2 6.6Z" fill="currentColor"/><path d="M4.2 10c2.6-.7 4.7.1 5.9 2.5-2.4 1.1-4.9.4-5.9-2.5ZM19.8 10c-2.6-.7-4.7.1-5.9 2.5 2.4 1.1 4.9.4 5.9-2.5Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  susceptibilite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5" fill="none" stroke="currentColor" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 15H7.6C6 15 5 14 5 12.4V9.6M12 12.6h4.4c1.6 0 2.6-1 2.6-2.6V7.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 5.2v.8M12 9v.8M12 13v.8M12 17v.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 21.8h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 2.6 8 1.4M15 2.6l1-1.2M2.8 8.6 1.6 8M21.2 6.4l1.2-.6M2.8 12.4l-1.2.4M21.2 10.2l1.2.4" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  peur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 21.6V9.8C4.2 5.2 7.4 2 12 2s7.8 3.2 7.8 7.8v11.8l-2.6-2.2-2.6 2.2-2.6-2.2-2.6 2.2-2.6-2.2Z" fill="currentColor"/><circle cx="9.2" cy="9.4" r="1.4" style="fill:var(--fp-fond,var(--bg))"/><circle cx="14.8" cy="9.4" r="1.4" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="12" cy="14" rx="1.5" ry="2" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  ivresse: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(24 12 12)"><path d="M9.8 1h4.4v5.8c2.2 1.2 3.4 3 3.4 5.6v8c0 1-.7 1.7-1.7 1.7H8.1c-1 0-1.7-.7-1.7-1.7v-8c0-2.6 1.2-4.4 3.4-5.6Z" fill="currentColor"/><path d="M7.8 12.8h8.4v5.2H7.8Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.8 3.6h4.4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 13.4l.7 1.3 1.5.2-1.1 1 .3 1.5-1.4-.7-1.4.7.3-1.5-1.1-1 1.5-.2Z" fill="currentColor"/></g><circle cx="20.2" cy="14.4" r="1.4" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="21.6" cy="18.6" r="1" fill="currentColor"/><circle cx="5" cy="5.4" r="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="3" cy="9.4" r="1" fill="currentColor"/></svg>',
  cruaute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c5.4 0 9 3.6 9 8.4 0 3-1.3 5.2-3.6 6.6v2.8c0 1.2-.8 2-2 2H8.6c-1.2 0-2-.8-2-2V17C4.3 15.6 3 13.4 3 10.4 3 5.6 6.6 2 12 2Z" fill="currentColor"/><circle cx="8.2" cy="10.8" r="2.3" style="fill:var(--fp-fond,var(--bg))"/><circle cx="15.8" cy="10.8" r="2.3" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 13l1.3 2.6h-2.6Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.8 18.4v3M12 18.4v3M14.2 18.4v3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sournoiserie: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 20.4h12.2a3.7 3.7 0 0 0 0-7.4H8.4a3.6 3.6 0 0 1 0-7.2H15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.6 3.2c3.2-.8 5.8.2 7 2.6-1.2 2.4-3.8 3.4-7 2.6Z" fill="currentColor"/><path d="M20.4 5.8h1.4l1-1M21.8 5.8l1 1" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16.6" cy="5" r="0.7" style="fill:var(--fp-fond,var(--bg))"/><path d="M10 20.4h.1M14 20.4h.1M9 13h.1M13 13h.1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  naivete: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.4 11.4C10.2 6 6.6 2.8 2.4 3.2c-1 4.6.8 8.4 5 9.4-2.6.6-3.6 2.6-2.8 5 .8 2.2 2.6 3 4.4 2 1.7-1 2.4-3.8 2.4-6.6Z" fill="currentColor"/><circle cx="6" cy="7.4" r="1.2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="7.6" cy="16.4" r="1" style="fill:var(--fp-fond,var(--bg))"/><g transform="matrix(-1 0 0 1 24 0)"><path d="M11.4 11.4C10.2 6 6.6 2.8 2.4 3.2c-1 4.6.8 8.4 5 9.4-2.6.6-3.6 2.6-2.8 5 .8 2.2 2.6 3 4.4 2 1.7-1 2.4-3.8 2.4-6.6Z" fill="currentColor"/><circle cx="6" cy="7.4" r="1.2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="7.6" cy="16.4" r="1" style="fill:var(--fp-fond,var(--bg))"/></g><path d="M12 7.6c.8 0 1.3.6 1.3 1.5v9.3c0 1-.5 2-1.3 2s-1.3-1-1.3-2V9.1c0-.9.5-1.5 1.3-1.5Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linejoin="round"/><path d="M11.6 7.4C11.2 5.2 10.4 3.8 9.2 3M12.4 7.4c.4-2.2 1.2-3.6 2.4-4.4" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  indecision: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8v20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 3h9.2L22.4 6l-3.2 3H10c-.6 0-1-.4-1-1V4c0-.6.4-1 1-1ZM14 10.6H4.8L1.6 13.6l3.2 3H14c.6 0 1-.4 1-1v-4c0-.6-.4-1-1-1Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linejoin="round"/><path d="M8.4 21.8h7.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  airag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11h20c0 4.8-3 8.2-6.6 9.2v1.6H8.6v-1.6C5 19.2 2 15.8 2 11Z" fill="currentColor"/><path d="M4.2 14.4c1.3-1.3 2.6-1.3 3.9 0s2.6 1.3 3.9 0 2.6-1.3 3.9 0 2.6 1.3 3.9 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 1.6c1.7 2.3 2.6 3.6 2.6 4.9a2.6 2.6 0 0 1-5.2 0c0-1.3.9-2.6 2.6-4.9Z" fill="currentColor"/><circle cx="6.6" cy="7.6" r="1.1" fill="currentColor"/><circle cx="17.4" cy="7.6" r="1.1" fill="currentColor"/></svg>',
  feudecamp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.4 1.2c.5 2.9 5 4.8 5 9.6 0 3.2-2.4 5.4-5.4 5.4s-5.4-2.2-5.4-5.2c0-2.2 1.1-3.7 2.2-4.9.2 1.3.7 2 1.5 2.4-.2-2.8.3-5.4 2.1-7.3Z" fill="currentColor"/><path d="M12.2 9.2c.3 1.4 2 2.1 2 3.9 0 1.2-.9 2-2.2 2s-2.2-.8-2.2-2c0-.9.5-1.5 1-2 .1.5.3.8.6.9-.1-1 .2-1.9.8-2.8Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M3.8 21.6 20.2 17.2" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 16.6l13 5.4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.8 17.2 20.2 21.6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chamane: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="9.8" r="7.6" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="10" cy="9.8" r="2.2" fill="currentColor"/><path d="M10 4.6v1.4M10 13.6V15M4.8 9.8h1.4M13.8 9.8h1.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 22 14.6 14.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 22l-6-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15.2" cy="15.2" r="2.3" fill="currentColor"/><path d="M4.4 16.8l-1 4M7.6 18.4l-.4 3.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cieleternel: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9.4" r="4" fill="currentColor"/><path d="M12 3.2V1.6M7.6 5 6.4 3.8M16.4 5l1.2-1.2M5.8 9.4H4.2M18.2 9.4h1.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M1.8 12.4c1.9 3.2 5.7 5.2 10.2 5.2s8.3-2 10.2-5.2c-.6 5.8-4.8 9.8-10.2 9.8S2.4 18.2 1.8 12.4Z" fill="currentColor"/></svg>',
  chant: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="6" cy="18.4" rx="3.6" ry="2.9" fill="currentColor"/><ellipse cx="17.6" cy="16" rx="3.6" ry="2.9" fill="currentColor"/><path d="M8.7 18V5.2M20.3 15.6V2.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.8 4.8 21.2 2v4.2L7.8 9Z" fill="currentColor"/></svg>',
  vent: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.8 8.4h11.4a3 3 0 1 0-3-3M1.8 12.4h16.6a3.2 3.2 0 1 0-3.2-3.2M1.8 16.4h10.8a2.8 2.8 0 1 1-2.8 2.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  grandesteppe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="17" cy="6.4" r="3.4" fill="currentColor"/><path d="M3 6.2c1-1.1 2-1.1 2.8 0 .8-1.1 1.8-1.1 2.8 0M8 3c.7-.8 1.4-.8 2 0 .6-.8 1.3-.8 2 0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M1.2 14.4c3.4-3.8 7.2-4 10.8-1.2 3.6-2 7.4-2 10.8.8v7.6H1.2Z" fill="currentColor"/><path d="M1 18.6c4-2.8 8.2-2.8 12-.4s6.6 2.2 10-.2M12 13.2c-1.4.8-2.4 1.6-3.2 2.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bottes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 1.8h9.2v9.8c0 1.5.9 2.3 2.5 2.9 2.5.9 4.3.4 5.3-1.5.9 3.9-.9 6-4 6H5.6Z" fill="currentColor"/><rect x="5.6" y="20" width="13.8" height="2.2" rx="0.8" fill="currentColor"/><path d="M5.4 5.2h9.4M8.4 14.6c.4-3.2 3.2-3.2 3.2-1.2 0 1.4-1.8 1.4-1.8.2M8.4 14.6c.4 1.7 2.6 2.4 5 2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pieges: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="matrix(1 0 0 1 0 0)"><path d="M2.8 11C4 5.8 7.6 3.4 12 3.4s8 2.4 9.2 7.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 8.2 7.2 5.6 8.6 10.2ZM10.8 4h2.4L12 9.2ZM19 8.2 16.8 5.6 15.4 10.2Z" fill="currentColor"/></g><g transform="matrix(1 0 0 -1 0 24)"><path d="M2.8 11C4 5.8 7.6 3.4 12 3.4s8 2.4 9.2 7.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 8.2 7.2 5.6 8.6 10.2ZM10.8 4h2.4L12 9.2ZM19 8.2 16.8 5.6 15.4 10.2Z" fill="currentColor"/></g><circle cx="12" cy="12" r="1.9" fill="currentColor"/><circle cx="2.6" cy="12" r="1.7" fill="currentColor"/><circle cx="21.4" cy="12" r="1.7" fill="currentColor"/></svg>',
  tannage: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 1.8v20.4M20 1.8v20.4M1.8 4h20.4M1.8 20h20.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 6.8c1.2.9 2.5 1 4 1s2.8-.1 4-1l1.6 1.6c-1.2 2.4-1.2 4.8 0 7.2L16 17.2c-1.2-.8-2.2-1-2.9-.9L12 18.2l-1.1-1.9c-.7-.1-1.7.1-2.9.9l-1.6-1.6c1.2-2.4 1.2-4.8 0-7.2Z" fill="currentColor"/><path d="M7.2 7.6 4.6 4.6M16.8 7.6l2.6-3M7.2 16.4l-2.6 3M16.8 16.4l2.6 3" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  forge: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.6 9.6h4.8V8.2h15.8v3.2c-3.8.2-6 1.7-6.2 4.2h1.6l1.8 3.6v2.4H7.2v-2.4L9 15.6h1.8c-.3-2-1.6-3-3.8-3.2-2.8-.2-4.8-1-5.4-2.8Z" fill="currentColor"/><path d="M13 5.6V2M9.6 6 7.8 3.2M16.4 6l1.8-2.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  potions: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2.2h6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.8 3h4.4v5.2c3.6 1 6 4 6 7.4 0 2.6-1.2 4.6-3 6H6.8c-1.8-1.4-3-3.4-3-6 0-3.4 2.4-6.4 6-7.4Z" fill="currentColor"/><path d="M11 4.6h2v4.7c3 .5 5.2 2.3 5.6 4.9-1.6 1-3.2.9-4.8.2-2-.9-4.6-1.3-8.2 0 .4-2.7 2.4-4.6 5.4-5.1Z" style="fill:var(--fp-fond,var(--bg))"/><circle cx="9.6" cy="17.4" r="1.05" style="fill:var(--fp-fond,var(--bg))"/><circle cx="13.6" cy="18.8" r="0.85" style="fill:var(--fp-fond,var(--bg))"/><circle cx="14.8" cy="16.2" r="0.7" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  tatouage: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 3.2 15.2 8.8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.2 9.8l-1.6 1.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 12 8.8 15.2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.2 4.8l3 3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.2 17.8c1.2-3 5.2-2.6 5.2.2 0 2.2-3 2.4-3 .6M7.4 18.4c1.8 3.4 7.2 3.8 9.6.4 1.4-2 4.6-1.8 4.6.6 0 1.8-2.4 1.9-2.4.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gibier: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 10.2C7 9 5.2 6.6 5.4 1.8M5.6 6 2.2 4.4M6.8 8.2 9 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.2 11.4 4 9.8c.3 2.6 2.2 4.2 5.2 4Z" fill="currentColor"/><g transform="matrix(-1 0 0 1 24 0)"><path d="M10 10.2C7 9 5.2 6.6 5.4 1.8M5.6 6 2.2 4.4M6.8 8.2 9 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.2 11.4 4 9.8c.3 2.6 2.2 4.2 5.2 4Z" fill="currentColor"/></g><path d="M8.6 10h6.8l-1 7.6c-.3 2.4-1.2 4.2-2.4 4.2s-2.1-1.8-2.4-4.2Z" fill="currentColor"/><circle cx="10.2" cy="13.6" r="0.8" style="fill:var(--fp-fond,var(--bg))"/><circle cx="13.8" cy="13.6" r="0.8" style="fill:var(--fp-fond,var(--bg))"/><path d="M11 19h2l-1 1.2Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  couture: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.8" y="2.8" width="11.2" height="3" rx=".9" fill="currentColor"/><rect x="2.8" y="18.2" width="11.2" height="3" rx=".9" fill="currentColor"/><path d="M4.4 6.6h8v10.8h-8Z" fill="currentColor"/><path d="M4 9.8l8.8-1.6M4 12.8l8.8-1.6M4 15.8l8.8-1.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.4 16.4c3 1.6 3.6-2.4 3.2-5.4-.4-3.2.8-6.2 3.4-6.6" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 3.6c0-1.2.6-2 1.4-2s1.4.8 1.4 2l-.8 18.2h-1.2Z" fill="currentColor"/><path d="M19.4 3.2v1.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fouilles: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.8 5.4C9.8.8 18.4 3 21.6 13.8 17.8 9 12.4 6.2 4.6 7.4c-1 .2-1.7-1.3-.8-2Z" fill="currentColor"/><path d="M15.4 7.2 4 20.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.2 21.4h7.2M17.2 18.4h2.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  recits: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 2.4h12.2c1.9 0 3 1.2 3 2.8v2h-4.4v11.6c0 1.7-1.2 2.8-2.8 2.8H5.2c-1.8 0-3-1.2-3-2.8v-2h2.2V4.4c0-1.2.8-2 2-2Z" fill="currentColor"/><path d="M17.2 7V5.2c0-1.5.7-2.4 1.8-2.4M4.6 17h8v1.8c0 1.5.8 2.4 1.9 2.4M7.4 6.8h6.8M7.4 10h6.8M7.4 13.2h4.4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  conseil: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="3.8" r="2.4" fill="currentColor"/><circle cx="4.6" cy="6.8" r="2.3" fill="currentColor"/><circle cx="19.4" cy="6.8" r="2.3" fill="currentColor"/><path d="M7.6 13.2v-2.4c0-2.2 1.8-3.8 4.4-3.8s4.4 1.6 4.4 3.8v2.4ZM.6 17v-2.8C.6 11.8 2 10 4.6 10c1.5 0 2.6.6 3.2 1.6l-.4 5.4ZM23.4 17v-2.8c0-2.4-1.4-4.2-4-4.2-1.5 0-2.6.6-3.2 1.6l.4 5.4Z" fill="currentColor"/><circle cx="12" cy="16.6" r="5.6" style="fill:var(--fp-fond,var(--bg))"/><g transform="translate(12 15.8) scale(0.46) translate(-12 -12)"><path d="M12.6 1.8c.6 3.6 6.6 6 6.6 12.4 0 4.6-3.2 7.8-7.2 7.8s-7.2-3-7.2-7.4c0-3 1.6-5 3-6.6.2 1.6.8 2.6 1.8 3.2-.2-3.6.6-7 3-9.4Z" fill="currentColor"/><path d="M12.2 12.6c.4 1.8 2.8 2.8 2.8 5.2 0 1.7-1.3 2.9-3 2.9s-3-1.2-3-2.9c0-1.3.7-2.1 1.4-2.8.1.7.4 1.1.8 1.3-.1-1.4.2-2.7 1-3.7Z" style="fill:var(--fp-fond,var(--bg))"/></g><path d="M8 22l8-1.4M8 20.6l8 1.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  veille: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22.6 2.4v13c-3.2-2.6-6-2.6-8.4.2-2.9 3.2-7.3 3-10.8 0L1.6 14l2-2.9c3.1 2 5.8 1.7 8.3-1.3 2.8-3.3 6.3-5.2 10.7-7.4Z" fill="currentColor"/><path d="M18.6 3.6v11M6.6 11.6 5.4 17" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.2 17.4c1.2 4.4 9.6 5.4 13-1.2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.6 7.4 4.2 5.4M9 5.6 8.4 3.2M2.8 9.6.9 8.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  reserves: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2.2c1.3 1 2.6.2 4 .2s2.7.8 4-.2l1.2 1.4-2 3.6H8.8l-2-3.6Z" fill="currentColor"/><path d="M8.6 8.6h6.8c3.4 2.4 5.4 5.6 5.4 8.8 0 2.9-1.9 4.6-4.8 4.6H8c-2.9 0-4.8-1.7-4.8-4.6 0-3.2 2-6.4 5.4-8.8Z" fill="currentColor"/><path d="M12 20v-7.6M12 14.6c-1.8-.1-2.7-1-2.7-2.6M12 14.6c1.8-.1 2.7-1 2.7-2.6M12 17.4c-1.8-.1-2.7-1-2.7-2.6M12 17.4c1.8-.1 2.7-1 2.7-2.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cueillette: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 11.6C4.6 5.2 7.4 2 12 2s7.4 3.2 7.4 9.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.6" cy="9.2" r="2.1" fill="currentColor"/><circle cx="12.4" cy="8" r="2.1" fill="currentColor"/><circle cx="15.8" cy="9.4" r="2" fill="currentColor"/><path d="M2 11.2h20l-2.2 9c-.3 1.1-1 1.8-2.1 1.8H6.3c-1.1 0-1.8-.7-2.1-1.8Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linejoin="round"/><path d="M3.2 14.8h17.6M4 18.4h16M8.4 11.8l1 10M12 11.8v10M15.6 11.8l-1 10" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  peche: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.6 14.6c3-4 6.6-5.8 10.2-5.8 3 0 5.2 1.4 6.8 3.6l4-3.2c-.6 3.6-.6 7.2 0 10.8l-4-3.2c-1.6 2.2-3.8 3.6-6.8 3.6-3.6 0-7.2-1.8-10.2-5.8Z" fill="currentColor"/><circle cx="6.4" cy="13.6" r="0.95" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.8 11.4c1.1 2 1.1 4.4 0 6.4M13.4 12.6c.7 1.3.7 2.7 0 4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 1.2v4.2a2.1 2.1 0 0 1-4.2 0V4.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="1.5" r="1" fill="currentColor"/></svg>',
  remedes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 9.8 19.8 2.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.6 10.8h18.8c0 4.2-1.8 7-4.6 8.2l.8 3H6.4l.8-3c-2.8-1.2-4.6-4-4.6-8.2Z" fill="currentColor"/><path d="M10.4 9.8C6 10 3.4 7.4 3.6 3c4.2.2 6.8 2.6 6.8 6.8Z" fill="currentColor"/><path d="M5 4.4l5 5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 13.2v4M10 15.2h4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  danse: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="3.6" r="2.4" fill="currentColor"/><path d="M12.6 7.8 11.4 12.6" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.6 8.2 7 6.6 3.6 9.4M12.8 8.2l4.8 1.6 3.6-3.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.8 11.4h4.2c1.4 2.6 3.4 4.2 6 5-3.8 2-10.4 2.4-15.6.4 2.4-1.2 4.2-3 5.4-5.4Z" fill="currentColor"/><path d="M9.6 17.6 8.2 21.8M13.6 17.6l3 3.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cartographie: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.6 5 8 2.6v16.2l-6.4 2.6ZM9.2 2.6l5.6 2.6v16.2l-5.6-2.6ZM16 5.2l6.4-2.6v16.2L16 21.4Z" fill="currentColor"/><path d="M4 16.4c.8-2.4 2-3.2 3.8-3M10 12.6c1.6.2 2.4-.6 3.6-2.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.8 7.8l2.8 2.8M20.6 7.8l-2.8 2.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  peinture: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3.6C5.6 3.6 1.6 7.4 1.6 12.2S5.4 21 10.2 21c1.8 0 2.7-1 2.5-2.4-.3-1.9.5-2.9 2.3-2.9h2.2c2.1 0 3.4-1.4 3.4-3.6 0-4.9-4.2-8.5-9.6-8.5Z" fill="currentColor"/><circle cx="6.2" cy="11" r="1.5" style="fill:var(--fp-fond,var(--bg))"/><circle cx="9.6" cy="7.4" r="1.5" style="fill:var(--fp-fond,var(--bg))"/><circle cx="6.6" cy="15.8" r="1.4" style="fill:var(--fp-fond,var(--bg))"/><path d="M22 2 11.6 12.4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 2l-7.4 7.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.6 8.8l1.6 1.6c-.6 2.2-2.4 3.2-5 2.8 1.4-.8 1.2-3.2 3.4-4.4Z" fill="currentColor"/></svg>',
  astronomie: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.2 8.6 7l4.2 3.6 1.2 6 6.8 2.2L22 12l-9.2-1.4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="3" cy="5.2" r="1.9" fill="currentColor"/><circle cx="8.6" cy="7" r="1.6" fill="currentColor"/><circle cx="12.8" cy="10.6" r="1.9" fill="currentColor"/><circle cx="14" cy="16.6" r="1.7" fill="currentColor"/><circle cx="20.6" cy="18.8" r="2" fill="currentColor"/><circle cx="21.6" cy="12" r="1.7" fill="currentColor"/><path d="M18 1.5999999999999996l0.8960000000000001 2.3040000000000003 2.3040000000000003 0.8960000000000001-2.3040000000000003 0.8960000000000001-0.8960000000000001 2.3040000000000003-0.8960000000000001-2.3040000000000003-2.3040000000000003-0.8960000000000001 2.3040000000000003-0.8960000000000001Z" fill="currentColor"/><path d="M6 13.400000000000002l0.8960000000000001 2.3040000000000003 2.3040000000000003 0.8960000000000001-2.3040000000000003 0.8960000000000001-0.8960000000000001 2.3040000000000003-0.8960000000000001-2.3040000000000003-2.3040000000000003-0.8960000000000001 2.3040000000000003-0.8960000000000001Z" fill="currentColor"/></svg>',
  fete: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6v2.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><rect x="8.4" y="3.6" width="7.2" height="2" rx="0.7" fill="currentColor"/><rect x="8.4" y="16.4" width="7.2" height="2" rx="0.7" fill="currentColor"/><path d="M7.6 6.2h8.8c2.4 1.3 3.6 2.9 3.6 4.8s-1.2 3.5-3.6 4.8H7.6C5.2 14.5 4 12.9 4 11s1.2-3.5 3.6-4.8Z" fill="currentColor"/><path d="M9.8 6.4c-1.5 2.8-1.5 6.4 0 9.2M14.2 6.4c1.5 2.8 1.5 6.4 0 9.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 19.6v2M12 19.6v3M14 19.6v2" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  entrainement: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12v9.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.4 21.8h9.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.4 9.4h19.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="3.8" r="2.7" fill="currentColor"/><path d="M7.8 7.2h8.4l-1 9.8H8.8Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linejoin="round"/><path d="M9 9.4l6 5M15 9.4l-6 5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.6 8v2.8M19.4 8v2.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  union: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.2" cy="14.6" r="5.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="15.8" cy="14.6" r="5.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.8 3.2h4.8l1.6 2L8.2 9.6 4.2 5.2Z" fill="currentColor"/><path d="M4.8 5.2h6.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  parent: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="4.2" r="2.8" fill="currentColor"/><path d="M3 21.8v-8.6C3 9.8 5 8 8 8s5 1.8 5 5.2v8.6Z" fill="currentColor"/><circle cx="17.6" cy="11.4" r="2.1" fill="currentColor"/><path d="M13.4 22.4v-4c0-2.6 1.7-4.1 4.2-4.1s4.2 1.5 4.2 4.1v4Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linejoin="round"/><path d="M8 15.4v6.4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  camaraderie: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(12 12) scale(.84) translate(-12 -11)"><g transform="rotate(14 7 14)"><path d="M2.6 8.8h8v9.8c0 1.3-.8 2.2-2.1 2.2H4.7c-1.3 0-2.1-.9-2.1-2.2Z" fill="currentColor"/><path d="M2.4 11.2H1.6C.4 11.2-.4 12-.4 13.2v2.4c0 1.2.8 2 2 2h.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.2 12.4v5M8 12.4v5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="matrix(-1 0 0 1 24 0)"><g transform="rotate(14 7 14)"><path d="M2.6 8.8h8v9.8c0 1.3-.8 2.2-2.1 2.2H4.7c-1.3 0-2.1-.9-2.1-2.2Z" fill="currentColor"/><path d="M2.4 11.2H1.6C.4 11.2-.4 12-.4 13.2v2.4c0 1.2.8 2 2 2h.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.2 12.4v5M8 12.4v5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></g></g><path d="M12 5.6V1.8M8.8 6 7.2 3M15.2 6l1.6-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
  rivalite: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.4" cy="10" r="2.9" fill="currentColor"/><path d="M.8 21.6v-2.2c0-3 1.8-4.9 4.6-4.9s4.6 1.9 4.6 4.9v2.2Z" fill="currentColor"/><g transform="matrix(-1 0 0 1 24 0)"><circle cx="5.4" cy="10" r="2.9" fill="currentColor"/><path d="M.8 21.6v-2.2c0-3 1.8-4.9 4.6-4.9s4.6 1.9 4.6 4.9v2.2Z" fill="currentColor"/></g><path d="M13.2 1.4 9 7.8h2.4l-1 5 4.6-6.8h-2.5Z" fill="currentColor"/></svg>',
  secret: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 11V7.4a4.8 4.8 0 0 1 9.6 0V11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="4" y="10.4" width="16" height="11.2" rx="2" fill="currentColor"/><circle cx="12" cy="14.6" r="1.7" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 15v3.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  souvenir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.4c1.9 2.3 2.9 3.7 2.9 5.1a2.9 2.9 0 0 1-5.8 0c0-1.4 1-2.8 2.9-5.1Z" fill="currentColor"/><path d="M12 8.4v2.2" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.6 10.8h6.8v8.4H8.6Z" fill="currentColor"/><path d="M10.8 10.8v3.4M13.4 10.8v2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.4 18.4c0 1.9 1.5 3 3.8 3h7.6c2.3 0 3.8-1.1 3.8-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 19.8h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trahison: '<svg viewBox="0 0 24 24" aria-hidden="true"><path transform="translate(12 13.6) scale(1.02)" d="M0 8.2-7.6.7C-9.7-1.5-9.3-5-6.7-6.4-4.4-7.7-1.7-6.9 0-4.7 1.7-6.9 4.4-7.7 6.7-6.4 9.3-5 9.7-1.5 7.6.7Z" fill="currentColor"/><path d="M20.8 3 8 15.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.2 6 18 7.8 9.2 16.2 6.8 17.2l1-2.4Z" fill="currentColor"/><path d="M14.8 4.8l4.4 4.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.4 6.6 21 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  eternel: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(45 12 12)"><path d="M8.2 18.4V7a1.9 1.9 0 0 1 3.8 0v10a1.9 1.9 0 0 0 3.8 0V8.2M5.6 15.8H17a1.9 1.9 0 0 0 0-3.8H7a1.9 1.9 0 0 1 0-3.8h8.8M15.8 8.2V6.6a1.9 1.9 0 1 1 1.6 1.6H15.8M8.2 15.8v1.6a1.9 1.9 0 1 1-1.6-1.6H8.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
  famille: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.6" cy="5" r="2.7" fill="currentColor"/><circle cx="17.4" cy="5" r="2.7" fill="currentColor"/><path d="M1.6 20.8v-7c0-3 1.9-4.9 5-4.9s5 1.9 5 4.9v7ZM12.4 20.8v-7c0-3 1.9-4.9 5-4.9s5 1.9 5 4.9v7Z" fill="currentColor"/><path d="M7.6 22.6v-3.4c0-2.5 1.7-4 4.4-4s4.4 1.5 4.4 4v3.4Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linejoin="round"/><circle cx="12" cy="13" r="2.5" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2"/></svg>',
  naissance: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.4" cy="9.6" r="2.5" fill="currentColor"/><path d="M9.6 11.6c.4-2 1.8-3 4-3 3.6 0 6.2 1.2 7.2 3Z" fill="currentColor"/><path d="M2.2 12.8h19.6l-1.8 5.6H4Z" fill="currentColor"/><path d="M7.6 13.4l.6 4.6M12 13.4V18M16.4 13.4l-.6 4.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.8 19c5.4 3.4 13 3.4 18.4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path transform="translate(17 4.4) scale(0.36)" d="M0 8.2-7.6.7C-9.7-1.5-9.3-5-6.7-6.4-4.4-7.7-1.7-6.9 0-4.7 1.7-6.9 4.4-7.7 6.7-6.4 9.3-5 9.7-1.5 7.6.7Z" fill="currentColor"/></svg>',
  transmission: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(12 7.4) scale(0.62) translate(-12 -12)"><path d="M12.6 1.8c.6 3.6 6.6 6 6.6 12.4 0 4.6-3.2 7.8-7.2 7.8s-7.2-3-7.2-7.4c0-3 1.6-5 3-6.6.2 1.6.8 2.6 1.8 3.2-.2-3.6.6-7 3-9.4Z" fill="currentColor"/><path d="M12.2 12.6c.4 1.8 2.8 2.8 2.8 5.2 0 1.7-1.3 2.9-3 2.9s-3-1.2-3-2.9c0-1.3.7-2.1 1.4-2.8.1.7.4 1.1.8 1.3-.1-1.4.2-2.7 1-3.7Z" style="fill:var(--fp-fond,var(--bg))"/></g><path d="M7.2 13.6h9.6l-1 2.6H8.2Z" fill="currentColor"/><path d="M9.2 17.2h5.6l-1.4 5.2h-2.8Z" fill="currentColor"/></svg>',
  attirance: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-12 8.4 9)"><path transform="translate(8.6 8.8) scale(0.86)" d="M0 8.2-7.6.7C-9.7-1.5-9.3-5-6.7-6.4-4.4-7.7-1.7-6.9 0-4.7 1.7-6.9 4.4-7.7 6.7-6.4 9.3-5 9.7-1.5 7.6.7Z" fill="currentColor"/></g><g transform="rotate(12 16 15.6)"><path transform="translate(15.8 15.6) scale(0.72)" d="M0 8.2-7.6.7C-9.7-1.5-9.3-5-6.7-6.4-4.4-7.7-1.7-6.9 0-4.7 1.7-6.9 4.4-7.7 6.7-6.4 9.3-5 9.7-1.5 7.6.7Z" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.6"/></g></svg>',
  separation: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.7 22v-5.6C11.7 11.2 4.8 11.6 4.8 5.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.8 1.2 8.8 6.8H.8Z" fill="currentColor"/><g transform="matrix(-1 0 0 1 24 0)"><path d="M11.7 22v-5.6C11.7 11.2 4.8 11.6 4.8 5.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.8 1.2 8.8 6.8H.8Z" fill="currentColor"/></g><path d="M12 12.6v9.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  reconciliation: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.6 10.6c2.8.9 5 .5 6.6-.9C5.8 7.8 4.8 5.2 5.2 1.8c4.8.8 8.2 3.4 9.4 7 .7-1.9 2-2.9 3.7-2.9 1.5 0 2.5.7 3 1.9l1.7 1-1.9.9c-.2 5.3-3.4 9.1-8.5 9.1-2 0-3.7-.4-5.1-1.3l-4.7 3.7 1.3-5C2.7 14.6 1.8 12.8 1.6 10.6Z" fill="currentColor"/><circle cx="18.6" cy="8.4" r="0.75" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.4 9.8c2 1.8 4.4 2 6.2-1M8 17.3c-1.5-.5-2.7-1.2-3.7-2.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  exploration: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16.8 7.2 13.8 13.8 7.2 16.8 10.2 10.2Z" fill="currentColor"/><circle cx="12" cy="12" r="1.3" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 4.8v.6M12 18.6v.6M4.8 12h.6M18.6 12h.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  blessure: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-45 12 12)"><rect x="1.4" y="7.8" width="21.2" height="8.4" rx="4.2" fill="currentColor"/><path d="M8.2 8v8M15.8 8v8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10.4" cy="10.4" r="0.75" style="fill:var(--fp-fond,var(--bg))"/><circle cx="13.6" cy="10.4" r="0.75" style="fill:var(--fp-fond,var(--bg))"/><circle cx="10.4" cy="13.6" r="0.75" style="fill:var(--fp-fond,var(--bg))"/><circle cx="13.6" cy="13.6" r="0.75" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="12" r="0.75" style="fill:var(--fp-fond,var(--bg))"/></g></svg>',
  chance: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c.4 4 1.8 7.2 4.4 9.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(0 12 10.4)"><path transform="translate(12 4.9) scale(0.55)" d="M0 8.2-7.6.7C-9.7-1.5-9.3-5-6.7-6.4-4.4-7.7-1.7-6.9 0-4.7 1.7-6.9 4.4-7.7 6.7-6.4 9.3-5 9.7-1.5 7.6.7Z" fill="currentColor"/></g><g transform="rotate(90 12 10.4)"><path transform="translate(12 4.9) scale(0.55)" d="M0 8.2-7.6.7C-9.7-1.5-9.3-5-6.7-6.4-4.4-7.7-1.7-6.9 0-4.7 1.7-6.9 4.4-7.7 6.7-6.4 9.3-5 9.7-1.5 7.6.7Z" fill="currentColor"/></g><g transform="rotate(180 12 10.4)"><path transform="translate(12 4.9) scale(0.55)" d="M0 8.2-7.6.7C-9.7-1.5-9.3-5-6.7-6.4-4.4-7.7-1.7-6.9 0-4.7 1.7-6.9 4.4-7.7 6.7-6.4 9.3-5 9.7-1.5 7.6.7Z" fill="currentColor"/></g><g transform="rotate(270 12 10.4)"><path transform="translate(12 4.9) scale(0.55)" d="M0 8.2-7.6.7C-9.7-1.5-9.3-5-6.7-6.4-4.4-7.7-1.7-6.9 0-4.7 1.7-6.9 4.4-7.7 6.7-6.4 9.3-5 9.7-1.5 7.6.7Z" fill="currentColor"/></g></svg>',
  magie: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21 13 11" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.6 12.2l1.2 1.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 1.5999999999999996l1.5120000000000002 3.888 3.888 1.5120000000000002-3.888 1.5120000000000002-1.5120000000000002 3.888-1.5120000000000002-3.888-3.888-1.5120000000000002 3.888-1.5120000000000002Z" fill="currentColor"/><path d="M7.6 2.5999999999999996l0.8400000000000001 2.16 2.16 0.8400000000000001-2.16 0.8400000000000001-0.8400000000000001 2.16-0.8400000000000001-2.16-2.16-0.8400000000000001 2.16-0.8400000000000001Z" fill="currentColor"/><path d="M19.4 14.2l0.8400000000000001 2.16 2.16 0.8400000000000001-2.16 0.8400000000000001-0.8400000000000001 2.16-0.8400000000000001-2.16-2.16-0.8400000000000001 2.16-0.8400000000000001Z" fill="currentColor"/></svg>',
  navigation: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.6 15V1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.8 2.6c4.6 1.6 7.4 5.6 8 11h-8ZM10.4 5c-3.6 1.6-6 4.6-7 8.6h7Z" fill="currentColor"/><path d="M12.8 6.4l5 .6M12.8 10l7.6.4M10.4 9.4l-5 .8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 15h20c-.6 1.9-1.6 3.4-3 4.6H5C3.6 18.4 2.6 16.9 2 15Z" fill="currentColor"/><path d="M2 22c1.7-1.2 3.3-1.2 5 0s3.3 1.2 5 0 3.3-1.2 5 0 3.3 1.2 5 0" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  nage: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18.6" cy="10.2" r="2.7" fill="currentColor"/><path d="M3 14 12.8 10.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.8 10.2 10.2 5.4 16 3.8" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M1.8 17.6c1.7-1.4 3.4-1.4 5.1 0s3.4 1.4 5.1 0 3.4-1.4 5.1 0 3.4 1.4 5.1 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M1.8 21.4c1.7-1.4 3.4-1.4 5.1 0s3.4 1.4 5.1 0 3.4-1.4 5.1 0 3.4 1.4 5.1 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  plongee: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.8 3.6c1.7-1.4 3.4-1.4 5.1 0s3.4 1.4 5.1 0 3.4-1.4 5.1 0 3.4 1.4 5.1 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18.2" cy="12.6" r="2.6" fill="currentColor"/><path d="M13.6 13.2 8 14.4" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14.4 2.4 12.6M8 14.4 3 17.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 13.8 15.8 18.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20.6" cy="8" r="1" fill="currentColor"/><circle cx="18" cy="7" r="0.7" fill="currentColor"/></svg>',
  defaite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 2.6H17.4V8c0 3.6-2 6.2-4.2 7v2.6h3.4V21H7.4v-3.4h3.4V15C8.6 14.2 6.6 11.6 6.6 8Z" fill="currentColor"/><path d="M6.4 4.6H3.2c0 3.6 1.4 5.6 4 6M17.6 4.6h3.2c0 3.6-1.4 5.6-4 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.8 1.6 10.6 6l3 2.2-2.4 4.2" fill="none" stroke="var(--fp-fond,var(--bg))" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  // Chasse aux Yokais : esprits, rites et Orient
  kitsune: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 1.8 9 6.4c2-.6 4-.6 6 0l5.6-4.6c.7 4 .6 7.6-.6 10.8C18.6 16.8 15.6 20.4 12 22.4 8.4 20.4 5.4 16.8 4 12.6 2.8 9.4 2.7 5.8 3.4 1.8Z" fill="currentColor"/><path d="M5.2 5.2l2.4 2.2-1.9 2.2c-.5-1.4-.6-2.9-.5-4.4ZM18.8 5.2l-2.4 2.2 1.9 2.2c.5-1.4.6-2.9.5-4.4Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M6.7 12.2c1.5-1 3-.8 4 .7M17.3 12.2c-1.5-1-3-.8-4 .7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 6.8l1 1.9-1 1.9-1-1.9Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.8 17.6h2.4L12 19Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M5.9 15.2l2.3.4M6.9 17.4l1.9-.2M18.1 15.2l-2.3.4M17.1 17.4l-1.9-.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  oni: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.4 1.6c.2 2.6 1.2 4 3 4.7C6 7 5 8 4.4 9.2 2.4 7 2.6 4 4.4 1.6ZM19.6 1.6c-.2 2.6-1.2 4-3 4.7C18 7 19 8 19.6 9.2 21.6 7 21.4 4 19.6 1.6Z" fill="currentColor"/><path d="M12 5.4c4.8 0 8 3 8 7.4 0 5.4-3.4 9.6-8 9.6s-8-4.2-8-9.6c0-4.4 3.2-7.4 8-7.4Z" fill="currentColor"/><path d="M6.4 9.6l4 2M17.6 9.6l-4 2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.8" cy="12.7" r="1.15" style="fill:var(--fp-fond,var(--bg))"/><circle cx="15.2" cy="12.7" r="1.15" style="fill:var(--fp-fond,var(--bg))"/><path d="M7.2 16.2c3 1 6.6 1 9.6 0-.4 2.4-2.2 4-4.8 4s-4.4-1.6-4.8-4Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.5 20.4 9.3 15.8l1.2 3.2ZM15.5 20.4l-.8-4.6-1.2 3.2Z" fill="currentColor"/></svg>',
  tengu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 3.8 9.2 1.6h3.6l1.5 2.2Z" fill="currentColor"/><path d="M6 5.2h9.4c1.3 1.5 1.9 3.1 1.9 4.9l5.2 2.1c.8.4.7 1.5-.2 1.6l-5.4.6c-.3 1.5-1 2.7-2 3.6.3 1.9-.3 3.3-1.9 4.4-.8-.7-1.3-1.4-1.5-2.2-.8.9-1.8 1.5-3.1 1.7.2-1 .1-1.9-.3-2.7C5.2 17.8 3.4 14.9 3.4 11.2c0-2.4.9-4.5 2.6-6Z" fill="currentColor"/><path d="M10.2 8.4l5 1.5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12.6" cy="11.6" r="1.05" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.8 16.4c1.5.7 3 .6 4.4-.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.7 9.4c-.8 1.5-.8 3.3.1 4.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  yurei: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6c3.6 0 5.7 2.6 5.7 6.2 0 1.4-.2 2.7-.7 3.9 2.2 1 3.6 2.4 4 4.5-1.5-.4-2.7-.3-3.6.2.2 2.9-1.6 5.2-5.9 6.2 1-1.2 1.2-2.3.7-3.4-2.7-.1-4.8-1-5.9-2.7-1-.5-2.1-.6-3.3-.3.4-2.1 1.8-3.5 4-4.5-.5-1.2-.7-2.5-.7-3.9 0-3.6 2.1-6.2 5.7-6.2Z" fill="currentColor"/><path d="M12 3.9c1.7 1.3 2.9 3 2.9 5 0 2.1-1.2 3.5-2.9 3.5S9.1 11 9.1 8.9c0-2 1.2-3.7 2.9-5Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.6 7.9h.9v1.5h-.9ZM12.5 7.9h.9v1.5h-.9Z" fill="currentColor"/><path d="M8.2 13.6l-.7 2.6M15.8 13.6l.7 2.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  hitodama: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.8 22.3c-4 0-6.9-2.8-6.9-6.6 0-3.5 2.3-5.4 4.7-7.2C11 6.7 13.5 5 13.6 1.5c3 2.2 3.4 5 2.2 7.4 1.2-.2 2-.8 2.5-1.8.9 3.2.1 4.9-.6 6.5-.4 1-.6 1.7-.4 2.6-.6 3.6-3.1 6.1-6.5 6.1Z" fill="currentColor"/><circle cx="8.4" cy="15.3" r="1.25" style="fill:var(--fp-fond,var(--bg))"/><circle cx="13" cy="15.3" r="1.25" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.3 18.7c.9.7 1.9.7 2.8 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.3 14.6c1 1.1 1.5 2 1.5 2.9a1.5 1.5 0 0 1-3 0c0-.9.5-1.8 1.5-2.9ZM4.2 3.4c.8.9 1.2 1.7 1.2 2.4a1.2 1.2 0 0 1-2.4 0c0-.7.4-1.5 1.2-2.4Z" fill="currentColor"/></svg>',
  nekomata: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.8 19.4c4-1 5.2-4.2 3.6-7-1.3-2.3-.6-4.3 1.4-5M14.8 16.8c2.2-2 1.9-4.2.7-6-1.4-2.1-.9-5 1.5-6.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.6 5.2l2.9 2c1.1-.3 2.2-.3 3.3 0l2.9-2c.6 2.6.5 4.7-.3 6.3-.3.7-.7 1.2-1.2 1.6 2.7 1.7 4.7 4.7 5 8.9H4.8c-.4-3.3-.3-6 .4-8.5-.6-.5-1.1-1.2-1.4-2-.7-1.7-.8-3.8-.2-6.3Z" fill="currentColor"/><circle cx="6.3" cy="9.8" r="0.95" style="fill:var(--fp-fond,var(--bg))"/><circle cx="10" cy="9.8" r="0.95" style="fill:var(--fp-fond,var(--bg))"/><path d="M7.3 12h1.7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.4 22v-3.4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  jorogumo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 11.6 5.6 9.4 4.6 4.2M9 13.2l-4.2-.8-2.8-3M9 15l-4 1.2-1.6 4M9.8 17l-2 2.3.2 2.9M14.8 11.6l3.6-2.2 1-5.2M15 13.2l4.2-.8 2.8-3M15 15l4 1.2 1.6 4M14.2 17l2 2.3-.2 2.9" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 10.2c2.8 0 4.3 2.2 4.3 4.9 0 2.8-1.8 5.1-4.3 5.1s-4.3-2.3-4.3-5.1c0-2.7 1.5-4.9 4.3-4.9Z" fill="currentColor"/><circle cx="12" cy="8.2" r="2.6" fill="currentColor"/><path d="M12 5.6V1.6" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 12.2l1.9 1.6L12 15.6l-1.9-1.8ZM12 16l1.4 1.2L12 18.5l-1.4-1.3Z" style="fill:var(--fp-fond,var(--bg))"/><circle cx="11" cy="8" r="0.55" style="fill:var(--fp-fond,var(--bg))"/><circle cx="13" cy="8" r="0.55" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  karakasa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l1 1.9c3.6 2 6.7 6.1 8 11-1.7-.8-3.2-.8-4.4.1-1.5-1.1-3-1.1-4.6 0-1.6-1.1-3.1-1.1-4.6 0-1.2-.9-2.7-.9-4.4-.1 1.3-4.9 4.4-9 8-11Z" fill="currentColor"/><path d="M7.8 9.7C8.9 7.7 10.3 6.7 12 6.7s3.1 1 4.2 3c-1.1 2-2.5 3-4.2 3s-3.1-1-4.2-3Z" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="9.7" r="1.8" fill="currentColor"/><path d="M12 14.8v4.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.4 19.3h9.2v1.5h-1.3v1.7h-1.7v-1.7h-3.2v1.7H8.7v-1.7H7.4Z" fill="currentColor"/></svg>',
  ofuda: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 1.6h11.2v17.6l-1.9 1.5-1.8-1.3-1.9 3-1.9-2.2-1.9 1.5-1.8-2.3Z" fill="currentColor"/><path d="M8.4 4h7.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 5.8v11.4M9 8.2h6M9.4 11h5.2M8.9 14.7c1.5-.4 2.5-1.5 3.1-3 .6 1.5 1.6 2.6 3.1 3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  torii: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.4 3.2c7 1.5 14.2 1.5 21.2 0l-.9 3.5c-6.4 1.1-13 1.1-19.4 0Z" fill="currentColor"/><path d="M3.6 9.6h16.8v2.3H3.6Z" fill="currentColor"/><path d="M5.6 7.2h2.7l-.4 14.6H4.7ZM18.4 7.2h-2.7l.4 14.6h3.2Z" fill="currentColor"/><path d="M10.9 7.2h2.2v2.4h-2.2Z" fill="currentColor"/></svg>',
  shimenawa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.6 5.2c0-1.2 1-1.9 2.1-1.5 5.5 2.1 11.1 2.1 16.6 0 1.1-.4 2.1.3 2.1 1.5 0 1.7-.8 2.9-2.3 3.5-5.3 2.2-10.9 2.2-16.2 0C2.4 8.1 1.6 6.9 1.6 5.2Z" fill="currentColor"/><path d="M6.6 4.3 5 9.4M10.3 5 8.9 10.5M14.3 4.9l-1.2 5.7M18.2 4l-1.2 5.5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.6 11h2.8v2.5h1.5l-2 3.2h1.3l-3.6 4.6 1-3.6H4.1l1.4-3.2h-.9ZM10.7 12.2h2.8v2.5H15l-2 3.2h1.3l-3.6 4.6 1-3.6h-1.5l1.4-3.2h-.9ZM16.8 11h2.8v2.5h1.5l-2 3.2h1.3l-3.6 4.6 1-3.6h-1.5l1.4-3.2h-.9Z" fill="currentColor"/></svg>',
  suzu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9.4V1.9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.6" cy="7.5" r="2.3" fill="currentColor"/><circle cx="15.4" cy="7.5" r="2.3" fill="currentColor"/><circle cx="5.7" cy="12.8" r="2.6" fill="currentColor"/><circle cx="12" cy="12.5" r="2.6" fill="currentColor"/><circle cx="18.3" cy="12.8" r="2.6" fill="currentColor"/><path d="M4.5 13.5h2.4M10.8 13.2h2.4M17.1 13.5h2.4M7.7 8.1h1.8M14.5 8.1h1.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.9 16.6c-.3 2 .8 2.6.1 5.4M12 16.8v5.6M15.1 16.6c.3 2-.8 2.6-.1 5.4" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  juzu: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.56" cy="15.66" r="1.6" fill="currentColor"/><circle cx="5.91" cy="13.35" r="1.6" fill="currentColor"/><circle cx="4.65" cy="10.08" r="1.6" fill="currentColor"/><circle cx="5.08" cy="6.61" r="1.6" fill="currentColor"/><circle cx="7.09" cy="3.74" r="1.6" fill="currentColor"/><circle cx="10.23" cy="2.11" r="1.6" fill="currentColor"/><circle cx="13.77" cy="2.11" r="1.6" fill="currentColor"/><circle cx="16.91" cy="3.74" r="1.6" fill="currentColor"/><circle cx="18.92" cy="6.61" r="1.6" fill="currentColor"/><circle cx="19.35" cy="10.08" r="1.6" fill="currentColor"/><circle cx="18.09" cy="13.35" r="1.6" fill="currentColor"/><circle cx="15.44" cy="15.66" r="1.6" fill="currentColor"/><circle cx="12" cy="16.3" r="2.2" fill="currentColor"/><path d="M12 18.4v1.2M12 19.4l-1.9 3M12 19.4v3.2M12 19.4l1.9 3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  encens: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13.6h16c0 3.2-1.5 5.3-4 6.3l.8 2.3h-2.3l-.6-1.7h-3.8l-.6 1.7H7.2l.8-2.3c-2.5-1-4-3.1-4-6.3Z" fill="currentColor"/><path d="M2.6 11.8h18.8v1.5H2.6Z" fill="currentColor"/><path d="M8.8 11.4V7.6M12 11.4V6M15.2 11.4V7.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 4.6c-1.2-1.1 1.2-1.9 0-3.1M8.8 6.2c-1.1-1 .9-1.7-.1-2.8M15.2 6.2c1.1-1-.9-1.7.1-2.8" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.6 16.3c1 1 2.2 1 3.4 0 1.2 1 2.4 1 3.4 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sceau: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.7" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 4.7 19.3 12 12 19.3 4.7 12ZM6.9 6.9h10.2v10.2H6.9Z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
  miroir: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 12)"><path d="M10.5 4.2 12 1.3l1.5 2.9Z" fill="currentColor"/></g><g transform="rotate(45 12 12)"><path d="M10.5 4.2 12 1.3l1.5 2.9Z" fill="currentColor"/></g><g transform="rotate(90 12 12)"><path d="M10.5 4.2 12 1.3l1.5 2.9Z" fill="currentColor"/></g><g transform="rotate(135 12 12)"><path d="M10.5 4.2 12 1.3l1.5 2.9Z" fill="currentColor"/></g><g transform="rotate(180 12 12)"><path d="M10.5 4.2 12 1.3l1.5 2.9Z" fill="currentColor"/></g><g transform="rotate(225 12 12)"><path d="M10.5 4.2 12 1.3l1.5 2.9Z" fill="currentColor"/></g><g transform="rotate(270 12 12)"><path d="M10.5 4.2 12 1.3l1.5 2.9Z" fill="currentColor"/></g><g transform="rotate(315 12 12)"><path d="M10.5 4.2 12 1.3l1.5 2.9Z" fill="currentColor"/></g><circle cx="12" cy="12" r="8" fill="currentColor"/><circle cx="12" cy="12" r="6" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="12" r="4.8" fill="currentColor"/><path d="M9.6 12.2c0-1.6 1-2.7 2.5-2.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  katana: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.6 15.2C12.8 11.4 17.4 6.8 21.2 1.7c1 .5 1.3 1.3.9 2.3-3.5 5.2-7.9 9.7-13 13.3Z" fill="currentColor"/><path d="M5.9 14.3l4.1 4.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 17.6 2.7 21.4" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.8 17.5l1 1M4.3 19l1 1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  kunai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 18.8 12.6 14.3 13.9 10.1 9.7 11.4 5.2Z" fill="currentColor"/><path d="M20 4 13 11" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.2 11.8 7.7 16.3" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5.1" cy="18.9" r="2.7" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
  shuriken: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 12)"><path d="M12 .8 15.2 8.9 12 12.6 8.8 8.9Z" fill="currentColor"/></g><g transform="rotate(90 12 12)"><path d="M12 .8 15.2 8.9 12 12.6 8.8 8.9Z" fill="currentColor"/></g><g transform="rotate(180 12 12)"><path d="M12 .8 15.2 8.9 12 12.6 8.8 8.9Z" fill="currentColor"/></g><g transform="rotate(270 12 12)"><path d="M12 .8 15.2 8.9 12 12.6 8.8 8.9Z" fill="currentColor"/></g><circle cx="12" cy="12" r="2.1" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  eventail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6 1.5 10.8C4.2 6.7 7.7 4.5 12 4.5s7.8 2.2 10.5 6.3Z" fill="currentColor"/><path d="M12 18.3c-1.5-1.2-2.9-2.5-4-3.8 1.1-1 2.4-1.5 4-1.5s2.9.5 4 1.5c-1.1 1.3-2.5 2.6-4 3.8Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 20 8.7 14.5M12 20v-6.5M12 20l3.3-5.5" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.2 13.6 5.2 7.6M10.7 12.6 9.5 5M13.3 12.6 14.5 5M15.8 13.6l3-6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="20.5" r="1.5" fill="currentColor"/></svg>',
  lanterne: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5v2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.4 3.3h7.2v1.9H8.4Z" fill="currentColor"/><path d="M8 5.8h8c2.6 1.5 4 3.6 4 6s-1.4 4.5-4 6H8c-2.6-1.5-4-3.6-4-6s1.4-4.5 4-6Z" fill="currentColor"/><path d="M4.8 9.2h14.4M4.2 11.8h15.6M4.8 14.5h14.4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.4 18.4h7.2v1.7H8.4Z" fill="currentColor"/><path d="M10.2 20.4v2M12 20.4v2.3M13.8 20.4v2" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lotus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2c2.4 2.6 3.6 5.3 3.6 8.1 0 2.9-1.2 5.4-3.6 7.6-2.4-2.2-3.6-4.7-3.6-7.6 0-2.8 1.2-5.5 3.6-8.1Z" fill="currentColor"/><path d="M5.6 6.2c1 .3 1.8.8 2.5 1.4-.6 1.3-.9 2.5-.9 3.7 0 2.5.8 4.9 2.5 7.1-3.8-1.3-5.9-4-5.9-7.8 0-1.5.6-3 1.8-4.4ZM18.4 6.2c-1 .3-1.8.8-2.5 1.4.6 1.3.9 2.5.9 3.7 0 2.5-.8 4.9-2.5 7.1 3.8-1.3 5.9-4 5.9-7.8 0-1.5-.6-3-1.8-4.4Z" fill="currentColor"/><path d="M1.3 12.3c.6-.2 1.1-.2 1.6-.2.8 3 2.7 5.3 5.5 6.7-4.1.4-6.6-2.3-7.1-6.5ZM22.7 12.3c-.6-.2-1.1-.2-1.6-.2-.8 3-2.7 5.3-5.5 6.7 4.1.4 6.6-2.3 7.1-6.5Z" fill="currentColor"/><path d="M6.6 21.4c3.6.7 7.2.7 10.8 0" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sakura: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 12)"><path d="M12 11.2C8.6 9.3 7.7 5.2 10.3 1.7L12 3.5l1.7-1.8c2.6 3.5 1.7 7.6-1.7 9.5Z" fill="currentColor"/></g><g transform="rotate(72 12 12)"><path d="M12 11.2C8.6 9.3 7.7 5.2 10.3 1.7L12 3.5l1.7-1.8c2.6 3.5 1.7 7.6-1.7 9.5Z" fill="currentColor"/></g><g transform="rotate(144 12 12)"><path d="M12 11.2C8.6 9.3 7.7 5.2 10.3 1.7L12 3.5l1.7-1.8c2.6 3.5 1.7 7.6-1.7 9.5Z" fill="currentColor"/></g><g transform="rotate(216 12 12)"><path d="M12 11.2C8.6 9.3 7.7 5.2 10.3 1.7L12 3.5l1.7-1.8c2.6 3.5 1.7 7.6-1.7 9.5Z" fill="currentColor"/></g><g transform="rotate(288 12 12)"><path d="M12 11.2C8.6 9.3 7.7 5.2 10.3 1.7L12 3.5l1.7-1.8c2.6 3.5 1.7 7.6-1.7 9.5Z" fill="currentColor"/></g><circle cx="12" cy="12" r="1.7" style="fill:var(--fp-fond,var(--bg))"/><g transform="rotate(0 12 12)"><path d="M12 9.2V7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(72 12 12)"><path d="M12 9.2V7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(144 12 12)"><path d="M12 9.2V7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(216 12 12)"><path d="M12 9.2V7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(288 12 12)"><path d="M12 9.2V7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="12" cy="12" r="0.8" fill="currentColor"/></svg>',
  yinyang: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.4a9.6 9.6 0 0 1 0 19.2 4.8 4.8 0 0 1 0-9.6 4.8 4.8 0 0 0 0-9.6Z" fill="currentColor"/><circle cx="12" cy="7.2" r="1.5" fill="currentColor"/><circle cx="12" cy="16.8" r="1.5" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  // Dessin, Yanxia, Doma et Kugane
  dessin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.6 1.9c.7-.7 1.8-.7 2.5 0l2 2c.7.7.7 1.8 0 2.5L9.6 18.9 3.7 20.3 5.1 14.4Z" fill="currentColor"/><path d="M15.4 4.1l4.5 4.5M6 14.3l3.7 3.7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.5 21.8c2-1.7 3.7-1.7 5 0 1.4.3 3-.3 4.9-1.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  croquis: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 4.2h13.6v17.6H4.2Z" fill="currentColor"/><path d="M7 2.2v3.6M11 2.2v3.6M15 2.2v3.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 6.3v.2M11 6.3v.2M15 6.3v.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.4 18.6 9.6 13.3l2 3 1.3-1.7 2.3 4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="13.4" cy="10.7" r="1.2" style="fill:var(--fp-fond,var(--bg))"/><path d="M22 8.2 15.4 16.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.9 5.9l2 1.6-6.2 8.2-2.9 1.5.6-3.2Z" fill="currentColor"/></svg>',
  encre: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.4 1.3l2.3 1.9-7.8 9.7-2.3-1.9Z" fill="currentColor"/><path d="M11 11.6l2.3 1.9c-.2 2.7-2 4.3-5.4 4.9.9-1 1-2.1 1-3.3.1-1.5.8-2.7 2.1-3.5Z" fill="currentColor"/><path d="M15.6 5.9l2.3 1.9" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.6 21.4c1.2-2.4 3-2.9 4.4-1.5s3.3 1.2 5-.1 3.5-1 4.5.4 2.8 1.3 4.8.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pagode: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.2v3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 2.8c1.3 1.9 3.2 3.1 5.8 3.7v1.5H6.2V6.5C8.8 5.9 10.7 4.7 12 2.8ZM8.6 8.6h6.8v1.8c1.2.9 2.6 1.5 4.2 1.9v1.5H4.4v-1.5c1.6-.4 3-1 4.2-1.9ZM7.5 14.4h9v1.8c1.3.9 2.9 1.5 4.9 1.9v1.5H2.6v-1.5c2-.4 3.6-1 4.9-1.9ZM5.8 20.1h12.4v2.3H5.8Z" fill="currentColor"/><path d="M10.9 20.1h2.2v2.3h-2.2Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.5 9.4v1.5M13.5 9.4v1.5M9.9 15.2v1.5M12 15.2v1.5M14.1 15.2v1.5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chateau: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l4.2 3.5c.7.4 1.5.6 2.3.7v1.7h-13V5.7c.8-.1 1.6-.3 2.3-.7ZM7.6 8h8.8v2.2l1.9 1.4c.8.4 1.7.6 2.6.7v1.7H3.1v-1.7c.9-.1 1.8-.3 2.6-.7l1.9-1.4ZM5.7 14.6h12.6v2.4H5.7ZM4.7 17.6h14.6l1.9 4.8H2.8Z" fill="currentColor"/><path d="M12 9.3l2.9 3.2H9.1Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.2 5.9h3.6M8.6 15.8h.9M11.5 15.8h1M14.5 15.8h.9" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 20h2.6M12 20h4.2M9.9 18.7v1.3M14 20v1.5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pontarque: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.3 17.2C4.2 12.3 7.8 9.8 12 9.8s7.8 2.5 10.7 7.4h-4.2c-1.8-2.3-4-3.5-6.5-3.5s-4.7 1.2-6.5 3.5Z" fill="currentColor"/><path d="M2 12.9C4.9 8.3 8.2 6.2 12 6.2s7.1 2.1 10 6.7M4.6 9.5v4M8.3 7v4M12 6.2v4M15.7 7v4M19.4 9.5v4" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.4 20.9c1.5-1.1 2.9-1.1 4.3 0s2.9 1.1 4.3 0 2.9-1.1 4.3 0 2.9 1.1 4.3 0" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  onsen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 13.5c-2.2-3 1.8-4.8 0-8.4M12 13.5c-2.4-3.6 2.2-6.1 0-10.7M16.6 13.5c-2.2-3 1.8-4.8 0-8.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.8 11.6c-3.1 1.5-3.7 4.3-1.8 6.3 1.9 2.1 5.2 3.2 9 3.2s7.1-1.1 9-3.2c1.9-2 1.3-4.8-1.8-6.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pics: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.6 17.3C2.7 13 3.6 9.8 5.4 9.1c1.7-.6 2.7 1.2 3.6 3.7C9.9 7.2 10.8 2.3 13 1.9c2.4-.4 3.3 4.5 4.3 9.5.7-1.3 1.5-1.9 2.5-1.7 1.5.3 2.1 3.5 2.7 7.6Z" fill="currentColor"/><path d="M.8 14.1h7.4c1.3 0 1.3 1.5 2.6 1.5h4.6M23.2 13.3h-6.5c-1.3 0-1.3-1.5-2.6-1.5h-1.7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M1.8 19.7h13M17.6 19.7h4.6M4.6 22.1h5M12.2 22.1h7.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bambou: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.2 1.6h3.6v5.9H5.2ZM5.2 8.5h3.6v6H5.2ZM5.2 15.5h3.6v6.9H5.2ZM12.8 4.8h3.2v6.5h-3.2ZM12.8 12.3h3.2v5.6h-3.2ZM12.8 18.9h3.2v3.5h-3.2Z" fill="currentColor"/><path d="M16.4 11.3c.7-3.3 2.9-5.2 6.4-5.6-.4 3.5-2.5 5.4-6.4 5.6ZM16.6 12.7c2.5-.6 4.5.1 5.9 2.2-2.5 1-4.5.3-5.9-2.2ZM9.2 8c.4-2.4 1.7-4 4-4.9.4 2.5-.9 4.2-4 4.9ZM4.8 14.9c-2.4-.1-3.9-1.3-4.3-3.7 2.4 0 3.9 1.2 4.3 3.7Z" fill="currentColor"/></svg>',
  vague: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 20.9c-.2-9.7 4.3-16.6 12-17.3 4.3-.4 7.7 2 8.3 5.5-.9-.7-1.8-.9-2.7-.6.3.7.3 1.4 0 2.1-.6-.8-1.3-1.1-2.2-.9.2.8 0 1.5-.5 2.1-.5-.9-1.2-1.3-2.2-1.1-1.2.3-1.9 1.2-1.9 2.5 0 3.2 3.9 4.7 10.2 4.3v3.4Z" fill="currentColor"/><path d="M4.3 18.4c.2-6 2.7-10.4 7.2-11.9M8.1 18.7c-.7-3.2-.2-6 1.4-8.3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20.8" cy="13.2" r="0.9" fill="currentColor"/><circle cx="17.6" cy="13.9" r="0.8" fill="currentColor"/><path d="M1.9 22.7h20.2" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  jonque: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.6 16.5h20.8c-.8 2.6-2.3 4.3-4.6 5.3H6.4c-2.4-1-4-2.7-4.8-5.3Z" fill="currentColor"/><path d="M11.4 1.6v14.6M18.4 7v9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.3 2.7c2.6 1.6 4 4.9 4.1 10.7l-4.1 1.4ZM10.6 3.3v11.6L3.5 13.6C4 8.4 6.4 5 10.6 3.3ZM19.2 8c1.5 1.1 2.3 3 2.5 6l-2.5.8Z" fill="currentColor"/><path d="M10.6 7 6.2 7.6M10.6 10.7 4.6 10.9M12.3 6.6l2.7.5M12.3 10.3l3.9.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 19h14" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  the: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 10h11.6c1 1.4 1.5 2.9 1.5 4.5 0 2.8-1.5 5-3.9 6.3H8c-2.4-1.3-3.9-3.5-3.9-6.3 0-1.6.5-3.1 1.5-4.5Z" fill="currentColor"/><path d="M7.8 7.6h7.2v1.6H7.8Z" fill="currentColor"/><circle cx="11.4" cy="6.1" r="1.2" fill="currentColor"/><path d="M17.7 13.1c2-.3 2.6-2.3 4.9-3.3l.7 1.3c-1.8 1.3-2.5 4.9-5 5.6Z" fill="currentColor"/><path d="M5.2 9.2C5.4 4.4 7.5 2 11.4 2s6 2.4 6.2 7.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.6 14.6c1.8 1.5 3.7 1.5 5.6 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.4 22.2h8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sake: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 1.8h6.2v1.9h-1v3.2c2.2 1.4 3.5 3.6 3.5 6.5 0 3.6-1.3 6.5-3 8.4H6.1c-1.7-1.9-3-4.8-3-8.4 0-2.9 1.3-5.1 3.5-6.5V3.7h-1Z" fill="currentColor"/><path d="M8.7 11.2c1.9 0 3 1.4 3 3.3s-1.1 3.3-3 3.3-3-1.4-3-3.3 1.1-3.3 3-3.3Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.7 12.7c1 0 1.6.8 1.6 1.8s-.6 1.8-1.6 1.8-1.6-.8-1.6-1.8.6-1.8 1.6-1.8Z" fill="currentColor"/><path d="M15.4 15.4h7.2c0 3-.8 5-2.2 5.7v.8h-2.8v-.8c-1.4-.7-2.2-2.7-2.2-5.7Z" fill="currentColor"/><path d="M19 13.4c-1.1-1.1 1.1-2 0-3.2" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dango: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.9 3.1 3 21" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16.9" cy="7.1" r="3.9" fill="currentColor"/><circle cx="11.7" cy="12.3" r="3.9" fill="currentColor"/><circle cx="6.5" cy="17.5" r="3.9" fill="currentColor"/><path d="M12.9 7.7c.1 1.7 1.5 3.3 3.5 3.5M7.7 12.9c.1 1.7 1.5 3.3 3.5 3.5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.6 5.7c.5-.6 1.2-.8 2-.7M10.4 10.9c.5-.6 1.2-.8 2-.7M5.2 16.1c.5-.6 1.2-.8 2-.7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  onigiri: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6c1.5 0 2.7.8 3.6 2.3l6.2 10.8c1.4 2.6.1 5.3-2.8 5.3H5c-2.9 0-4.2-2.7-2.8-5.3L8.4 4.9C9.3 3.4 10.5 2.6 12 2.6Z" fill="currentColor"/><path d="M7.5 13.3h9v7.7h-9Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.7 14.5h6.6v6.5H8.7Z" fill="currentColor"/><circle cx="10.4" cy="8" r="0.55" style="fill:var(--fp-fond,var(--bg))"/><circle cx="13.3" cy="7.2" r="0.55" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12.5" cy="10.3" r="0.55" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  ramen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11.8h20c0 4.3-2 7.3-5.6 8.7v1.7H7.6v-1.7C4 19.1 2 16.1 2 11.8Z" fill="currentColor"/><path d="M5.2 15.2c1.5 1.1 3 1.1 4.5 0s3-1.1 4.5 0 3 1.1 4.5 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.9 1.7 11.4 10.7M22.6 4.2 14 10.7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.9 10.6V7.9a1.5 1.5 0 0 1 3 0v2.7M7.9 8.3a1.5 1.5 0 0 1 3 0" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  kimono: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.4 2.2h7.2l6.7 3.3-1.7 8.7-4.1-1.1v9.1H7.5v-9.1l-4.1 1.1L1.7 5.5Z" fill="currentColor"/><path d="M9.2 2.2c.5 2.7 2 4.8 4.6 6.7M14.8 2.2c-.3 1.9-1.1 3.5-2.5 5L9 11.5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 13h9M7.5 16.2h9" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 7.4v5.3M16.5 7.4v5.3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.7 16.6v5.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  wagasa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 12.3 18.6 21.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.3 15.8C1.6 9.2 4.7 4 10.7 2.4l.4-1.2 1.2-.3.4 1.1c6-.7 10.4 2.5 11 8.1Z" fill="currentColor"/><path d="M11.2 2.9C7.5 6 5.9 9.9 6.2 14.7M11.9 2.8c-1 3.3-1 6.7.1 10.4M12.5 2.7c3 2 4.9 4.9 5.7 8.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.2 10.7C7 7.2 14.6 5.2 21.4 6.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  geta: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 12)"><path d="M4 4.4c0-1.7 1.1-2.7 3-2.7s3 1 3 2.7v14.2c0 1.7-1.1 2.7-3 2.7s-3-1-3-2.7ZM14 5.8c0-1.7 1.1-2.7 3-2.7s3 1 3 2.7V20c0 1.7-1.1 2.7-3 2.7s-3-1-3-2.7Z" fill="currentColor"/></g><path d="M7 5.7c-1.7.9-2.5 2.7-2.6 5.2M7 5.7c1.7.9 2.5 2.7 2.6 5.2M17 7.1c-1.7.9-2.5 2.7-2.6 5.2M17 7.1c1.7.9 2.5 2.7 2.6 5.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 16h6M14 17.4h6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  calligraphie: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3.8h12.6v18.4H3Z" fill="currentColor"/><path d="M2 1.9h14.6v2.5H2Z" fill="currentColor"/><path d="M9.3 7v10.4M5.7 9.9h7.2M9.1 11c-.7 2.3-1.9 3.9-3.5 5M9.5 11c.7 2.3 1.9 3.9 3.5 5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 5h12.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.2 1.8h2.6v11.6h-2.6Z" fill="currentColor"/><path d="M18.7 14.2h3.6c.4 2.9-.2 5.6-1.8 8-1.6-2.4-2.2-5.1-1.8-8Z" fill="currentColor"/></svg>',
  shamisen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 14.6l5.9-3.2c1-.5 2-.2 2.5.7l1.4 2.6c.9 1.7.6 2.9-.9 3.7l-4.9 2.7c-1.5.8-2.7.5-3.6-1.2l-1.4-2.6c-.5-1-.2-2 1-2.7Z" fill="currentColor"/><path d="M10.8 13 19 4.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.4 2.3 21 4.9M16.9 3.7l1 .9M19.9 6.5l1 .9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.9 17.7 12.5 11.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.3 16.7l1.6 2.5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.7 15.2v5M16.7 15.2l3.3 1.1v3.1" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15.7" cy="20.4" r="1.25" fill="currentColor"/><circle cx="19" cy="19.7" r="1.25" fill="currentColor"/></svg>',
  mahjong: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.2 5.7h9.2c.8 0 1.3.5 1.3 1.3v13.7c0 .8-.5 1.3-1.3 1.3H3.2c-.8 0-1.3-.5-1.3-1.3V7c0-.8.5-1.3 1.3-1.3Z" fill="currentColor"/><path d="M7.8 8.3v11M4.8 10.7h6v3.9h-6Z" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.2 2.6l9.2-1c.8-.1 1.4.4 1.5 1.2l1.1 12.3c.1.8-.4 1.4-1.2 1.5l-6.6.7V7c0-1.5-1-2.7-2.6-2.7h-2.3c0-.9.3-1.6.9-1.7Z" fill="currentColor"/><circle cx="18.3" cy="5.7" r="1.25" style="fill:var(--fp-fond,var(--bg))"/><circle cx="18.7" cy="9.3" r="1.25" style="fill:var(--fp-fond,var(--bg))"/><circle cx="19.1" cy="12.9" r="1.25" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  koi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.7 1.7c3 1.6 4.6 4.2 4.5 7.7l3.5 2.4c-1.5.9-2.9 1-4.3.5-.8 2.7-2.7 4.7-5.7 6 .7 1.8.3 3.3-1.2 4.6-.8-1.3-1.9-2-3.5-2.1-1.4-.1-2.7.3-3.9 1.2.1-2.9 1.7-4.6 4.7-5-.7-1.6-.8-3.2-.4-4.8-1.7-.3-2.9-1.2-3.5-2.8l4.5-.2c1-3.3 2.7-5.8 5.3-7.5Z" fill="currentColor"/><circle cx="12.3" cy="6.3" r="0.7" style="fill:var(--fp-fond,var(--bg))"/><circle cx="15.4" cy="6.9" r="0.7" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.6 9.8c1.7-.5 3.5-.1 5.2 1.2M9.6 13c1.4-.4 2.9 0 4.5 1.1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.9 2.6 9.7 1.8M15.7 2.9l2.2-.5" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  grue: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7.6" cy="3.7" r="1.7" fill="currentColor"/><path d="M6.7 2.6 1.2 4.8 7 5.2Z" fill="currentColor"/><path d="M8.1 4.4c1.5 2.4-3 4.5-.3 7.3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.7 10.7c3.7-2.7 10.2-2.3 16.1 3.3-2.7.1-3.9.9-5.9 2.1-4.2 2.4-9.9.5-10.2-5.4Z" fill="currentColor"/><path d="M11 11.6c2.2 2.2 4.7 2.9 7.6 2.3M12.7 10.9c1.7 1 3.5 1.4 5.5 1.3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.8 16.7v5.5H9.9M14.3 16.5l2.3 2.2-2.5 1.9" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tortue: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.3c4.2 0 6.9 3 6.9 7s-2.7 7.4-6.9 7.4-6.9-3.4-6.9-7.4 2.7-7 6.9-7Z" fill="currentColor"/><path d="M12 1.3c1.5 0 2.4 1 2.4 2.3 0 .6-.2 1-.5 1.4h-3.8c-.3-.4-.5-.8-.5-1.4 0-1.3.9-2.3 2.4-2.3ZM5.9 6.5C4.2 5 2.7 4.8 1.4 6c.3 2 1.5 3.2 3.4 3.6ZM18.1 6.5c1.7-1.5 3.2-1.7 4.5-.5-.3 2-1.5 3.2-3.4 3.6ZM5.4 16.7c-1.6.6-2.4 1.8-2.3 3.6 1.8.4 3.2-.1 4.1-1.5ZM18.6 16.7c1.6.6 2.4 1.8 2.3 3.6-1.8.4-3.2-.1-4.1-1.5ZM11.1 20.2h1.8L12 22.6Z" fill="currentColor"/><path d="M12 8.7l2.9 1.7v3.6L12 15.7 9.1 14v-3.6ZM12 8.7V5.3M14.9 10.4l3.2-1.8M14.9 14l3 2.2M12 15.7v4M9.1 14l-3 2.2M9.1 10.4 5.9 8.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  namazu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2c5.6 0 9.3 3.3 9.3 8 0 5.3-3.9 9.4-9.3 9.4s-9.3-4.1-9.3-9.4c0-4.7 3.7-8 9.3-8Z" fill="currentColor"/><path d="M5.6 14c4 2.7 8.8 2.7 12.8 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="9.3" r="1.45" style="fill:var(--fp-fond,var(--bg))"/><circle cx="16" cy="9.3" r="1.45" style="fill:var(--fp-fond,var(--bg))"/><circle cx="8.4" cy="9" r="0.5" fill="currentColor"/><circle cx="16.4" cy="9" r="0.5" fill="currentColor"/><path d="M4.2 13.2C2.5 13.9 1.7 15.5 1.8 18M19.8 13.2c1.7.7 2.5 2.3 2.4 4.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.2 12.7c-2.2.9-3 2.7-2.7 5.5M19.8 12.7c2.2.9 3 2.7 2.7 5.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="11" cy="12" r="0.45" style="fill:var(--fp-fond,var(--bg))"/><circle cx="13" cy="12" r="0.45" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.3 2.7 7 1.3M15.7 2.7 17 1.3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  artifice: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 12)"><path d="M12 8.3V5.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="2.7" r="1.15" fill="currentColor"/></g><g transform="rotate(45 12 12)"><path d="M12 8.3V5.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="2.7" r="1.15" fill="currentColor"/></g><g transform="rotate(90 12 12)"><path d="M12 8.3V5.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="2.7" r="1.15" fill="currentColor"/></g><g transform="rotate(135 12 12)"><path d="M12 8.3V5.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="2.7" r="1.15" fill="currentColor"/></g><g transform="rotate(180 12 12)"><path d="M12 8.3V5.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="2.7" r="1.15" fill="currentColor"/></g><g transform="rotate(225 12 12)"><path d="M12 8.3V5.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="2.7" r="1.15" fill="currentColor"/></g><g transform="rotate(270 12 12)"><path d="M12 8.3V5.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="2.7" r="1.15" fill="currentColor"/></g><g transform="rotate(315 12 12)"><path d="M12 8.3V5.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="2.7" r="1.15" fill="currentColor"/></g><g transform="rotate(22.5 12 12)"><path d="M12 7.8V6.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(67.5 12 12)"><path d="M12 7.8V6.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(112.5 12 12)"><path d="M12 7.8V6.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(157.5 12 12)"><path d="M12 7.8V6.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(202.5 12 12)"><path d="M12 7.8V6.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(247.5 12 12)"><path d="M12 7.8V6.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(292.5 12 12)"><path d="M12 7.8V6.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(337.5 12 12)"><path d="M12 7.8V6.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="12" cy="12" r="1.7" fill="currentColor"/></svg>',
  // Sushis, geisha, samouraï, armes du faucheur et du rôdeur vipère
  sushi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22.3 1.3 11.7 7.300M22.9 4.7 14 8.1" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M1.5 14.300C1.7 10 5.9 7.3 12 7.300s10.3 2.7 10.5 7c0 1.3-.9 2-2.2 1.7-5.5-1.3-11.1-1.3-16.6 0-1.3.3-2.2-.4-2.2-1.700Z" fill="currentColor"/><path d="M5.3 9.9 3.9 13.500M7.9 8.9 7 13M18.7 9.900l1.4 3.600M16.1 8.900l.9 4.1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.6 17.100c5.6-1.3 11.2-1.3 16.8 0 1.2.5 1.3 5.1-1.2 5.100H4.800c-2.5 0-2.4-4.6-1.2-5.100Z" fill="currentColor"/><path d="M9 6.500h6v16.200H9Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.1 7.400c1.3-.2 2.5-.2 3.8 0v14.800h-3.800Z" fill="currentColor"/></svg>',
  geisha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.200c1.7 0 2.9.8 3.2 2.1 2.9.5 4.7 2.6 4.7 5.4 0 2.3-1.1 4-2.9 4.800H7c-1.8-.8-2.9-2.5-2.9-4.8 0-2.8 1.8-4.9 4.7-5.4.3-1.3 1.5-2.1 3.2-2.100Z" fill="currentColor"/><path d="M12 6.300c2.7 0 4.3 1.8 4.3 4.5 0 3-1.9 5.3-4.3 5.300s-4.3-2.3-4.3-5.300c0-2.7 1.6-4.5 4.3-4.500Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.3 10.700c.5.5 1.2.5 1.7 0M13 10.700c.5.5 1.2.5 1.7 0" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 13.200c.4-.3.7-.3 1-.1.3-.2.6-.2 1 .1-.3.7-.6.9-1 .9s-.7-.2-1-.9Z" fill="currentColor"/><path d="M8.9 3.700c2 .9 4.2.9 6.2 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 16.200h4l7.6 3.300c.6 1 .9 2 .9 3.300h-21c0-1.3.3-2.3.9-3.300Z" fill="currentColor"/><path d="M9.6 16.4 12 20.200l2.4-3.800Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.4 17.3 12.9 23M15.6 17.300l-3 4.3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.4 4.6 21.6 2.200M20.3 8.200v3.5" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18.6" cy="5.6" r="1.9" style="fill:var(--fp-fond,var(--bg))"/><circle cx="18.6" cy="5.6" r="1.3" fill="currentColor"/><circle cx="20.3" cy="12.7" r=".9" fill="currentColor"/></svg>',
  samourai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 6.700C6.6 6 4.3 4 3.7 1.300M13.7 6.700C17.4 6 19.7 4 20.3 1.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="5.7" r="1.7" fill="currentColor"/><path d="M12 7.300c4.3 0 7 2.2 7.3 5.700H4.700C5 9.5 7.7 7.3 12 7.300Z" fill="currentColor"/><path d="M12 8.600v3M8.9 9.300l-1 2.700M15.1 9.300l1 2.7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 13.300h16l3 5.3-4.3 1.3-2.2-4.600H7.500l-2.2 4.600L1 18.600Z" fill="currentColor"/><path d="M3.7 16.400l3-.7M20.3 16.400l-3-.7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.3 16.200l2.9 1h1.600l2.9-1c.6 2.7-.2 5-3.7 6.7-3.5-1.7-4.3-4-3.7-6.700Z" fill="currentColor"/><path d="M10.3 20c1.1-.6 2.3-.6 3.4 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  faux: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.7 22.500C17.3 17 13.4 9.9 8.1 3.9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.6 1.300c-4.3.8-7.7 4.5-8.4 10.2-.2 1.7.1 3.2.8 4.500C2.5 10.6 5.3 7.4 10.9 6.500c.9-1.7.4-3.9-1.3-5.200Z" fill="currentColor"/><path d="M3.3 10.600C4.5 7.3 6.5 5.3 9.3 4.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.3 1.500l5.4.6-2.6 1.8 2.4 1.9-4.9.7Z" fill="currentColor"/><path d="M13.9 14.400l2.6-1.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 21.200l2.4-1.2 1 3.300Z" fill="currentColor"/></svg>',
  lamesvipere: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.900 1C5 2.700 2.300 7 3.300 13.400l3.900-.4C6.700 8.800 7.800 5.200 10.900 1Z" fill="currentColor"/><path d="M5.200 11.600c-.3-2.900.5-5.300 2.200-7.400" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.700 8.300 1 7.300l2.100 3.300Z" fill="currentColor"/><path d="M2.300 14.900l6.900-1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.200 15.600 7.200 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7.4" cy="21.4" r="1.5" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M10.900 1C5 2.700 2.300 7 3.300 13.400l3.900-.4C6.700 8.800 7.800 5.200 10.900 1Z" fill="currentColor"/><path d="M5.200 11.600c-.3-2.900.5-5.300 2.200-7.400" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.700 8.300 1 7.300l2.100 3.300Z" fill="currentColor"/><path d="M2.300 14.900l6.900-1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.200 15.600 7.200 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7.4" cy="21.4" r="1.5" fill="currentColor"/></g></svg>',
  // Japon et Chine traditionnels (planche de 100)
  kappa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 22.8c.2-3 2.200-4.600 4.800-5h6c2.600.4 4.600 2 4.800 5Z" fill="currentColor"/><ellipse cx="12" cy="13.6" rx="7.6" ry="7.2" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="12" cy="13.6" rx="6.4" ry="6" fill="currentColor"/><path d="M3.800 11.200C3.600 6.800 7.400 4.400 12 4.400s8.400 2.400 8.200 6.800l-2.300-1.700-1 2-2.200-1.900-1.300 2L12 9.700l-1.400 1.900-1.300-2-2.200 1.900-1-2Z" fill="currentColor"/><ellipse cx="12" cy="4.2" rx="5.4" ry="2.2" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="12" cy="3.9" rx="4.4" ry="1.4" fill="currentColor"/><circle cx="9.2" cy="13.2" r="1.1" style="fill:var(--fp-fond,var(--bg))"/><circle cx="14.8" cy="13.2" r="1.1" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="12" cy="16.6" rx="3.8" ry="2.1" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.900 16.300c2-1.500 4.200-1.500 6.200 0-1 2.300-5.200 2.300-6.200 0Z" fill="currentColor"/><path d="M9.800 16.700h4.400" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tanuki: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.2" cy="5.4" r="2.7" fill="currentColor"/><circle cx="6.2" cy="5.4" r="1.1" style="fill:var(--fp-fond,var(--bg))"/><g transform="translate(24 0) scale(-1 1)"><circle cx="6.2" cy="5.4" r="2.7" fill="currentColor"/><circle cx="6.2" cy="5.4" r="1.1" style="fill:var(--fp-fond,var(--bg))"/></g><path d="M12 3.600c4.700 0 7.900 2.800 8.400 6.600l1.600 2.400-2.600.4C18 16.600 15.200 18.200 12 18.200s-6-1.600-7.400-5.200L2 12.600l1.600-2.400C4.100 6.400 7.300 3.600 12 3.600Z" fill="currentColor"/><path d="M11.200 8.200C8.600 7.800 6 9.200 5 12.200c2.600 1.300 5.400.6 6.200-1.400Z" style="fill:var(--fp-fond,var(--bg))"/><circle cx="8.8" cy="10.5" r="1" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M11.200 8.200C8.600 7.800 6 9.200 5 12.200c2.600 1.300 5.400.6 6.200-1.400Z" style="fill:var(--fp-fond,var(--bg))"/><circle cx="8.8" cy="10.5" r="1" fill="currentColor"/></g><ellipse cx="12" cy="13.2" rx="1.5" ry="1" fill="currentColor"/><path d="M12 14.200v1.200c-.8.9-1.700.9-2.500.3M12 15.400c.8.9 1.700.9 2.500.3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 19.200c3.200 1.200 6.800 1.200 10 0 1.500.7 2.500 1.900 2.700 3.600H4.300c.2-1.700 1.200-2.900 2.700-3.600Z" fill="currentColor"/></svg>',
  dragon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.600 20.300c4 2.300 8.600 1.300 8.700-1.900.1-3.300 7.200-2.900 7.500-7.800.2-3.400-3.200-5.200-8.300-4.500" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.300 18.700 1 16.900l1.500 3-1.700 1.900 4.700.7ZM15.900 4.900l1.900-3 1 3.900ZM19.800 7.300l3.200-1.600-.9 3.900ZM21.700 12.300l2 2.200-3.500.6ZM15.500 17.700l1.500 3-3.600.2Z" fill="currentColor"/><path d="M14.500 4.200C11.700 3 9.300 3.300 7.700 4.700L2.900 6.200c-1.200.5-1.300 1.700-.5 2.500l4.300.5-3.300 1.300c.6 1.600 2.200 2.200 4.300 1.800 3-.5 5.300-1.700 6.800-3.800Z" fill="currentColor"/><circle cx="8.7" cy="6.5" r="0.9" style="fill:var(--fp-fond,var(--bg))"/><path d="M11.600 5.700c.9 1.100 1 2.300.4 3.600" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.600 3.500C9.700 1.900 11 1 13.200.9M3 5.700C1.500 4.800 1 3.300 1.600 1.500" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.800 13.700l-1.600 2.600M10.800 13.200l-.4 2.800" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.500 8.100c1.600.2 2.500 1 2.500 2.300M13 21c1.200-.6 1.800-1.500 1.900-2.700" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  phenix: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.200c1 .9 1.500 1.700 1.500 2.500l1.700.8-1.700.7c0 1.200.3 2 .9 2.700C17 7.200 20.300 5 22.800 2.400c.2 5.300-2.400 9.600-7.400 11.200l-1.300 1.200h-4.200l-1.300-1.200C3.600 12 1 7.700 1.200 2.400 3.700 5 7 7.200 9.600 7.900c.6-.7.9-1.600.9-2.900 0-1.400.5-2.700 1.500-3.800Z" fill="currentColor"/><path d="M3.500 6.700c1.400 2.300 3.300 3.900 5.600 4.800M5 10.400c1.100 1 2.300 1.600 3.600 2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M3.500 6.700c1.400 2.300 3.300 3.900 5.600 4.800M5 10.400c1.100 1 2.300 1.600 3.600 2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M12 14.500v7.400M10.600 14.800c-.3 3-1.600 5.100-4 6.300M13.400 14.800c.3 3 1.600 5.100 4 6.300" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="21.7" r="1.3" fill="currentColor"/><circle cx="6.2" cy="21.3" r="1.3" fill="currentColor"/><circle cx="17.8" cy="21.3" r="1.3" fill="currentColor"/></svg>',
  qilin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.200 3.200C6.200 5.600 6.300 7.500 7.500 9l-4.700 4.600c-.8 1-.7 2.300.3 3.200 1.100.9 2.500.8 3.700 0l2.600-1.200c-.2 2.700-1.300 5-3.400 7.200h12.200c2.500-4.700 2.800-9 .8-13C17.600 7 15 5.500 11.300 5.400L10.900 1l-1.900 4Z" fill="currentColor"/><path d="M10.600 5.700C10.800 3.500 12.500 2 15.700 1.300M13 3.100l.7-1.800" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.6" cy="9.9" r="1" style="fill:var(--fp-fond,var(--bg))"/><path d="M4.800 15c.6-.1 1.100-.4 1.500-.9" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 7.300c2 1.200 3.200 2.900 3.600 5.100M13 10.300c1.800 1.300 2.600 3.200 2.500 5.600M12.500 14c.9 1.700 1 3.900.2 6.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.200 6.800l3 .2-1.900 2.200 2.600 1.300-2.200 1.600 2 2.200-2.600.7.700 3.100-1.900-.8c.9-3.700.9-7.200.3-10.500Z" fill="currentColor"/></svg>',
  gashadokuro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.200c5 0 8.600 3.300 8.600 8 0 2.500-1 4.500-2.800 5.900l-.5 2.700H6.700l-.5-2.700C4.400 13.700 3.400 11.700 3.400 9.200c0-4.700 3.600-8 8.600-8Z" fill="currentColor"/><ellipse cx="8.4" cy="9.9" rx="2.4" ry="2.7" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="15.6" cy="9.9" rx="2.4" ry="2.7" style="fill:var(--fp-fond,var(--bg))"/><circle cx="8.7" cy="10.3" r="0.8" fill="currentColor"/><circle cx="15.3" cy="10.3" r="0.8" fill="currentColor"/><path d="M12 12.700l1.300 2.500h-2.600Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M7 18.900h10l-.7 3.300c-2.800.9-5.800.9-8.600 0Z" fill="currentColor"/><path d="M9.200 16v6.500M12 16.400v6.500M14.800 16v6.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.700 1.400l-1.200 2.300 1.600 1.200-.7 1.600" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  kodama: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.600 1.300c4.300-.2 7.600 2.500 7.700 6.300.1 3.900-2.700 6.300-7 6.400-4.500.1-7.500-2-7.600-6C4.600 4.200 7.500 1.500 11.600 1.300Z" fill="currentColor"/><circle cx="8.7" cy="7.3" r="1.4" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="15" cy="8" rx="1.7" ry="2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="11.7" cy="11.2" r="1" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.600 14.900c1.700.3 3.300.3 4.900 0 1.700 1.900 2.400 4.500 2.100 7.900h-2.700l-.8-2.500h-2.200l-.8 2.500H7.400c-.3-3.400.4-6 2.200-7.900Z" fill="currentColor"/><path d="M8.200 17.200 5 19.600M15.800 17.200l3.300-2.200" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  rokurokubi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 20.500c-5.300-2.800-4.300-7.700.5-8.400 5.400-.8 8.600-.6 9.200-4.100" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.300 1c3.300-.1 5.500 2 5.500 5 0 3.200-2 5.300-4.800 5.300-3 0-5.200-2-5.200-5.200 0-2.800 1.800-5 4.500-5.100Z" fill="currentColor"/><path d="M13.800 7.200c1.500-.4 2.600-1.300 3.200-2.700.6 1.400 1.500 2.300 2.900 2.700-.2 1.800-1.300 2.900-3 2.900s-2.900-1.100-3.100-2.900Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M15 7.700h.8M18 7.700h.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.200 7.500h.9M17.700 7.500h.9M16.500 9h.8" fill="none" stroke="currentColor" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16.5" cy="1.5" r="1.2" fill="currentColor"/><path d="M5.400 17.300h5.400l6.300 2.300c.7.900 1 2 1 3.200H1c.1-2.500 1.700-4.700 4.400-5.500Z" fill="currentColor"/><path d="M7 17.700l3 4.900M11 17.900l-2.500 3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  yukionna: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.400c4 0 6.300 2.900 6.300 7.200 0 5 .8 8.900 2.800 14.200H2.900C4.900 17.500 5.700 13.600 5.700 8.600c0-4.300 2.300-7.200 6.300-7.200Z" fill="currentColor"/><path d="M12 4.900c-.8 2.200-2 3.300-3.900 3.700 0 3.700 1.600 6.100 3.900 6.100s3.900-2.400 3.900-6.100c-1.900-.4-3.100-1.500-3.900-3.700Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.500 10.200h1.300M13.200 10.200h1.300M11.500 12.700h1" fill="none" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.400 15.900 12 19.400l2.600-3.500 1.300 6.900H8.100Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.700 18.200 12 21l2.300-2.800.8 4.600H8.900Z" fill="currentColor"/><path d="M20.800 3.200v4M19 4.200l3.500 2M22.500 4.200l-3.500 2M2.900 9.300v3M1.600 10l2.600 1.500M4.200 10 1.600 11.500" fill="none" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  jiangshi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 2.800h7l1.300 3.200H7.200Z" fill="currentColor"/><circle cx="12" cy="1.9" r="1" fill="currentColor"/><rect x="4.6" y="6.6" width="14.8" height="2.1" rx="1" fill="currentColor"/><path d="M6 9.400h12v4.700c0 2.900-2.500 4.700-6 4.700s-6-1.800-6-4.700Z" fill="currentColor"/><circle cx="8.4" cy="12.7" r="1.1" style="fill:var(--fp-fond,var(--bg))"/><circle cx="15.6" cy="12.7" r="1.1" style="fill:var(--fp-fond,var(--bg))"/><rect x="10.1" y="8.8" width="3.8" height="7.7" rx="0" style="fill:var(--fp-fond,var(--bg))"/><rect x="10.7" y="8.8" width="2.6" height="7" rx="0" fill="currentColor"/><path d="M12 10v1.200M11.500 12.400h1M12 13.400v1.200" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.300 17.200h1.200M13.500 17.200h1.200" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.300 19.700c2.400.7 5 .7 7.400 0 2.700.4 4.300 1.300 4.900 3.100H3.400c.6-1.800 2.200-2.700 4.900-3.100Z" fill="currentColor"/></svg>',
  shishi: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 12)"><circle cx="12" cy="3.9" r="2.7" fill="currentColor"/></g><g transform="rotate(40 12 12)"><circle cx="12" cy="3.9" r="2.7" fill="currentColor"/></g><g transform="rotate(80 12 12)"><circle cx="12" cy="3.9" r="2.7" fill="currentColor"/></g><g transform="rotate(120 12 12)"><circle cx="12" cy="3.9" r="2.7" fill="currentColor"/></g><g transform="rotate(160 12 12)"><circle cx="12" cy="3.9" r="2.7" fill="currentColor"/></g><g transform="rotate(200 12 12)"><circle cx="12" cy="3.9" r="2.7" fill="currentColor"/></g><g transform="rotate(240 12 12)"><circle cx="12" cy="3.9" r="2.7" fill="currentColor"/></g><g transform="rotate(280 12 12)"><circle cx="12" cy="3.9" r="2.7" fill="currentColor"/></g><g transform="rotate(320 12 12)"><circle cx="12" cy="3.9" r="2.7" fill="currentColor"/></g><circle cx="12" cy="12" r="7.4" fill="currentColor"/><path d="M4.700 9.800c1.200-.2 1.800.7 1.300 1.700M6.500 17c.9-.7 1.900-.2 1.800.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M4.700 9.800c1.200-.2 1.800.7 1.300 1.700M6.500 17c.9-.7 1.900-.2 1.800.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="9.4" cy="10.3" r="1.5" style="fill:var(--fp-fond,var(--bg))"/><circle cx="9.7" cy="10.6" r="0.7" fill="currentColor"/><path d="M7.200 8.300c1-.8 2.200-.8 3.500 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><circle cx="9.4" cy="10.3" r="1.5" style="fill:var(--fp-fond,var(--bg))"/><circle cx="9.7" cy="10.6" r="0.7" fill="currentColor"/><path d="M7.200 8.300c1-.8 2.200-.8 3.500 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M10 13h4l-1 1.600h-2Z" fill="currentColor"/><path d="M7.900 15c2.700-.9 5.500-.9 8.200 0-.1 2.400-1.700 3.700-4.100 3.700S8 17.400 7.900 15Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.300 14.800h1.400l-.7 1.700ZM13.300 14.800h1.400l-.7 1.700Z" fill="currentColor"/><path d="M10.600 12.300h2.800l-.7 1.400h-1.400Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  hannya: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.400 6.400C6.500 6.100 4.300 4.500 3.700.9 1.600 4.200 2.300 7.900 5.600 9.700Z" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M9.400 6.400C6.500 6.100 4.300 4.500 3.700.9 1.600 4.200 2.300 7.900 5.600 9.700Z" fill="currentColor"/></g><path d="M12 5c4.200 0 6.900 2.200 6.900 6.200 0 2.700-.7 4.700-1.700 6.800-1.100 2.900-2.900 4.800-5.200 4.800s-4.100-1.900-5.200-4.800c-1-2.100-1.700-4.100-1.700-6.800C5.100 7.200 7.800 5 12 5Z" fill="currentColor"/><path d="M10.900 11.900C9.600 10.500 8 9.900 6.400 10.200c.5 1.900 2.300 2.900 4.500 1.700Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.600 8.700C9.300 7.600 8 7.300 6.800 7.900" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M10.900 11.900C9.600 10.500 8 9.900 6.400 10.200c.5 1.900 2.300 2.900 4.500 1.700Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.600 8.700C9.300 7.600 8 7.300 6.800 7.900" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M11.200 13.900c.5.4 1.100.4 1.600 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.600 15.400c2.700.7 6.100.7 8.800 0-.3 3-2 5-4.400 5s-4.100-2-4.400-5Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.800 15.300l1.500.3-.6 2ZM9.900 20l1.300.5.1-1.700Z" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M8.800 15.300l1.500.3-.6 2ZM9.900 20l1.300.5.1-1.700Z" fill="currentColor"/></g></svg>',
  chochinobake: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="1.2" width="8" height="2" rx="0.6" fill="currentColor"/><path d="M7.600 3.900h8.800c2.200 1.500 3.300 3.900 3.300 7.200s-1.100 5.900-3.300 7.500H7.600c-2.200-1.600-3.300-4.200-3.300-7.500s1.100-5.700 3.300-7.200Z" fill="currentColor"/><path d="M5.200 7h4M14.800 7h4M4.400 10h3M16.600 10h3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="12" cy="8.3" rx="3.2" ry="2.5" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="8.5" r="1.4" fill="currentColor"/><path d="M4.400 12.900c5 1.300 10.200 1.300 15.200 0l-.5 2.200c-4.700 1-9.500 1-14.200 0Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10 14.300h4.400v5.800c0 3.500-4.400 3.500-4.400 0Z" fill="currentColor"/><path d="M12.200 15v4.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="7.8" y="18.9" width="1.6" height="1.7" rx="0.3" fill="currentColor"/><rect x="15" y="18.9" width="1.3" height="1.7" rx="0.3" fill="currentColor"/></svg>',
  ittanmomen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 2.600c5.700-2.300 12-1.700 15.700 1.300 3.600 3 3.100 7.300-1.200 9.400-4.100 2-7.600 2.500-7.800 5.200-.1 1.600 1.200 2.800 3.700 4.200-5.200.5-9.200-1.300-9.500-4.900-.3-4.300 4.300-5.900 7.900-7.600 1.800-.9 1.600-2.200-.3-2.900-2.400-.9-5.400-1-8.500-.3Z" fill="currentColor"/><circle cx="13.2" cy="4.9" r="0.8" style="fill:var(--fp-fond,var(--bg))"/><circle cx="16.8" cy="6.9" r="0.8" style="fill:var(--fp-fond,var(--bg))"/><path d="M13.800 7.500c.4.700 1 1 1.900 1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.700 17.300c.6-2.300 2.700-3.400 5.500-4.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.600 13.900l2.400 1.900M4.700 8.700 2.100 11" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ema: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.300 8.500 6.500M12 1.300l3.500 5.200" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 5 22 9.400v11.800H2V9.400Z" fill="currentColor"/><path d="M2.600 11.200 12 7.200l9.400 4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.800 14h5M4.800 16.300h3.800M4.800 18.600h4.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M4.800 14h5M4.800 16.300h3.800M4.800 18.600h4.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="12" cy="9.3" r="0.8" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  omikuji: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.500 5.300h21M1.500 13.300h21" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.3 3.3h3.400l-.5 4 1.600 5.200h-2.500L5 9.3l-1.300 3.200h-2.500l1.600-5.200Z" fill="currentColor"/><path d="M3.6 6.699999999999999h2.800" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.3 3.3h3.400l-.5 4 1.600 5.200h-2.500L12 9.3l-1.300 3.200h-2.500l1.600-5.200Z" fill="currentColor"/><path d="M10.6 6.699999999999999h2.800" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.3 3.3h3.400l-.5 4 1.600 5.200h-2.500L19 9.3l-1.300 3.200h-2.500l1.600-5.200Z" fill="currentColor"/><path d="M17.6 6.699999999999999h2.800" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.8 11.3h3.400l-.5 4 1.600 5.200h-2.500L8.5 17.3l-1.300 3.200h-2.500l1.600-5.200Z" fill="currentColor"/><path d="M7.1 14.700000000000001h2.800" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.8 11.3h3.400l-.5 4 1.600 5.200h-2.500L15.5 17.3l-1.300 3.200h-2.500l1.600-5.200Z" fill="currentColor"/><path d="M14.1 14.700000000000001h2.800" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gohei: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.300v21.400" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.300 3.200v4.600H7.600v4.700H4.900v5.700H1.600l3.600-8.300h2.500L5.200 9.900 7.900 3.200Z" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M10.300 3.200v4.600H7.600v4.700H4.900v5.700H1.600l3.600-8.300h2.500L5.200 9.900 7.900 3.200Z" fill="currentColor"/></g><path d="M10.300 3.200H13.700v2H10.300Z" fill="currentColor"/></svg>',
  shikigami: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c2 0 3.300 1.300 3.300 3.200 0 1.400-.7 2.400-1.700 2.900v1.400h8.900l-1.500 6h-5.200l1.800 8.500h-4.300L12 17.300 10.700 23H6.400l1.800-8.500H3l-1.500-6h8.900V7.100C9.400 6.600 8.700 5.600 8.700 4.200 8.700 2.300 10 1 12 1Z" fill="currentColor"/><circle cx="12" cy="12.3" r="2.1" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="12.3" r="1.1" fill="currentColor"/><path d="M10.800 3.900h.2M13 3.900h.2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  clochetemple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.300 4.700V2.900a1.700 1.700 0 0 1 3.400 0v1.800" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 4c4 0 5.700 2.300 6 6.500l.7 8.200H5.300L6 10.500C6.300 6.300 8 4 12 4Z" fill="currentColor"/><rect x="4.3" y="19.3" width="15.4" height="2.6" rx="1" fill="currentColor"/><path d="M6.200 9.700h11.600M5.700 16.300h12.600M12 4.800v4.400" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="6.8" r="0.4" style="fill:var(--fp-fond,var(--bg))"/><circle cx="9.9" cy="6.3" r="0.4" style="fill:var(--fp-fond,var(--bg))"/><circle cx="9.9" cy="7.9" r="0.4" style="fill:var(--fp-fond,var(--bg))"/><g transform="translate(24 0) scale(-1 1)"><circle cx="8" cy="6.8" r="0.4" style="fill:var(--fp-fond,var(--bg))"/><circle cx="9.9" cy="6.3" r="0.4" style="fill:var(--fp-fond,var(--bg))"/><circle cx="9.9" cy="7.9" r="0.4" style="fill:var(--fp-fond,var(--bg))"/></g><ellipse cx="12" cy="13" rx="1.7" ry="1.7" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="13" r="0.8" fill="currentColor"/></svg>',
  mokugyo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.800 7.600c5.200 0 8.700 3 8.700 7.200 0 4.300-3.800 7-9.300 7s-9.200-2.500-9.200-6.500c0-4.400 4.200-7.700 9.800-7.700Z" fill="currentColor"/><path d="M4 14.900c4.300-1 9-.9 14.200.3l-.2 1.800c-5-1.100-9.600-1.200-13.900-.2Z" style="fill:var(--fp-fond,var(--bg))"/><circle cx="18.2" cy="16.1" r="1.3" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.300 11.300c1.600-1.200 3.500-1.500 5.500-1M16.300 11c1 .5 1.700 1.200 2.100 2.100" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.300 1.700 8.700 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="10.2" cy="5.7" rx="2.4" ry="1.7" fill="currentColor"/></svg>',
  toro: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="2" r="1.3" fill="currentColor"/><path d="M12 3.300c2.300 2.200 5.300 3.500 9.300 4v2H2.700v-2c4-.5 7-1.800 9.300-4ZM5.800 10h12.400v4.700H5.800ZM4.300 15.400h15.400l-1.700 2H6ZM9.800 18h4.400v2.200H9.800ZM6.300 20.700h11.400l1 2.100H5.300Z" fill="currentColor"/><rect x="9.7" y="10.7" width="4.6" height="3.4" rx="0.4" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 11.200c.9.9 1.300 1.500 1.300 2 0 .7-.6 1.100-1.300 1.100s-1.300-.4-1.300-1.100c0-.5.4-1.100 1.300-2Z" fill="currentColor"/></svg>',
  jizo: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6.3" r="4.9" fill="currentColor"/><ellipse cx="6.9" cy="6.7" rx="0.8" ry="1.5" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><ellipse cx="6.9" cy="6.7" rx="0.8" ry="1.5" fill="currentColor"/></g><path d="M9 6.300c.6.6 1.300.6 1.900 0M13.100 6.300c.6.6 1.300.6 1.900 0M11 8.700c.6.500 1.400.5 2 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="3.7" r="0.5" style="fill:var(--fp-fond,var(--bg))"/><path d="M6.800 10.700c3.300 2 7.100 2 10.400 0l.9 2.700c-4 1.700-8.200 1.700-12.200 0Z" fill="currentColor"/><path d="M5.500 14.300c4.300 1.600 8.700 1.600 13 0 1.200 2.600 1.600 5.400 1.300 8.500H4.200c-.3-3.100.1-5.900 1.300-8.500Z" fill="currentColor"/><path d="M12 16.900c1 .9 1.500 1.700 1.500 2.600 0 1-.6 1.600-1.500 1.600s-1.500-.6-1.500-1.600c0-.9.5-1.700 1.500-2.600Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  bouddha: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="1.9" r="1.3" fill="currentColor"/><circle cx="12" cy="5.6" r="3.4" fill="currentColor"/><path d="M8.700 9.700h6.600c2.200.7 3.500 2.700 3.700 5.300.1 1.300-.5 2.200-1.500 2.900h-11c-1-.7-1.600-1.600-1.500-2.900.2-2.600 1.500-4.600 3.700-5.300Z" fill="currentColor"/><path d="M12 16.400c4 0 7.300.9 9.500 2.700 1 .9.500 1.900-1 1.900h-17c-1.500 0-2-1-1-1.900 2.200-1.800 5.500-2.700 9.500-2.700Z" fill="currentColor"/><path d="M9.900 10c.4 2.300 2.300 4 5.500 4.500M7.900 16.600c2.600-1.500 5.600-1.500 8.200 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.300 5.700h1M12.700 5.700h1M11.600 7.300h.8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="3.7" y="21.6" width="16.6" height="1.4" rx="0.6" fill="currentColor"/></svg>',
  encensoir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.300 5.700c-1.500-1.600 1.300-2.600 0-4.300M14.500 6c-1.900-1.900 1.600-3 0-4.900" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="5" y="7.6" width="14" height="2.2" rx="0.6" fill="currentColor"/><path d="M6 10.500h12c1 1.200 1.500 2.500 1.500 3.900 0 2.800-2.300 4.300-7.500 4.300s-7.500-1.500-7.500-4.300c0-1.400.5-2.700 1.500-3.900Z" fill="currentColor"/><path d="M4.700 12.300H2V7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.300 18l3 1.100-1.500 3.700H6Z" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M4.700 12.300H2V7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.300 18l3 1.100-1.500 3.700H6Z" fill="currentColor"/></g><path d="M10.900 19.300h2.200l-.3 3.500h-1.600Z" fill="currentColor"/><path d="M7.700 14.500h1.600v-1.700H7.100M16.300 14.500h-1.600v-1.700h2.200M12 12.600v3.700" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lanterneceleste: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.200c4.700 0 7.700 2.800 7.700 7.200 0 3.800-1.700 6.200-2.700 10H7c-1-3.800-2.700-6.200-2.700-10 0-4.400 3-7.200 7.700-7.200Z" fill="currentColor"/><path d="M9.200 2.200C7.500 7.300 7.800 12.700 9.300 17.800M14.800 2.200c1.700 5.100 1.400 10.500-.1 15.600" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 10.400c1.900 1.900 2.700 3.300 2.700 4.700s-1.100 2.500-2.700 2.500-2.700-1.100-2.700-2.500 .8-2.800 2.700-4.700Z" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="15.7" r="1.2" fill="currentColor"/><path d="M8 19.300v1.600h8v-1.600" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="3" cy="20.3" r="0.8" fill="currentColor"/><circle cx="21" cy="18" r="0.9" fill="currentColor"/><circle cx="21.3" cy="2.7" r="0.6" fill="currentColor"/></svg>',
  hokora: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.800 5.300 8.500 1.200" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M12.800 5.300 8.500 1.200" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M12 3.300c2.700 3 6 4.900 10.300 5.700v2.200H1.700V9C6 8.200 9.300 6.300 12 3.300Z" fill="currentColor"/><path d="M5 12h14v7.500H5Z" fill="currentColor"/><rect x="8.7" y="13.2" width="6.6" height="6.3" rx="0" style="fill:var(--fp-fond,var(--bg))"/><path d="M7 12.700v6M17 12.700v6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.700 14c2.200 1.400 4.400 1.400 6.600 0M12 15v4.500" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><rect x="3.5" y="20.2" width="17" height="1.2" rx="0" fill="currentColor"/><rect x="1.9" y="21.8" width="20.2" height="1.2" rx="0" fill="currentColor"/></svg>',
  bagua: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 12)"><rect x="8.6" y="0.9" width="6.8" height="1.3" rx="0.3" fill="currentColor"/></g><g transform="rotate(45 12 12)"><rect x="8.6" y="0.9" width="6.8" height="1.3" rx="0.3" fill="currentColor"/></g><g transform="rotate(90 12 12)"><rect x="8.6" y="0.9" width="6.8" height="1.3" rx="0.3" fill="currentColor"/></g><g transform="rotate(135 12 12)"><rect x="8.6" y="0.9" width="6.8" height="1.3" rx="0.3" fill="currentColor"/></g><g transform="rotate(180 12 12)"><rect x="8.6" y="0.9" width="6.8" height="1.3" rx="0.3" fill="currentColor"/></g><g transform="rotate(225 12 12)"><rect x="8.6" y="0.9" width="6.8" height="1.3" rx="0.3" fill="currentColor"/></g><g transform="rotate(270 12 12)"><rect x="8.6" y="0.9" width="6.8" height="1.3" rx="0.3" fill="currentColor"/></g><g transform="rotate(315 12 12)"><rect x="8.6" y="0.9" width="6.8" height="1.3" rx="0.3" fill="currentColor"/></g><g transform="rotate(0 12 12)"><rect x="9.2" y="2.9" width="2.3" height="1.2" rx="0.2" fill="currentColor"/><rect x="12.5" y="2.9" width="2.3" height="1.2" rx="0.2" fill="currentColor"/></g><g transform="rotate(45 12 12)"><rect x="9.2" y="2.9" width="5.6" height="1.2" rx="0.2" fill="currentColor"/></g><g transform="rotate(90 12 12)"><rect x="9.2" y="2.9" width="2.3" height="1.2" rx="0.2" fill="currentColor"/><rect x="12.5" y="2.9" width="2.3" height="1.2" rx="0.2" fill="currentColor"/></g><g transform="rotate(135 12 12)"><rect x="9.2" y="2.9" width="5.6" height="1.2" rx="0.2" fill="currentColor"/></g><g transform="rotate(180 12 12)"><rect x="9.2" y="2.9" width="2.3" height="1.2" rx="0.2" fill="currentColor"/><rect x="12.5" y="2.9" width="2.3" height="1.2" rx="0.2" fill="currentColor"/></g><g transform="rotate(225 12 12)"><rect x="9.2" y="2.9" width="5.6" height="1.2" rx="0.2" fill="currentColor"/></g><g transform="rotate(270 12 12)"><rect x="9.2" y="2.9" width="2.3" height="1.2" rx="0.2" fill="currentColor"/><rect x="12.5" y="2.9" width="2.3" height="1.2" rx="0.2" fill="currentColor"/></g><g transform="rotate(315 12 12)"><rect x="9.2" y="2.9" width="5.6" height="1.2" rx="0.2" fill="currentColor"/></g><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M12 7a5 5 0 0 1 0 10 2.500 2.500 0 0 1 0-5 2.500 2.500 0 0 0 0-5Z" fill="currentColor"/><circle cx="12" cy="14.5" r="0.8" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="9.5" r="0.8" fill="currentColor"/></svg>',
  ninja: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.700c5.300 0 8.300 3.500 8.300 8.500 0 5.200-3.300 8.300-8.300 8.300s-8.300-3.100-8.300-8.300c0-5 3-8.500 8.300-8.500Z" fill="currentColor"/><path d="M5.700 8.900c4.200-1.100 8.400-1.100 12.600 0 .3 1.400.1 2.700-.5 3.900-3.900-1.200-7.700-1.200-11.600 0-.6-1.200-.8-2.500-.5-3.900Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M7 9.900l3.900 1c-.6 1-3 1.200-3.900-1Z" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M7 9.900l3.900 1c-.6 1-3 1.200-3.900-1Z" fill="currentColor"/></g><path d="M4.300 7.200c5-1.500 10.400-1.500 15.400 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.700 5.700l3.600-2.400-.6 3.300 1 2.300-3.700-.7Z" fill="currentColor"/><path d="M7 19c3.200 1.300 6.800 1.300 10 0 1.900.6 3.100 1.900 3.400 3.800H3.600C3.900 20.900 5.100 19.600 7 19Z" fill="currentColor"/></svg>',
  ronin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.300c.8 0 5.700 3.900 10.800 8.500.6.600.3 1.500-.7 1.500H1.900c-1 0-1.300-.9-.7-1.500C6.300 5.200 11.200 1.300 12 1.300Z" fill="currentColor"/><path d="M12 2.700 7.600 10.400M12 2.700l4.400 7.700M12 3v7.400" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.300 12h9.400c.1 3.300-1.600 5.300-4.700 5.300S7.200 15.300 7.300 12Z" fill="currentColor"/><path d="M10 14.700h4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 17.300l4 3.600 4-3.600c3 .6 4.900 2.300 5.300 5.500H2.700c.4-3.200 2.300-4.900 5.300-5.500Z" fill="currentColor"/><path d="M17.700 21.300 23 13.700" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  miko: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.200c3.300 0 5.300 2.200 5.300 5.300 0 2.300.3 4.700 1.200 8.300h-13c.9-3.600 1.200-6 1.200-8.300 0-3.100 2-5.300 5.300-5.300Z" fill="currentColor"/><path d="M8.500 5.700c2.300-.2 4.700-.2 7 0 .3 3.200-1.100 5.200-3.500 5.200S8.200 8.900 8.500 5.700Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.900 7.700h1M13.100 7.700h1M11.500 9.300h1" fill="none" stroke="currentColor" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 4.200 3.700 2.500v4Z" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M7 4.200 3.700 2.500v4Z" fill="currentColor"/></g><path d="M9.500 11.900h5L12 15.700Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.300 11.900h3.400L12 14.300Z" fill="currentColor"/><path d="M6 15.600h12l2.700 7.200H3.300Z" fill="currentColor"/><path d="M9.300 16.500l-1.300 6M12 16.500v6M14.700 16.500l1.300 6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.800 11.300 1.500 17l3 1.300 2.300-3.700Z" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M5.800 11.300 1.500 17l3 1.300 2.300-3.700Z" fill="currentColor"/></g></svg>',
  bonze: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.300c3.500 0 5.500 2.300 5.500 5.700 0 3.700-2.200 6.200-5.500 6.200S6.500 10.700 6.500 7c0-3.400 2-5.700 5.500-5.700Z" fill="currentColor"/><circle cx="10.2" cy="3.9" r="0.45" style="fill:var(--fp-fond,var(--bg))"/><circle cx="10.2" cy="5.3" r="0.45" style="fill:var(--fp-fond,var(--bg))"/><g transform="translate(24 0) scale(-1 1)"><circle cx="10.2" cy="3.9" r="0.45" style="fill:var(--fp-fond,var(--bg))"/><circle cx="10.2" cy="5.3" r="0.45" style="fill:var(--fp-fond,var(--bg))"/></g><path d="M7.900 7.700c.8.6 1.600.6 2.400 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M7.900 7.700c.8.6 1.600.6 2.400 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M10.900 10.500c.7.5 1.500.5 2.200 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.300 13.700c2.500 1.200 4.900 1.200 7.400 0 3.700 1 5.700 4 6 9.100H2.300c.3-5.100 2.300-8.100 6-9.100Z" fill="currentColor"/><path d="M8.300 14.300 18.700 22.700M5.500 16.500l7.700 6.200" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.400 22.800c-.4-2.400.1-4.400 1.600-6.200 1.500 1.800 2 3.800 1.600 6.200Z" fill="currentColor"/><path d="M10 22.800c-.4-2.600.2-4.800 2-6.700 1.800 1.900 2.400 4.100 2 6.700" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mandarin: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="-1" y="5.7" width="7.4" height="1.7" rx="0.8" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><rect x="-1" y="5.7" width="7.4" height="1.7" rx="0.8" fill="currentColor"/></g><path d="M8.300 1.500h7.400l1 6.300H7.300Z" fill="currentColor"/><rect x="6.7" y="4.9" width="10.6" height="3.3" rx="0.5" fill="currentColor"/><path d="M7.200 4.900h9.600" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.500 8.900h9c.3 4-1.400 6.300-4.500 6.300S7.200 12.900 7.500 8.900Z" fill="currentColor"/><path d="M9.400 10.500h1.300M13.300 10.500h1.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.900 12.300c-1 .1-1.700.6-1.900 1.500M12.100 12.300c1 .1 1.700.6 1.900 1.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.700 15.600 12 18.500l3.300-2.900c3.300.7 5.300 2.900 5.700 7.200H3c.4-4.300 2.400-6.500 5.700-7.200Z" fill="currentColor"/><path d="M12 18.500v4.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.500 14.700h1L12 18Z" fill="currentColor"/></svg>',
  operachine: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.300c5.500 0 8.500 3 8.500 8 0 7-3.500 13.400-8.500 13.400S3.500 16.300 3.500 9.300c0-5 3-8 8.500-8Z" fill="currentColor"/><path d="M12 1.900c.9 2.300.9 4.300 0 6.300-.9-2-.9-4 0-6.300Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M5 6.600c2-2 4.300-1.900 6 .6-2.100-.7-4-.6-6-.6Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M4.700 10.300c2.200-2 4.700-1.800 6.300.6-1.500 2.300-4.900 2-6.300-.6Z" style="fill:var(--fp-fond,var(--bg))"/><circle cx="8.3" cy="10.7" r="0.8" fill="currentColor"/><path d="M5.700 14.200c1.700.1 2.900.9 3.600 2.500M6.900 17.700c1 0 1.700.3 2.300 1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M5 6.600c2-2 4.300-1.900 6 .6-2.100-.7-4-.6-6-.6Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M4.700 10.300c2.200-2 4.700-1.800 6.300.6-1.500 2.300-4.900 2-6.300-.6Z" style="fill:var(--fp-fond,var(--bg))"/><circle cx="8.3" cy="10.7" r="0.8" fill="currentColor"/><path d="M5.700 14.200c1.700.1 2.900.9 3.600 2.500M6.900 17.700c1 0 1.700.3 2.300 1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M11 14.700c.7.500 1.300.5 2 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.900 18.300c1.400-.9 2.800-.9 4.200 0-.9 1.500-3.300 1.500-4.200 0Z" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  maneki: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.200 1.800 9.300 4c1.800-.5 3.600-.5 5.400 0l3.100-2.200.4 5.300c.3 3.700-2.200 6-6.200 6s-6.500-2.300-6.200-6Z" fill="currentColor"/><path d="M8 7.700c.6-.8 1.500-.8 2.200 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M8 7.700c.6-.8 1.500-.8 2.200 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M12 8.900v.8c-.6.7-1.300.6-1.800.1M12 9.700c.6.7 1.300.6 1.800.1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 13.500c2.600 1 5.400 1 8 0 2 1.700 3 4 3 6.700 0 1.700-1 2.600-2.700 2.600H7.700C6 22.800 5 21.900 5 20.200c0-2.700 1-5 3-6.700Z" fill="currentColor"/><path d="M7.700 13.900c2.800 1.200 5.800 1.200 8.600 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="15.5" r="1.1" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="15.5" r="0.6" fill="currentColor"/><ellipse cx="13.5" cy="19.4" rx="2.2" ry="2.7" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="13.5" cy="19.4" rx="1.4" ry="2" fill="currentColor"/><path d="M19 15.700c1.700-2 2.400-4.700 2.200-8 .1-1.700 2.500-1.700 2.500.1.200 4.500-1 8-3.300 10.300Z" fill="currentColor"/><circle cx="22.3" cy="6.7" r="1.6" fill="currentColor"/></svg>',
  daruma: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.300c6.300 0 10.200 4.300 10.200 10.700 0 6.600-4 10.800-10.200 10.800S1.800 18.600 1.800 12C1.800 5.600 5.700 1.300 12 1.300Z" fill="currentColor"/><path d="M12 5.700c4.500-1.600 7.300.6 7.300 4.500 0 4-3 6.200-7.300 6.200s-7.300-2.200-7.300-6.200c0-3.900 2.800-6.100 7.300-4.500Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10.900 8C9.300 6.400 7.300 6.300 6 7.500c1.600-.1 3.100.2 4.900.5Z" fill="currentColor"/><circle cx="8.5" cy="10.3" r="1.6" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M10.900 8C9.300 6.400 7.300 6.300 6 7.500c1.600-.1 3.100.2 4.900.5Z" fill="currentColor"/><circle cx="8.5" cy="10.3" r="1.6" fill="currentColor"/></g><circle cx="15.5" cy="10.3" r="0.9" style="fill:var(--fp-fond,var(--bg))"/><path d="M10 13.300c1.300.6 2.700.6 4 0-.6 1.400-3.400 1.400-4 0Z" fill="currentColor"/><path d="M12 18.300v3M9 18.200l-.8 2.300M15 18.200l.8 2.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  naginata: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 22 14.300 9.700" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 7.900C16.300 3.900 19.200 1.700 22.800 1.200c.3 3.900-2 7.400-6.700 8.800Z" fill="currentColor"/><path d="M16.300 8.500c2.200-1.200 3.700-2.900 4.500-5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.300 8.700l3 3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 13l-1.500 4M10.500 12.500l-4 1.500" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sai: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(32 12 12)"><path d="M12-2.500l1.100 3v13h-2.200v-13Z" fill="currentColor"/><path d="M12 14.300c-3 .2-4.700-1-4.700-3.500 0-1.500-.5-2.700-1.800-3.700" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M12 14.300c-3 .2-4.700-1-4.700-3.500 0-1.500-.5-2.700-1.800-3.700" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="12" cy="14.3" r="1.7" fill="currentColor"/><rect x="11" y="15.5" width="2" height="7.5" rx="0.5" fill="currentColor"/><path d="M11 17.500h2M11 19.300h2M11 21.100h2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="24" r="1.5" fill="currentColor"/></g></svg>',
  nunchaku: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-14 12 12)"><rect x="3.5" y="7.5" width="4" height="14.5" rx="1.6" fill="currentColor"/><path d="M3.700 10.500h3.600M3.700 12.500h3.600" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(14 12 12)"><rect x="16.5" y="7.5" width="4" height="14.5" rx="1.6" fill="currentColor"/><path d="M16.700 10.500h3.600M16.700 12.500h3.600" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M4.500 6.300C5.500 1 18.500 1 19.500 6.300" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.300 2.300l.6 1.600M10.500 1.500l.2 1.700M13.500 1.500l-.2 1.700M16.700 2.300l-.6 1.600" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  kusarigama: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21.500 10.300 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.500 3.300C14.700 1.300 19.300 2.600 22 7.200c-3.900-2-7.800-2-12.500.2Z" fill="currentColor"/><path d="M4 21.500c4.700 1.500 7-1.300 8.200-3.800s4-3.200 6-1.300" fill="none" stroke="currentColor" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.8" cy="21.8" r="1.1" fill="none" stroke="currentColor" stroke-width="0.9"/><circle cx="9.5" cy="20.8" r="1.1" fill="none" stroke="currentColor" stroke-width="0.9"/><circle cx="11.5" cy="18.7" r="1.1" fill="none" stroke="currentColor" stroke-width="0.9"/><circle cx="13.4" cy="16.5" r="1.1" fill="none" stroke="currentColor" stroke-width="0.9"/><circle cx="16" cy="15.6" r="1.1" fill="none" stroke="currentColor" stroke-width="0.9"/><circle cx="19.5" cy="17.3" r="2.3" fill="currentColor"/><path d="M19.500 13.800l.7 1.700h-1.400ZM23 17.300l-1.700.7v-1.400ZM19.500 20.800l-.7-1.700h1.400Z" fill="currentColor"/></svg>',
  jian: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(45 12 12)"><path d="M12 -1.500l1.500 2.300v14.500h-3V.8Z" fill="currentColor"/><path d="M12 2v12" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.300 14.700c1.700 1 2.700.3 4.700.3s3 .7 4.700-.3l-.5 2.700H7.800Z" fill="currentColor"/><rect x="11" y="17.4" width="2" height="4.2" rx="0" fill="currentColor"/><circle cx="12" cy="22.3" r="1.4" fill="currentColor"/><path d="M12 23.700c-1.700 1.300-1.300 2.600 0 3.300" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
  dao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22.300 1.300c-7.200.4-12.600 4.200-14.900 10.900l4.200 4.200C17.600 14 21.900 9 22.300 1.300Z" fill="currentColor"/><path d="M10.700 13.300c4.200-1.900 7.300-4.900 9.200-9" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.900 10.700l7.500 7.500" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.300 15.700 4.300 19.700" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="3.3" cy="20.7" r="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M1.700 17.300c1.300 0 1.300-1 2.300-1M6 22.300c0-1 1-1 1-2.300" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  guandao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 22 12.300 11.700" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.500 10.500c.5-5 4.200-8.700 11.800-9.200-.3 1.700-1 3-2 3.900l1.900.6c-.7 5.200-4 8.300-8.500 8Z" fill="currentColor"/><path d="M13.200 11.700c3.600-.7 6-3 7-6.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 5.900 8.700 4.700l2 3.600Z" fill="currentColor"/><path d="M9.700 11.700l2.700 2.700" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 14.700l-.7 3.700M9.700 14l-3.700.9" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  kanabo: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(45 12 12)"><path d="M9.300-1.500h5.400l1 1.500-1.600 14.700H9.900L8.300 0Z" fill="currentColor"/><path d="M10 1.700v.01M12 1.700v.01M14 1.700v.01M11 4.500v.01M13 4.500v.01M10.300 7.300v.01M12 7.300v.01M13.700 7.300v.01M11 10v.01M13 10v.01" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><rect x="8.7" y="15.2" width="6.6" height="1.5" rx="0.5" fill="currentColor"/><rect x="10.9" y="16.9" width="2.2" height="7" rx="0" fill="currentColor"/><rect x="9.9" y="23.7" width="4.2" height="1.9" rx="0.6" fill="currentColor"/></g></svg>',
  tanegashima: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-20 12 12)"><rect x="6.5" y="9.5" width="17.3" height="1.7" rx="0.5" fill="currentColor"/><path d="M.5 12c2.200-1.700 4.500-2 6.900-1.800l12.600 1.300v1.600H9.700l-2.200.8L4 18.700c-1.700 1.300-3.700.3-4-1.500Z" fill="currentColor"/><path d="M8.700 14c.3 2 2.700 2 3 0" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 9.300 6.700 6.900l2-.7" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="20.7" y="8.3" width="1.3" height="1.3" rx="0" fill="currentColor"/></g><path d="M19.700 2.300c-.9-1 .6-1.500 0-2.300" fill="none" stroke="currentColor" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  armure: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2.500 10 5h4l2-2.500 1.700 3v7H6.300v-7Z" fill="currentColor"/><path d="M5.600 4.500 1.300 6v8h4.300Z" fill="currentColor"/><path d="M1.700 8.600h3.600M1.700 11.200h3.600" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M5.600 4.500 1.300 6v8h4.300Z" fill="currentColor"/><path d="M1.700 8.600h3.600M1.700 11.200h3.600" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M8.300 8h7.400M8.300 10.300h7.400" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 13.300h12v1.500H6Z" fill="currentColor"/><path d="M5.700 15.500h3.700l-.5 6.300H4ZM10.200 15.500h3.600l.5 6.300H9.700ZM14.600 15.500h3.700l1.700 6.300h-4.900Z" fill="currentColor"/><path d="M4 18.700h16" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gunbai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.300C13.700 1.200 15.500.9 17.300 1.300 20.700 2 22.300 4.300 21.700 7c-.3 1.200-.9 2-1.700 2.600.9 1.300 1.200 2.800.8 4.100-.7 2-2.700 2.800-5.300 2.800h-7c-2.600 0-4.600-.8-5.300-2.800-.4-1.300-.1-2.800.8-4.100C3.200 9 2.600 8.200 2.300 7 1.700 4.300 3.300 2 6.700 1.300 8.500.9 10.300 1.200 12 2.300Z" fill="currentColor"/><circle cx="12" cy="9" r="3.3" style="fill:var(--fp-fond,var(--bg))"/><path d="M5 6c.3-1.200 1.200-1.900 2.700-2.200M19 6c-.3-1.200-1.200-1.900-2.700-2.200M4.900 13c.5.9 1.500 1.300 3 1.300M19.100 13c-.5.9-1.500 1.300-3 1.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="10.8" y="16.3" width="2.4" height="6.9" rx="0.9" fill="currentColor"/><path d="M10.800 18.700h2.400M10.800 20.700h2.400" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  furoshiki: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.700c5.300 0 9.300 3 9.300 7.700 0 4-3.300 6.300-9.300 6.300s-9.300-2.300-9.300-6.300C2.700 11.700 6.700 8.700 12 8.700Z" fill="currentColor"/><path d="M11.500 8.200C9.500 3.300 6.300 1.500 2.900 2.200c.3 3.400 3.300 5.900 8 7.300Z" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M11.500 8.200C9.500 3.300 6.300 1.500 2.900 2.200c.3 3.400 3.300 5.900 8 7.300Z" fill="currentColor"/></g><rect x="10" y="6.8" width="4" height="3.7" rx="1.3" style="fill:var(--fp-fond,var(--bg))"/><rect x="10.7" y="7.4" width="2.6" height="2.7" rx="1" fill="currentColor"/><path d="M9.700 11.300c-1.300 2-3 3.300-5.300 4M14.300 11.300c1.300 2 3 3.300 5.300 4" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="15.5" r="0.9" style="fill:var(--fp-fond,var(--bg))"/><circle cx="9" cy="18.7" r="0.9" style="fill:var(--fp-fond,var(--bg))"/><circle cx="15" cy="18.7" r="0.9" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  inro: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="2.7" r="1.9" fill="currentColor"/><circle cx="12" cy="2.7" r="0.7" style="fill:var(--fp-fond,var(--bg))"/><path d="M11.300 4.500 7.700 8.500M12.700 4.500l3.600 4M7 9v11M17 9v11" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><rect x="6.7" y="8.7" width="10.6" height="14" rx="2.3" fill="currentColor"/><path d="M6.700 12.300h10.6M6.700 15.700h10.6M6.700 19.100h10.6" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="14" r="0" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.300 21c1-3.500 2.700-6.300 5.500-8.700M11 17.500c-1-.3-1.500-1-1.600-2M12.700 15c1 .1 1.700-.2 2.200-1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  kanzashi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 22 13.300 10.700M4.700 23 14.700 12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(16.5 7.5) scale(1)"><g transform="rotate(0)"><circle cx="0" cy="-3.5" r="2.4" fill="currentColor"/></g><g transform="rotate(72)"><circle cx="0" cy="-3.5" r="2.4" fill="currentColor"/></g><g transform="rotate(144)"><circle cx="0" cy="-3.5" r="2.4" fill="currentColor"/></g><g transform="rotate(216)"><circle cx="0" cy="-3.5" r="2.4" fill="currentColor"/></g><g transform="rotate(288)"><circle cx="0" cy="-3.5" r="2.4" fill="currentColor"/></g><circle cx="0" cy="0" r="1.7" style="fill:var(--fp-fond,var(--bg))"/><circle cx="0" cy="0" r="0.9" fill="currentColor"/></g><path d="M20.300 12.300v3M17.300 13.500v4.300" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20.3" cy="16.7" r="1" fill="currentColor"/><circle cx="17.3" cy="19.3" r="1" fill="currentColor"/><circle cx="20.3" cy="19.7" r="0" fill="currentColor"/></svg>',
  kiseru: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.300 19.700 18.700 8.700" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 20.700l4.500-3.500M15.500 11.200l3.500-2.700c1-.8 1.300-1 1.300-2.200" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="17.9" y="4.7" width="4.8" height="2.3" rx="0.9" fill="currentColor"/><path d="M20.300 3.300c-1-1 1-1.500 0-2.700M16.300 4c-1.500-1.500.7-2 0-3" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.300 15.700l1.300 1.700M14.800 10l1.300 1.700" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  paravent: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.300 4.500 6.500 2.700v17.600L1.300 22ZM7.300 2.700l4.300 1.800V22l-4.300-1.700ZM12.400 4.500l4.300-1.800v17.600L12.400 22ZM17.500 2.700l5.200 1.800V22l-5.200-1.700Z" fill="currentColor"/><path d="M2.300 14.500c2.300-1.500 3.700-1.700 5-1 2 1 3.300.7 4.700-.7 2.500-2.500 5-2.700 9.700-.7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 17.700l2.300-.6M9 17l1.700.6M14 17.600l1.700-.6M19 17l2.300.7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19.9" cy="7.7" r="1.3" style="fill:var(--fp-fond,var(--bg))"/><path d="M4 8l1.200-.7M4.300 9.700l1-.7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bonsai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18.500h14l-1.500 4.200h-11Z" fill="currentColor"/><rect x="3.7" y="17" width="16.6" height="1.9" rx="0.6" fill="currentColor"/><path d="M12.500 17c-3-3 2.700-4.700-.5-8M12.300 12.700c1.700-.2 3-.9 3.900-2M11.300 13.500C9.700 13.300 8.300 12.700 7.300 11.700" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.700 8.900C6 9 5.500 6 8 5.300 8 2.500 11.300 1 13.500 2.500 16 1.500 18 4 16.700 6c.3 1.500-1 2.900-2.700 2.900Z" fill="currentColor"/><path d="M3.500 12.500C1 12.500 1 9.700 3.200 9.500 4 7.700 6.700 7.900 7.300 9.700c1.700.1 1.700 2.800-.3 2.800ZM16 11.700c-1.700 0-1.700-2.500.2-2.500.7-1.700 3.500-1.700 4 0 2.300.1 2.300 2.500.3 2.500Z" fill="currentColor"/></svg>',
  ikebana: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 17h11l-1.700 5.800H8.200Z" fill="currentColor"/><rect x="5.3" y="15.7" width="13.4" height="1.7" rx="0.6" fill="currentColor"/><path d="M11.700 15.700C11 11 9.500 7.300 5.300 4.300M12.300 15.700C12.700 11.500 14 8.700 17.500 6.500M12 15.700c1.700-2 3.700-2.900 6.300-2.900" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5.3" cy="3.7" r="1.9" fill="currentColor"/><circle cx="8" cy="6.5" r="1.3" fill="currentColor"/><circle cx="6" cy="8.3" r="1" fill="currentColor"/><path d="M18 2.700c.7 1.300 1.500 1.700 3 1.700-.3 1.300 0 2.200 1 3.300-1.500.4-2.200 1-2.500 2.500-1.200-.9-2.200-1-3.500-.4.1-1.400-.3-2.300-1.500-3.100 1.300-.6 1.800-1.500 1.700-2.900Z" fill="currentColor"/><circle cx="18.5" cy="6.6" r="1" style="fill:var(--fp-fond,var(--bg))"/><path d="M17.700 12.300c1.700-1.300 3.500-1.300 5 0-1.700 1.700-3.500 1.600-5 0Z" fill="currentColor"/></svg>',
  furin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1v2.500" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 3.200c4.300 0 7 2.800 7 6.800 0 1.200-.3 2-.7 2.700H5.700C5.300 12 5 11.200 5 10c0-4 2.700-6.800 7-6.800Z" fill="currentColor"/><path d="M8 8c1.300-1.300 2.700-1.300 4 0s2.700 1.300 4 0M7.300 10.700h.01M12 10.700h.01M16.700 10.700h.01" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 13.300v2.700" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><rect x="9.5" y="15.7" width="5" height="7.2" rx="0.4" fill="currentColor"/><path d="M10.900 17.700h2.200M10.900 19.400h2.200M10.900 21.100h2.200" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.500 16c1-.7 1.800-.7 2.700 0M18 18.700c1.300-.8 2.500-.8 3.900 0M3 16c.9-.7 1.700-.7 2.700 0" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  noren: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="2" width="22" height="1.9" rx="0.9" fill="currentColor"/><path d="M2.500 4.500h6v13.700c-2-.7-4-.7-6 0ZM9.100 4.500h5.800v13.700c-2-.7-3.900-.7-5.800 0ZM15.500 4.500h6v13.700c-2-.7-4-.7-6 0Z" fill="currentColor"/><ellipse cx="12" cy="10.7" rx="2" ry="2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="10.7" r="1" fill="currentColor"/><path d="M3.900 14.300c1-.9 2.200.9 3.200 0M16.900 14.300c1-.9 2.200.9 3.200 0M10.400 14.300c1-.9 2.200.9 3.200 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  vaseming: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="1.2" width="6" height="1.6" rx="0.6" fill="currentColor"/><path d="M9.900 3.300h4.200c-.2 2 .3 3.200 2 4.300 2.300 1.500 3.400 3.400 3.400 5.700 0 3.300-2.300 5.500-3.700 8H8.200c-1.400-2.500-3.700-4.700-3.700-8 0-2.300 1.100-4.200 3.400-5.700 1.700-1.100 2.200-2.300 2-4.300Z" fill="currentColor"/><rect x="7.7" y="21.7" width="8.6" height="1.3" rx="0.4" fill="currentColor"/><path d="M7.300 8.900h9.400M6 17.500h12" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.300 14.700c1.700.7 3 .3 3.500-1 .4-1.300-1-2-1.700-1M12.500 14.300c1.300-.3 1.700-1.300 1.500-2.700M14 13c1 0 1.700-.5 2-1.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  boulier: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.900" y="3.900" width="20.200" height="16.200" rx="1.500" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2 9h20" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 4v16M10 4v16M14 4v16M18 4v16" fill="none" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="6" cy="6" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="10" cy="7.5" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="14" cy="6" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="18" cy="7.5" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="6" cy="12" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="10" cy="14" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="14" cy="12" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="18" cy="17.9" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="6" cy="14.2" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="10" cy="16.2" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="14" cy="16.2" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="18" cy="15.7" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="6" cy="17.9" rx="1.7" ry="1" fill="currentColor"/><ellipse cx="14" cy="18.4" rx="1.7" ry="1" fill="currentColor"/></svg>',
  koto: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(1.300 1.300) scale(.89)"><g transform="rotate(-24 12 12)"><path d="M-.500 8.500C3 7 21 7 24.500 8.500c.8 2.300.8 4.700 0 7C21 17 3 17-.500 15.500c-.8-2.300-.8-4.700 0-7Z" fill="currentColor"/><path d="M2 9.900h20M2 12h20M2 14.100h20" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 8.5l1.300 2.600h-2.600Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M6 9.3l.6 1.300h-1.200Z" fill="currentColor"/><path d="M10 10.6l1.300 2.600h-2.600Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M10 11.4l.6 1.300h-1.200Z" fill="currentColor"/><path d="M13.5 8.5l1.300 2.600h-2.600Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M13.5 9.3l.6 1.300h-1.200Z" fill="currentColor"/><path d="M15.5 12.7l1.300 2.600h-2.600Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M15.5 13.5l.6 1.300h-1.200Z" fill="currentColor"/><path d="M8 12.7l1.300 2.600h-2.600Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M8 13.5l.6 1.300h-1.200Z" fill="currentColor"/><path d="M18.5 10.6l1.300 2.600h-2.600Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M18.5 11.4l.6 1.300h-1.200Z" fill="currentColor"/><rect x="1" y="15.5" width="2" height="2.3" rx="0" fill="currentColor"/><rect x="21" y="15.5" width="2" height="2.3" rx="0" fill="currentColor"/></g></g></svg>',
  erhu: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="1" width="1.7" height="16" rx="0" fill="currentColor"/><path d="M8 3.300H5M8 6.300H5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.300 15.300h7c1 0 1.500.6 1.500 1.500v3.700c0 .9-.5 1.500-1.500 1.500h-7c-1 0-1.500-.6-1.500-1.500v-3.700c0-.9.5-1.500 1.500-1.500Z" fill="currentColor"/><circle cx="9.8" cy="18.6" r="2.3" style="fill:var(--fp-fond,var(--bg))"/><circle cx="9.8" cy="18.6" r="1.1" fill="currentColor"/><rect x="4" y="22.3" width="11.5" height="1.2" rx="0.5" fill="currentColor"/><path d="M20.300 3.500C22 10 21 16 15.700 20.500" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.300 3.500 15.700 20.500" fill="none" stroke="currentColor" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.300 2v12.700" fill="none" stroke="currentColor" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  taiko: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 1.500l3.500 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.9" cy="1.1" r="1.3" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M7.500 1.500l3.500 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.9" cy="1.1" r="1.3" fill="currentColor"/></g><path d="M6 7.500h12c2.300 1.300 3.500 3.300 3.500 5.700s-1.200 4.400-3.500 5.700H6c-2.300-1.300-3.500-3.300-3.500-5.700S3.700 8.800 6 7.500Z" fill="currentColor"/><path d="M6.300 7.700c-1.700 3.500-1.700 7.500 0 11M17.700 7.700c1.700 3.500 1.700 7.500 0 11" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="13.2" r="3" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 10.700c1.500 0 2.500 1 2.500 2.500-1 0-1.700.2-2.500 1.300-.3-1.300-1-2-2.200-2 .3-1.200 1.100-1.800 2.200-1.800Z" fill="currentColor"/><path d="M5.500 22.700 9 18.500M18.500 22.700 15 18.500M4 21.500h16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  shakuhachi: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(45 12 12)"><rect x="10" y="-2.5" width="4" height="28" rx="0.9" fill="currentColor"/><path d="M9.500-3h2.500l-2.500 3Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M9.700 4.500h4.600M9.700 12.700h4.600M9.700 20.300h4.600" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="7.3" r="0.8" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="10" r="0.8" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="15" r="0.8" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="17.7" r="0.8" style="fill:var(--fp-fond,var(--bg))"/></g><path d="M4 9.300V4.500l3-.8v4.500" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="3.2" cy="9.3" r="1.1" fill="currentColor"/><circle cx="6.2" cy="8.2" r="1.1" fill="currentColor"/></svg>',
  gong: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 22.500V4M21.500 22.500V4M.900 22.700h3.300M19.800 22.700h3.300" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M1 1.900c7 1.500 15 1.500 22 0l-.7 2.800H1.700Z" fill="currentColor"/><path d="M8 4.500l.9 3M16 4.500l-.9 3" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="13.3" r="7.2" fill="currentColor"/><circle cx="12" cy="13.300" r="5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width=".8"/><circle cx="12" cy="13.3" r="2.3" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="13.3" r="1.3" fill="currentColor"/></svg>',
  pipa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.900 1.500h2.200v6.300c.3 2.700 5.700 5 5.700 9.700 0 3.300-2.700 5.300-6.800 5.300s-6.800-2-6.800-5.300c0-4.700 5.400-7 5.700-9.700Z" fill="currentColor"/><path d="M10.300 2.500H7.700M10.300 5H7.700M13.700 2.500h2.600M13.700 5h2.600" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.200 7.500v11M12.800 7.500v11" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.300 9h3.400M9.700 11h4.600M8.900 13h6.200" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.300 19h5.400" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.300 15.500c-.8.700-.8 1.700 0 2.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M8.300 15.500c-.8.700-.8 1.700 0 2.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
  go: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21" rx="1.8" fill="currentColor"/><path d="M7 2v20M12 2v20M17 2v20M2 7h20M2 12h20M2 17h20" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="7" r="2.2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="12" r="2.2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="17" cy="12" r="2.2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="17" r="2.2" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="7" r="2.7" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="7" r="1.9" fill="currentColor"/><circle cx="7" cy="12" r="2.7" style="fill:var(--fp-fond,var(--bg))"/><circle cx="7" cy="12" r="1.9" fill="currentColor"/><circle cx="17" cy="17" r="2.7" style="fill:var(--fp-fond,var(--bg))"/><circle cx="17" cy="17" r="1.9" fill="currentColor"/></svg>',
  shogi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 1.300l5.700 2.300 2 13.400H1.900L4 3.600Z" fill="currentColor"/><path d="M6.300 6.300h6M6.700 9.700h5.200M5.700 13.300h7.200M9.300 6.300v7" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.300 8.900l5.700 13.700H10.500l1.700-4.500Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M17.300 10.300l3.400 2.300 1.800 9.900H12.100l1.800-9.900Z" fill="currentColor"/><path d="M15.500 14.300h3.600M15.700 17h3.200M15 19.900h4.600M17.300 14.300v5.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  hanafuda: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-13 12 12)"><rect x="2.5" y="3" width="10" height="16.5" rx="1.3" fill="currentColor"/><path d="M3.700 15c3-2.500 5.700-2.500 7.700 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7.5" cy="8.3" r="2.7" style="fill:var(--fp-fond,var(--bg))"/></g><g transform="rotate(12 12 12)"><rect x="10.3" y="3.3" width="12" height="18.5" rx="1.8" style="fill:var(--fp-fond,var(--bg))"/><rect x="11.3" y="4.3" width="10" height="16.5" rx="1.3" fill="currentColor"/><g transform="translate(16.300 10.300) rotate(0)"><circle cx="0" cy="-1.9" r="1.4" style="fill:var(--fp-fond,var(--bg))"/></g><g transform="translate(16.300 10.300) rotate(72)"><circle cx="0" cy="-1.9" r="1.4" style="fill:var(--fp-fond,var(--bg))"/></g><g transform="translate(16.300 10.300) rotate(144)"><circle cx="0" cy="-1.9" r="1.4" style="fill:var(--fp-fond,var(--bg))"/></g><g transform="translate(16.300 10.300) rotate(216)"><circle cx="0" cy="-1.9" r="1.4" style="fill:var(--fp-fond,var(--bg))"/></g><g transform="translate(16.300 10.300) rotate(288)"><circle cx="0" cy="-1.9" r="1.4" style="fill:var(--fp-fond,var(--bg))"/></g><circle cx="16.3" cy="10.3" r="0.8" fill="currentColor"/><path d="M13.300 18.500l3-3.700M16.700 18.500l2.300-2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
  toupie: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="11" y="1" width="2" height="7" rx="0.8" fill="currentColor"/><ellipse cx="12" cy="10.5" rx="10.3" ry="3.9" fill="currentColor"/><path d="M5.300 9.900c2-1.300 11.400-1.300 13.400 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 12.300c3.300 3.300 16.700 3.300 20 0-1 4.300-5 6.500-8.500 7.700L12 23l-1.500-3C7 18.800 3 16.600 2 12.300Z" fill="currentColor"/><path d="M4.700 16.300c4.300 1.500 10.300 1.500 14.600 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 19c.8 1.500 2 2.500 3.500 3M22 19c-.8 1.500-2 2.500-3.500 3" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  kendama: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(35 12 12)"><path d="M12-1.500l1.300 8.500h-2.600Z" fill="currentColor"/><rect x="11" y="6" width="2" height="16.5" rx="0.8" fill="currentColor"/><path d="M5 7.500c2 1.500 2 5 0 6.500 2.300-.3 4.500-1.300 7-1.300s4.700 1 7 1.300c-2-1.500-2-5 0-6.500-2.300.3-4.500 1.300-7 1.300s-4.700-1-7-1.300Z" fill="currentColor"/><path d="M9.300 23.700h5.400L13.300 21h-2.600Z" fill="currentColor"/></g><path d="M14.500 12c3 2.500 4.700 3.500 4.500 5.500" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18.7" cy="19.3" r="3.7" fill="currentColor"/><circle cx="18.7" cy="17" r="0.8" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  cerfvolant: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 1 22 8.500 11.500 15.500 5.500 7Z" fill="currentColor"/><path d="M13.500 1.500 11.600 15M6 7.200l15.500 1.200" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"></g><path d="M11.500 15.500c-3.500 1-1 3.500-4 4s-2.500 2.700-5 2.700" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.500 15.700l-3.300-.5 1.500 3ZM7.700 18.500l-.5 3.300 3-1.500ZM3.500 20.300l-2 2.700 3.300.3Z" fill="currentColor"/></svg>',
  sumo: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="1.9" rx="1.7" ry="1.1" fill="currentColor"/><circle cx="12" cy="5.5" r="3.3" fill="currentColor"/><path d="M10.500 5.300h.9M12.600 5.300h.9M11.300 7h1.400" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.500 8.500c2.300 1.300 4.700 1.300 7 0 3.500.3 5.700 2.300 6.500 5.700l-1.500 3-2.700-.9-1.300-2c.3 1.300.3 2.500 0 3.500H7.500c-.3-1-.3-2.200 0-3.500l-1.300 2-2.700.9-1.500-3c.8-3.400 3-5.400 6.500-5.700Z" fill="currentColor"/><path d="M7 18.500h10c2 .7 3.300 2.200 3.500 4.300h-5.300L12 20.700l-3.200 2.100H3.500c.2-2.100 1.500-3.600 3.500-4.300Z" fill="currentColor"/><path d="M9 12.300c1 .7 2 .7 3 0 1 .7 2 .7 3 0M12 15.300v.3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  taiyaki: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.300 12.500C3 7.500 7 5 11.500 5.300c3 .2 5 1.700 6.700 4.200l4.500-4c.3 2.300-.3 4.300-1.500 6 1.500 1.500 2.300 3.700 2 6.500l-5-3.300c-1.700 3-4.300 4.500-7.500 4.500C6 19.200 2.500 16.700 1.300 12.500Z" fill="currentColor"/><circle cx="5.3" cy="11.5" r="1" style="fill:var(--fp-fond,var(--bg))"/><path d="M8.500 7.500c1.500 2.700 1.500 6.500 0 9.500M11.500 9c1 1 1 2 0 3M11.500 13c1 1 1 2 0 3M14.500 10.700c1 1 1 2 0 3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 13.700c1 .3 1.900.1 2.500-.5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 4.500c1.500-1.500 3-2 5-1.700-.7.7-.7 1.500-.3 2.700Z" fill="currentColor"/></svg>',
  mochi: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4" r="2.5" fill="currentColor"/><path d="M12.300 1.700c1.300-1.500 2.700-1.700 4.300-1-1 1.300-2.300 1.900-4.300 1Z" fill="currentColor"/><path d="M12 7c4 0 6.300 1.300 6.300 3.200S16 13.300 12 13.300s-6.300-1.200-6.300-3.100S8 7 12 7Z" fill="currentColor"/><path d="M12 13.900c6 0 9.300-1 9.500 1.700.2 1.900-3.500 3.300-9.500 3.300s-9.700-1.400-9.500-3.300c.2-2.700 3.500-1.700 9.500-1.700Z" fill="currentColor"/><rect x="2" y="19.5" width="20" height="1.3" rx="0.4" fill="currentColor"/><path d="M6.300 21.400h11.4l1 1.900H5.300Z" fill="currentColor"/></svg>',
  matcha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11.500h14c0 5-2 8.300-4.700 9.500v1.500H6.700V21C4 19.800 2 16.500 2 11.500Z" fill="currentColor"/><ellipse cx="9" cy="10.7" rx="7" ry="1.3" fill="currentColor"/><path d="M3.500 14.500c1.700 1 3 .7 4.300 0s2.700-.7 4.300 0c1 .5 1.700.6 2.500.3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.900 2.500h3.200l.3 6.300h-3.800Z" fill="currentColor"/><path d="M17.500 9.700h4c1 2.200 1.500 4.300 1.300 6.500h-6.600c-.2-2.200.3-4.300 1.300-6.500Z" fill="currentColor"/><path d="M18.500 10.700l-.7 5.300M19.500 10.700V16M20.500 10.700l.7 5.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 7.500C5.700 6 8 5 6.700 3.300M11 7.500C9.700 6 12 5 10.700 3.300" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  baozi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1.300 0 2 .8 2.300 2 4.700 1.300 8.200 4.700 8.200 9.300 0 3.200-3 4.700-10.500 4.700S1.500 17.500 1.500 14.300C1.500 9.700 5 6.300 9.700 5 10 3.800 10.700 3 12 3Z" fill="currentColor"/><path d="M12 5.500v5M9.700 6.300c.2 2-.7 3.700-2.500 4.700M14.300 6.300c-.2 2 .7 3.700 2.500 4.700M7 8.300c-.7 1.200-1.700 2-3 2.500M17 8.300c.7 1.200 1.700 2 3 2.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><rect x="1" y="20" width="22" height="2.5" rx="0.8" fill="currentColor"/><path d="M5 20v2.500M9.700 20v2.500M14.300 20v2.500M19 20v2.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gyoza: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.500 14C2 7.500 6.300 3.300 12 3.300S22 7.500 22.500 14c-1.500 2-3.300 2-4.500.7-1.300 1.700-3 1.700-4.200.1-1.200 1.600-2.700 1.600-3.700 0-1.200 1.600-2.900 1.600-4.100-.1-1.200 1.300-3 1.300-4.500-.7Z" fill="currentColor"/><path d="M6 14c.3-2 1-3.700 2-5M10.100 14c.1-1.700.4-3.300 1-4.700M13.900 14c-.1-1.700-.3-3.300-.7-4.700M18 14c-.3-2-1-3.700-2-5" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 18.500h18c-.7 2.500-3.700 4-9 4s-8.300-1.500-9-4Z" fill="currentColor"/><ellipse cx="12" cy="19.9" rx="5" ry="0.6" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  gateaulune: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(30 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(60 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(90 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(120 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(150 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(180 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(210 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(240 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(270 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(300 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><g transform="rotate(330 12 12)"><circle cx="12" cy="3.3" r="2.3" fill="currentColor"/></g><circle cx="12" cy="12" r="9" fill="currentColor"/><circle cx="12" cy="12" r="7.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width=".8"/><g transform="rotate(0 12 12)"><path d="M12 9.700c-1.300-1-1.300-2.300 0-3.300 1.300 1 1.300 2.300 0 3.300Z" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(60 12 12)"><path d="M12 9.700c-1.300-1-1.300-2.300 0-3.300 1.300 1 1.300 2.300 0 3.300Z" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(120 12 12)"><path d="M12 9.700c-1.300-1-1.300-2.300 0-3.300 1.300 1 1.300 2.300 0 3.300Z" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(180 12 12)"><path d="M12 9.700c-1.300-1-1.300-2.300 0-3.300 1.300 1 1.300 2.300 0 3.300Z" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(240 12 12)"><path d="M12 9.700c-1.300-1-1.300-2.300 0-3.300 1.300 1 1.300 2.300 0 3.300Z" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(300 12 12)"><path d="M12 9.700c-1.300-1-1.300-2.300 0-3.300 1.300 1 1.300 2.300 0 3.300Z" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="12" cy="12" r="1.3" style="fill:var(--fp-fond,var(--bg))"/></svg>',
  bento: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.900" y="4.900" width="20.200" height="16.200" rx="2.200" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M13 5v16M13 13h9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="4.3" y="7.3" width="6.3" height="11.3" rx="1" fill="currentColor"/><circle cx="7.4" cy="13" r="1.7" style="fill:var(--fp-fond,var(--bg))"/><circle cx="7.4" cy="13" r="0.8" fill="currentColor"/><path d="M5.300 9h.01M9.500 9.700h.01M6 17h.01M9.300 16.700h.01" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="16.3" cy="9" rx="1.9" ry="1.6" fill="currentColor"/><ellipse cx="19.3" cy="10.3" rx="1.3" ry="1.3" fill="currentColor"/><path d="M14.700 18.500c0-2.300 1.300-3.500 2.900-3.500s2.900 1.200 2.900 3.500Z" fill="currentColor"/><path d="M17.600 15.300v3M16.300 16v2M18.900 16v2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  baguettes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9.300 22 3.300M3 6.300 22.500 1.300" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.500 11.500h19c-.2 4.700-2.300 7.900-5.700 9.300v1.900H8.200v-1.900C4.800 19.400 2.700 16.200 2.500 11.500Z" fill="currentColor"/><path d="M5.300 14.500c1.300-1.300 2.700-1.300 4 0s2.700 1.300 4 0 2.700-1.300 4 0" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10.700c.3-1.500 2-2.300 3.500-1.700 1-1.300 4-1.300 5 0 1.700-.6 3.200.2 3.500 1.700Z" fill="currentColor"/></svg>',
  kaki: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.300c6 0 10 2.700 10 7.700 0 5.300-4 8.700-10 8.700S2 19.300 2 14c0-5 4-7.700 10-7.700Z" fill="currentColor"/><path d="M12 9.500C9.500 12 7 12 4 10.300 6 8.300 6 6 5.500 4.300h13C18 6 18 8.300 20 10.300c-3 1.700-5.500 1.700-8-.8Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 8.300C9.700 10.300 7.500 10.500 5.500 9.700 7.700 8.500 7.700 6.700 6.700 5c2 0 3.500-.3 4.600-1.300L11 1.300h2l-.3 2.400C13.800 4.700 15.300 5 17.300 5c-1 1.700-1 3.500 1.200 4.700-2 .8-4.200.6-6.500-1.400Z" fill="currentColor"/><path d="M5.300 16.300c.7 1.500 1.700 2.500 3 3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pecheimmortelle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.500 1.500C18 4.500 21.500 8 21.500 12.700c0 4-3.300 6.600-9 6.600s-9-2.600-9-6.600C3.500 8 7 4.500 12.500 1.500Z" fill="currentColor"/><path d="M12.500 3.300c-2.500 4-2.700 9.500-.2 14.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.500 18.300c2.700-3.300 6.500-4 10.500-2.300M12.500 18.300C9.500 15 5.700 14.300 1.500 16" style="fill:var(--fp-fond,var(--bg))"/><path d="M12.300 19.300c2.700-3.700 6.500-5 11.200-3.800M12.300 19.300C9.500 15.600 5.500 14.300.5 15.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.500 20.500c2.200-3.500 5.700-4.700 10.300-3.800-1.700 3.700-5.500 5.200-10.300 3.800ZM11.700 20.500C9.500 17 6 15.800 1.300 16.700c1.700 3.700 5.600 5.200 10.400 3.800Z" fill="currentColor"/><path d="M12 20v3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tempura: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7.500c2 3.300.3 7-3.300 9.700-3.700 2.700-8 4.300-11.700 5.300-1.500.3-2.300-1-1.500-2.200C5 16 7.500 11.300 11.300 8.500c1-1.500 2.700-2.300 4-1.700 1.300-.7 2.900-.3 3.700.7Z" fill="currentColor"/><path d="M7.700 18.300c.7-.7.7-1.700.2-2.500M11.500 16c.8-1 .8-2.300 0-3.500M15.500 13.300c.7-1.300.5-2.500-.5-3.500M10.300 11.700h.01M13.300 9h.01" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.500 6.500C16.500 4.500 17 2.500 18.700.900c1 1 1.300 2.300 1 3.700 1.300-.9 2.500-1 3.900-.4-.7 2-2.500 3-4.600 2.900Z" fill="currentColor"/></svg>',
  pinjapon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 22.500C14.500 18.500 8.500 15 12.500 10.500M11.300 16.500c2 0 4-.7 5.700-2.500M11 13.300C9 13 7.500 12 6.500 10.500" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 7.500C6 5.500 8 4.300 9.700 5 10.300 2.500 15 2 16.300 4.700c2-.3 3.300 1 3 2.800ZM1.300 12.500c-.3-2 1.700-3.300 3.500-2.700C6 7.900 9 8 9.700 10c1.700 0 2.300 1.500 1.500 2.500ZM13 15.300c0-1.700 1.500-2.700 3-2.300 1.300-1.700 4-1.500 4.700.3 1.500 0 2.300 1 2 2Z" fill="currentColor"/><rect x="5" y="21.7" width="12" height="1.3" rx="0.6" fill="currentColor"/></svg>',
  prunier: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 22.500C6 19 8 17.500 9.500 13.500S14 7 21.500 5.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.500 13.700C7.500 11.500 6.500 9.500 6.500 6.500M12.500 9.500C15 11.500 17.500 12.300 20 12.300M6.300 18.700c2.700.3 5 0 7.200-1.200" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(6.3 4.7) rotate(0) scale(0.95)"><g transform="rotate(0)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(72)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(144)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(216)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(288)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><circle cx="0" cy="0" r="1.7" fill="currentColor"/><circle cx="0" cy="0" r="1" style="fill:var(--fp-fond,var(--bg))"/></g><g transform="translate(20 13) rotate(20) scale(0.85)"><g transform="rotate(0)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(72)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(144)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(216)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(288)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><circle cx="0" cy="0" r="1.7" fill="currentColor"/><circle cx="0" cy="0" r="1" style="fill:var(--fp-fond,var(--bg))"/></g><g transform="translate(14.5 17) rotate(40) scale(0.75)"><g transform="rotate(0)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(72)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(144)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(216)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><g transform="rotate(288)"><circle cx="0" cy="-2.7" r="1.9" fill="currentColor"/></g><circle cx="0" cy="0" r="1.7" fill="currentColor"/><circle cx="0" cy="0" r="1" style="fill:var(--fp-fond,var(--bg))"/></g><circle cx="22" cy="5.3" r="1.2" fill="currentColor"/><circle cx="14.5" cy="5" r="1.1" fill="currentColor"/><path d="M14.700 8l-.2-2.500" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chrysantheme: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(22.5 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(45 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(67.5 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(90 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(112.5 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(135 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(157.5 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(180 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(202.5 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(225 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(247.5 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(270 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(292.5 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(315 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><g transform="rotate(337.5 12 12)"><path d="M12 10.500 10.700 3c0-1 .5-1.800 1.300-1.800s1.300.8 1.300 1.800Z" fill="currentColor"/></g><circle cx="12" cy="12" r="3.300" style="fill:var(--fp-fond,var(--bg))"/><circle cx="12" cy="12" r="2.3" fill="currentColor"/></svg>',
  glycine: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.500 4C7 1 15 1.500 22.500 3.300" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.500 5C5 4 7 5 7.500 7.500 5 8 3 7.300 2.500 5ZM21.500 4.700c-2.500-.3-4.200 1-4.200 3.300 2.500 0 4-1.200 4.200-3.300Z" fill="currentColor"/><circle cx="10.574" cy="6" r="1.5" fill="currentColor"/><circle cx="13.426" cy="6" r="1.5" fill="currentColor"/><circle cx="10.8592" cy="8.76" r="1.35" fill="currentColor"/><circle cx="13.1408" cy="8.76" r="1.35" fill="currentColor"/><circle cx="11.144400000000001" cy="11.52" r="1.2" fill="currentColor"/><circle cx="12.855599999999999" cy="11.52" r="1.2" fill="currentColor"/><circle cx="11.4296" cy="14.28" r="1.05" fill="currentColor"/><circle cx="12.5704" cy="14.28" r="1.05" fill="currentColor"/><circle cx="11.7148" cy="17.04" r="0.8999999999999999" fill="currentColor"/><circle cx="12.2852" cy="17.04" r="0.8999999999999999" fill="currentColor"/><circle cx="12" cy="19.225" r="0.75" fill="currentColor"/><circle cx="4.522" cy="9.5" r="1.5" fill="currentColor"/><circle cx="6.878" cy="9.5" r="1.5" fill="currentColor"/><circle cx="4.914666666666667" cy="11.78" r="1.25" fill="currentColor"/><circle cx="6.485333333333333" cy="11.78" r="1.25" fill="currentColor"/><circle cx="5.307333333333333" cy="14.059999999999999" r="1" fill="currentColor"/><circle cx="6.092666666666667" cy="14.059999999999999" r="1" fill="currentColor"/><circle cx="5.7" cy="16.055" r="0.75" fill="currentColor"/><circle cx="17.122" cy="9.5" r="1.5" fill="currentColor"/><circle cx="19.478" cy="9.5" r="1.5" fill="currentColor"/><circle cx="17.514666666666667" cy="11.78" r="1.25" fill="currentColor"/><circle cx="19.085333333333335" cy="11.78" r="1.25" fill="currentColor"/><circle cx="17.907333333333334" cy="14.059999999999999" r="1" fill="currentColor"/><circle cx="18.692666666666668" cy="14.059999999999999" r="1" fill="currentColor"/><circle cx="18.3" cy="16.055" r="0.75" fill="currentColor"/><path d="M12 3v3M6.300 3v6M17.700 3v6" fill="none" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  momiji: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(0 12 14)"><path d="M12 1.5c1.700 2.500 2.300 5 1.700 11.5h-3.400c-.6-6.5 0-9 1.700-11.5Z" fill="currentColor"/></g><g transform="rotate(48 12 14)"><path d="M12 2.5c1.700 2.500 2.300 5 1.700 10.5h-3.400c-.6-5.5 0-8 1.700-10.5Z" fill="currentColor"/></g><g transform="rotate(-48 12 14)"><path d="M12 2.5c1.700 2.500 2.300 5 1.700 10.5h-3.400c-.6-5.5 0-8 1.700-10.5Z" fill="currentColor"/></g><g transform="rotate(98 12 14)"><path d="M12 4.5c1.700 2.500 2.300 5 1.700 8.5h-3.400c-.6-3.5 0-6 1.700-8.5Z" fill="currentColor"/></g><g transform="rotate(-98 12 14)"><path d="M12 4.5c1.700 2.500 2.300 5 1.700 8.5h-3.400c-.6-3.5 0-6 1.700-8.5Z" fill="currentColor"/></g><circle cx="12" cy="14" r="2.5" fill="currentColor"/><path d="M12 14c0 3.500-.5 6-2 8.500" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 14V5M12 14l6-5.500M12 14 6 8.500M12 14l6 .8M12 14l-6 .8" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ginkgo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.500C9 12.500 5.500 11.300 1 12 1.300 6.500 4.700 2.700 10.500 2l1.500 5 1.500-5C19.300 2.700 22.700 6.500 23 12c-4.500-.7-8 .5-11 3.500Z" fill="currentColor"/><path d="M12 13.500C9.700 10 7.300 7.500 4.300 6M12 13.500c2.300-3.500 4.700-6 7.700-7.500M12 13.300C11 10 9.700 7 7.700 4.300M12 13.300C13 10 14.300 7 16.300 4.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 15c0 3 .7 5.500 2.500 7.700" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  riz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 22.500C6 13 10 6.500 17.500 3.500c2.700-.7 4.500.7 4.700 3.500" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(8.3 11.5) rotate(-60)"><ellipse cx="0" cy="0" rx="1.3" ry="2.3" fill="currentColor"/></g><g transform="translate(10.7 8) rotate(-50)"><ellipse cx="0" cy="0" rx="1.3" ry="2.3" fill="currentColor"/></g><g transform="translate(14 5.3) rotate(-35)"><ellipse cx="0" cy="0" rx="1.3" ry="2.3" fill="currentColor"/></g><g transform="translate(11.3 13) rotate(35)"><ellipse cx="0" cy="0" rx="1.3" ry="2.3" fill="currentColor"/></g><g transform="translate(13.7 10) rotate(45)"><ellipse cx="0" cy="0" rx="1.3" ry="2.3" fill="currentColor"/></g><g transform="translate(17 7.7) rotate(60)"><ellipse cx="0" cy="0" rx="1.3" ry="2.3" fill="currentColor"/></g><g transform="translate(20 7.5) rotate(80)"><ellipse cx="0" cy="0" rx="1.3" ry="2.3" fill="currentColor"/></g><g transform="translate(18 3) rotate(-10)"><ellipse cx="0" cy="0" rx="1.3" ry="2.3" fill="currentColor"/></g><path d="M5.300 19c3-1 5.700-3 9.700-2.500M5 20c-1.300-3-2-5.500-1.700-9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  panda: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="5.3" r="3.5" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><circle cx="5" cy="5.3" r="3.5" fill="currentColor"/></g><ellipse cx="12" cy="12.7" rx="10" ry="9.3" fill="currentColor"/><g transform="rotate(28 7.700 12)"><ellipse cx="7.7" cy="12" rx="2.3" ry="3" style="fill:var(--fp-fond,var(--bg))"/></g><circle cx="8.3" cy="11.7" r="0.9" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><g transform="rotate(28 7.700 12)"><ellipse cx="7.7" cy="12" rx="2.3" ry="3" style="fill:var(--fp-fond,var(--bg))"/></g><circle cx="8.3" cy="11.7" r="0.9" fill="currentColor"/></g><ellipse cx="12" cy="16" rx="1.7" ry="1.1" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 17v1c-.8 1-1.900 1.100-2.700.3M12 18c.8 1 1.900 1.100 2.700.3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cerf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.700 9C8 8 6.500 6.500 6.300 1.500M7 5.500C5 5.500 3.500 4.500 2.700 2.500M8 7.700C5.500 8 3.700 7.300 2 5.700" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.500 10.700 2 10c.7 2.500 2.700 3.700 5.700 3.300Z" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><path d="M9.700 9C8 8 6.500 6.500 6.300 1.500M7 5.500C5 5.500 3.500 4.500 2.700 2.500M8 7.700C5.500 8 3.700 7.300 2 5.700" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.500 10.700 2 10c.7 2.500 2.700 3.700 5.700 3.300Z" fill="currentColor"/></g><path d="M12 8.700c3 0 4.700 1.500 4.700 4 0 3-1.700 5.500-2.300 8-.3 1.300-1.200 2-2.400 2s-2.100-.7-2.400-2c-.6-2.500-2.300-5-2.300-8 0-2.500 1.700-4 4.700-4Z" fill="currentColor"/><circle cx="9.7" cy="13.7" r="0.9" style="fill:var(--fp-fond,var(--bg))"/><circle cx="14.3" cy="13.7" r="0.9" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="12" cy="20.3" rx="1.3" ry="0.9" style="fill:var(--fp-fond,var(--bg))"/><path d="M12 10.300h.01M10.800 11.300h.01M13.200 11.300h.01" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  libellule: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-14 11 8)"><ellipse cx="6" cy="7.7" rx="5.5" ry="1.7" fill="currentColor"/></g><g transform="rotate(14 11 11)"><ellipse cx="6.3" cy="11.3" rx="5" ry="1.6" fill="currentColor"/></g><g transform="translate(24 0) scale(-1 1)"><g transform="rotate(-14 11 8)"><ellipse cx="6" cy="7.7" rx="5.5" ry="1.7" fill="currentColor"/></g><g transform="rotate(14 11 11)"><ellipse cx="6.3" cy="11.3" rx="5" ry="1.6" fill="currentColor"/></g></g><ellipse cx="12" cy="9.3" rx="2.3" ry="4" style="fill:var(--fp-fond,var(--bg))"/><circle cx="10.9" cy="3.7" r="1.5" fill="currentColor"/><g transform="translate(24 0) scale(-1 1)"><circle cx="10.9" cy="3.7" r="1.5" fill="currentColor"/></g><ellipse cx="12" cy="8.3" rx="1.5" ry="3.3" fill="currentColor"/><path d="M11 11.700h2l-.5 10.500h-1Z" fill="currentColor"/><path d="M11 14h2M11 16.300h2M11 18.600h2" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  papillon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.300 11.500C9.700 6 6 2.700 1.300 3c-.3 5 2 9 6 10.300-2.700.9-3.700 3-2.500 5.500 1 2 3 2.500 4.500 1 1.300-1.500 2-4.300 2-8.300Z" fill="currentColor"/><circle cx="5.3" cy="7" r="1.3" style="fill:var(--fp-fond,var(--bg))"/><circle cx="7.3" cy="16.7" r="1.1" style="fill:var(--fp-fond,var(--bg))"/><path d="M10 11.500C9 9.500 8 8.300 6.700 7.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.700 7.500C11 5 10 3.500 8.700 2.300" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M11.300 11.500C9.700 6 6 2.700 1.300 3c-.3 5 2 9 6 10.300-2.700.9-3.700 3-2.500 5.500 1 2 3 2.500 4.500 1 1.300-1.500 2-4.300 2-8.300Z" fill="currentColor"/><circle cx="5.3" cy="7" r="1.3" style="fill:var(--fp-fond,var(--bg))"/><circle cx="7.3" cy="16.7" r="1.1" style="fill:var(--fp-fond,var(--bg))"/><path d="M10 11.500C9 9.500 8 8.300 6.700 7.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.700 7.500C11 5 10 3.500 8.700 2.300" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></g><ellipse cx="12" cy="12.5" rx="0.9" ry="5.5" fill="currentColor"/></svg>',
  fuji: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="17.7" cy="5.3" r="2.7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9.500 4.500h4.300C16 9.500 18.700 14.300 23 18.500H.700C5 14.300 7.500 9.500 9.500 4.500Z" fill="currentColor"/><path d="M7 10.700l2 1.500 1.500-2 1.700 2.500 1.700-2.500 1.300 1.700 1.500-1.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 21c1.300-.9 2.700-.9 4 0s2.700.9 4 0 2.700-.9 4 0 2.700.9 4 0 2.700-.9 4 0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  nuage: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19.500c-2.500 0-4-1.700-4-3.700 0-2.300 1.700-3.800 3.900-3.600C4.700 8.500 7.300 5.500 11 5.500c2.500 0 4.500 1.300 5.500 3.500 3.700-.7 6.500 2 6.500 5.300 0 3-2.300 5.200-5.300 5.200Z" fill="currentColor"/><path d="M14.500 12.500c-.3-2-1.700-3-3.500-2.700-1.500.3-2.300 1.700-1.700 2.900.5.900 1.700 1 2.200.1M7.500 16.700c.2-1.700-.7-2.700-2-2.700-1 0-1.700.9-1.300 1.700M20 15.300c-.2-1.300-1.200-2-2.500-1.700-1.200.3-1.700 1.500-1 2.300.5.500 1.200.4 1.500-.1" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 22h10M17 22h3.500" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  luneherbes: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="14.5" cy="8.5" r="7.3" fill="currentColor"/><path d="M4 23C5 15 8.500 9 15 6M8.500 23c.3-6 3-10.500 8-13" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 23C5 15 8.500 9 15 6M8.500 23c.3-6 3-10.500 8-13M13 23c.3-3.500 1.700-6 4.500-7.500" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(15 6) rotate(60)"><ellipse cx="0" cy="0.3" rx="1.3" ry="2.1" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="0" cy="0" rx="0.7" ry="1.7" fill="currentColor"/></g><g transform="translate(13 7.2) rotate(55)"><ellipse cx="0" cy="0.3" rx="1.3" ry="2.1" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="0" cy="0" rx="0.7" ry="1.7" fill="currentColor"/></g><g transform="translate(11 8.7) rotate(48)"><ellipse cx="0" cy="0.3" rx="1.3" ry="2.1" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="0" cy="0" rx="0.7" ry="1.7" fill="currentColor"/></g><g transform="translate(16.5 10) rotate(60)"><ellipse cx="0" cy="0.3" rx="1.3" ry="2.1" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="0" cy="0" rx="0.7" ry="1.7" fill="currentColor"/></g><g transform="translate(14.5 11.3) rotate(52)"><ellipse cx="0" cy="0.3" rx="1.3" ry="2.1" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="0" cy="0" rx="0.7" ry="1.7" fill="currentColor"/></g><g transform="translate(17.5 15.5) rotate(60)"><ellipse cx="0" cy="0.3" rx="1.3" ry="2.1" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="0" cy="0" rx="0.7" ry="1.7" fill="currentColor"/></g><g transform="translate(16 16.5) rotate(50)"><ellipse cx="0" cy="0.3" rx="1.3" ry="2.1" style="fill:var(--fp-fond,var(--bg))"/><ellipse cx="0" cy="0" rx="0.7" ry="1.7" fill="currentColor"/></g></svg>',
  jardinzen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 13.300C6.500 13.300 5.700 12 6.300 10.700L8.500 6c.7-1.300 2.500-1.500 3.500-.3l3 3.700c1.300 1.700.3 3.900-1.700 3.900ZM15.500 13.300c.3-2 1.500-3 3-3 1.700 0 2.700 1.300 2.700 3Z" fill="currentColor"/><path d="M8.700 9l1.500-2.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 11.500C2.700 15 6 16 11.500 16s10 0 11.300-2.700M1 14.500c0 3 4 4.300 10.500 4.300S21 18.700 23 17M1 18.700c1.700 2.300 5.300 3.100 10.500 3.100s9.500-.5 11.500-1.700" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  muraille: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.300 5V2h1.700v1.300h1.300V2h1.700v1.300h1.300V2H22v3l-.7 1.300v7.200c.8.7 1.300 1.300 2 2.300v7H1v-6.500l1.500-1v-1.300h2v.7l2.500-1v-1.300h2v.6l2.500-1V10.500h2v1l1.500-.5V6.300Z" fill="currentColor"/><rect x="17.2" y="7" width="1.9" height="2.7" rx="0.9" style="fill:var(--fp-fond,var(--bg))"/><path d="M1.300 19.500C6 16 10.500 14.500 15 14.300M15 6.300h6.200M1.500 22c4-3 8-4.700 13-5.300M18 13.500l3 3.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  portelune: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 6.500C4 6 6 4.700 7 3h10c1 1.700 3 3 6 3.500V8.300H1ZM2.300 9h19.4v13.800H2.300Z" fill="currentColor"/><circle cx="12" cy="15.5" r="5.7" style="fill:var(--fp-fond,var(--bg))"/><path d="M9 19.500h6v3.500H9Z" style="fill:var(--fp-fond,var(--bg))"/><path d="M8 22c1.500-3 2.300-5.500 5-7.300M11 17.500c1.500 0 2.700-.3 3.700-1.200" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="13.5" cy="13.5" r="1.3" fill="currentColor"/><circle cx="10.3" cy="14.5" r="1" fill="currentColor"/><circle cx="15.3" cy="16" r="0.9" fill="currentColor"/><path d="M7.500 3.300l-1.200 4.300M12 3.300v4.300M16.500 3.300l1.200 4.300" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  paifang: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c1.700 1.700 3.700 2.700 6.500 3v1.500h-13V4C8.300 3.700 10.300 2.700 12 1ZM1 7.500c2 0 3.700-.5 5-1.500h2v3.300H1ZM23 7.500c-2 0-3.700-.5-5-1.500h-2v3.300h7ZM8.700 6.200h6.600v3.300H8.700Z" fill="currentColor"/><rect x="2.3" y="10" width="19.4" height="2.3" rx="0.3" fill="currentColor"/><rect x="2.7" y="12.5" width="2" height="8.7" rx="0" fill="currentColor"/><rect x="7.9" y="12.5" width="2.2" height="8.7" rx="0" fill="currentColor"/><rect x="13.9" y="12.5" width="2.2" height="8.7" rx="0" fill="currentColor"/><rect x="19.3" y="12.5" width="2" height="8.7" rx="0" fill="currentColor"/><rect x="1.9" y="21" width="3.6" height="1.9" rx="0.3" fill="currentColor"/><rect x="7.1" y="21" width="3.8" height="1.9" rx="0.3" fill="currentColor"/><rect x="13.1" y="21" width="3.8" height="1.9" rx="0.3" fill="currentColor"/><rect x="18.5" y="21" width="3.6" height="1.9" rx="0.3" fill="currentColor"/><path d="M10.300 7.900h3.400" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  minka: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500 22.500 14.500H1.500Z" fill="currentColor"/><path d="M12 3.500 5 13.500M12 3.500l7 10M9.300 13.500 12 7l2.700 6.500" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.800 2.500 9.700.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 0) scale(-1 1)"><path d="M11.800 2.500 9.700.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M4 15.300h16v7.500H4Z" fill="currentColor"/><rect x="10.3" y="16.7" width="3.4" height="6.1" rx="0" style="fill:var(--fp-fond,var(--bg))"/><rect x="5.7" y="16.7" width="2.9" height="2.9" rx="0" style="fill:var(--fp-fond,var(--bg))"/><rect x="15.4" y="16.7" width="2.9" height="2.9" rx="0" style="fill:var(--fp-fond,var(--bg))"/><path d="M7.150 16.700v2.900M16.850 16.700v2.900" fill="none" stroke="currentColor" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
// Icônes au choix du joueur, par famille : [clé de FP_SVG, nom]. Les clés sont enregistrées dans les fiches : ne jamais les renommer.
const FP_ICONS = [
  ['Yokais et esprits', [['kitsune', 'Kitsune'], ['oni', 'Oni'], ['tengu', 'Tengu'], ['yurei', 'Yūrei'], ['hitodama', 'Hitodama'], ['nekomata', 'Nekomata'], ['jorogumo', 'Jorōgumo'], ['karakasa', 'Karakasa'], ['kappa', 'Kappa'], ['tanuki', 'Tanuki'], ['dragon', 'Dragon'], ['phenix', 'Phénix'], ['qilin', 'Qilin'], ['gashadokuro', 'Gashadokuro'], ['kodama', 'Kodama'], ['rokurokubi', 'Rokurokubi'], ['yukionna', 'Yuki-onna'], ['jiangshi', 'Jiangshi'], ['shishi', 'Lion gardien'], ['hannya', 'Masque hannya'], ['chochinobake', 'Lanterne hantée'], ['ittanmomen', 'Ittan-momen']]],
  ['Rites et exorcisme', [['ofuda', 'Ofuda'], ['torii', 'Torii'], ['shimenawa', 'Shimenawa'], ['suzu', 'Clochettes sacrées'], ['juzu', 'Chapelet'], ['encens', 'Encens'], ['sceau', 'Cercle de scellement'], ['miroir', 'Miroir sacré'], ['chamane', 'Chamane'], ['ema', 'Ema'], ['omikuji', 'Omikuji'], ['gohei', 'Gohei'], ['shikigami', 'Shikigami de papier'], ['clochetemple', 'Cloche de temple'], ['mokugyo', 'Mokugyo'], ['toro', 'Lanterne de pierre'], ['jizo', 'Jizō'], ['bouddha', 'Bouddha'], ['encensoir', 'Encensoir'], ['lanterneceleste', 'Lanterne céleste'], ['hokora', 'Petit sanctuaire'], ['bagua', 'Bagua']]],
  ['Orient', [['eventail', 'Éventail'], ['lanterne', 'Lanterne'], ['lotus', 'Lotus'], ['sakura', 'Fleur de cerisier'], ['yinyang', 'Yin et yang'], ['geisha', 'Geisha'], ['samourai', 'Samouraï'], ['ninja', 'Ninja'], ['ronin', 'Rōnin au chapeau'], ['miko', 'Miko'], ['bonze', 'Bonze'], ['mandarin', 'Lettré mandarin'], ['operachine', 'Masque d\'opéra'], ['maneki', 'Maneki-neko'], ['daruma', 'Daruma']]],
  ['Saveurs et vie d\'Orient', [['the', 'Thé'], ['sake', 'Saké'], ['dango', 'Dango'], ['onigiri', 'Onigiri'], ['ramen', 'Bol de nouilles'], ['sushi', 'Sushis'], ['kimono', 'Kimono'], ['wagasa', 'Ombrelle'], ['geta', 'Geta'], ['taiyaki', 'Taiyaki'], ['mochi', 'Kagami mochi'], ['matcha', 'Matcha'], ['baozi', 'Baozi'], ['gyoza', 'Gyoza'], ['gateaulune', 'Gâteau de lune'], ['bento', 'Bento'], ['baguettes', 'Bol et baguettes'], ['kaki', 'Kaki'], ['pecheimmortelle', 'Pêche d\'immortalité'], ['tempura', 'Tempura']]],
  ['Arts, jeux et créatures d\'Orient', [['calligraphie', 'Calligraphie'], ['shamisen', 'Shamisen'], ['mahjong', 'Mahjong domien'], ['koi', 'Carpe koï'], ['grue', 'Grue'], ['tortue', 'Tortue'], ['namazu', 'Namazu'], ['artifice', 'Feu d\'artifice'], ['koto', 'Koto'], ['erhu', 'Erhu'], ['taiko', 'Taiko'], ['shakuhachi', 'Flûte shakuhachi'], ['gong', 'Gong'], ['pipa', 'Pipa'], ['go', 'Jeu de go'], ['shogi', 'Shōgi'], ['hanafuda', 'Hanafuda'], ['toupie', 'Toupie koma'], ['kendama', 'Kendama'], ['cerfvolant', 'Cerf-volant'], ['sumo', 'Lutteur de sumo']]],
  ['Objets et maison d\'Orient', [['furoshiki', 'Furoshiki'], ['inro', 'Inrō'], ['kanzashi', 'Kanzashi'], ['kiseru', 'Pipe kiseru'], ['paravent', 'Paravent'], ['bonsai', 'Bonsaï'], ['ikebana', 'Ikebana'], ['furin', 'Fūrin'], ['noren', 'Noren'], ['vaseming', 'Vase Ming'], ['boulier', 'Boulier']]],
  ['Nature d\'Orient', [['pinjapon', 'Pin japonais'], ['prunier', 'Prunier en fleur'], ['chrysantheme', 'Chrysanthème'], ['glycine', 'Glycine'], ['momiji', 'Érable momiji'], ['ginkgo', 'Ginkgo'], ['riz', 'Épi de riz'], ['panda', 'Panda'], ['cerf', 'Cerf sika'], ['libellule', 'Libellule'], ['papillon', 'Papillon'], ['fuji', 'Mont Fuji'], ['nuage', 'Nuage auspicieux'], ['luneherbes', 'Lune et herbes susuki']]],
  ['Liens', [['coeur', 'Cœur'], ['brise', 'Cœur brisé'], ['eclair', 'Coup de foudre'], ['demicoeur', 'Demi-cœur'], ['maison', 'Foyer'], ['arbre', 'Arbre'], ['cle', 'Clé'], ['fleches', 'Flèches croisées'], ['lettre', 'Lettre'], ['union', 'Union'], ['parent', 'Parent et enfant'], ['camaraderie', 'Camaraderie'], ['rivalite', 'Rivalité'], ['secret', 'Secret'], ['souvenir', 'Souvenir'], ['trahison', 'Trahison'], ['eternel', 'Lien éternel'], ['famille', 'Famille'], ['naissance', 'Naissance'], ['transmission', 'Transmission'], ['attirance', 'Attirance'], ['separation', 'Séparation'], ['reconciliation', 'Réconciliation']]],
  ['Compagnons', [['patte', 'Patte'], ['ours', 'Patte d\'ours'], ['cheval', 'Cheval'], ['rapace', 'Rapace'], ['balbuzard', 'Balbuzard']]],
  ['Lieux', [['yourte', 'Yourte'], ['etal', 'Étal'], ['temple', 'Temple'], ['pagode', 'Pagode'], ['chateau', 'Château de Kugane'], ['pontarque', 'Pont arqué'], ['onsen', 'Source chaude'], ['pics', 'Pics de Yanxia'], ['bambou', 'Bambou'], ['vague', 'Grande vague'], ['jonque', 'Jonque'], ['jardinzen', 'Jardin zen'], ['muraille', 'Grande Muraille'], ['portelune', 'Porte de lune'], ['paifang', 'Portique paifang'], ['minka', 'Maison minka']]],
  ['Savoir-faire', [['fer', 'Fer à cheval'], ['oeil', 'Œil'], ['parole', 'Parole'], ['drapeau', 'Drapeau'], ['livre', 'Livre'], ['lecture', 'Lecture'], ['hache', 'Hache'], ['hachette', 'Hachette'], ['meditation', 'Méditation'], ['haltere', 'Haltère'], ['marmite', 'Marmite'], ['pieces', 'Pièces'], ['engrenage', 'Engrenage'], ['moto', 'Moto'], ['boule', 'Boule de danse'], ['feuille', 'Feuille'], ['traces', 'Traces de sabots'], ['main', 'Main'], ['soinbete', 'Soin des bêtes'], ['plume', 'Plume'], ['percearmure', 'Perce-armure'], ['nage', 'Nage'], ['plongee', 'Plongée']]],
  ['Armes', [['arc', 'Arc'], ['arbalete', 'Arbalète'], ['lame', 'Lame'], ['bouclier', 'Bouclier'], ['lance', 'Lance'], ['javelot', 'Javelot'], ['baton', 'Bâton'], ['poing', 'Poing'], ['pied', 'Pied'], ['tonfa', 'Tonfa'], ['armepoing', 'Arme de poing'], ['autre', 'Armes croisées'], ['katana', 'Katana'], ['kunai', 'Kunai'], ['shuriken', 'Shuriken'], ['faux', 'Faux de faucheur'], ['lamesvipere', 'Lames de rôdeur vipère'], ['naginata', 'Naginata'], ['sai', 'Saï'], ['nunchaku', 'Nunchaku'], ['kusarigama', 'Kusarigama'], ['jian', 'Épée jian'], ['dao', 'Sabre dao'], ['guandao', 'Guandao'], ['kanabo', 'Kanabō'], ['tanegashima', 'Mousquet tanegashima'], ['armure', 'Armure de samouraï'], ['gunbai', 'Éventail de guerre']]],
  ['Caractère', [['gourmand', 'Gourmand'], ['placide', 'Placide'], ['fier', 'Fier'], ['courageux', 'Courageux'], ['leader', 'Leader'], ['desordre', 'Désordre'], ['couronne', 'Couronne'], ['gemme', 'Gemme'], ['flamme', 'Flamme']]],
  ['Qualités', [['joie', 'Joie'], ['ruse', 'Ruse'], ['sagesse', 'Sagesse'], ['loyaute', 'Loyauté'], ['generosite', 'Générosité'], ['protection', 'Protection'], ['patience', 'Patience'], ['curiosite', 'Curiosité'], ['reverie', 'Rêverie'], ['determination', 'Détermination'], ['justice', 'Justice'], ['farces', 'Farces'], ['douceur', 'Douceur'], ['honneur', 'Honneur'], ['inventivite', 'Inventivité'], ['force', 'Force'], ['agilite', 'Agilité'], ['precision', 'Précision'], ['perseverance', 'Persévérance'], ['hospitalite', 'Hospitalité'], ['sangfroid', 'Sang-froid'], ['liberte', 'Liberté']]],
  ['Défauts', [['colere', 'Colère'], ['entetement', 'Entêtement'], ['paresse', 'Paresse'], ['bavardage', 'Bavardage'], ['melancolie', 'Mélancolie'], ['mefiance', 'Méfiance'], ['impulsivite', 'Impulsivité'], ['solitude', 'Solitude'], ['vanite', 'Vanité'], ['maladresse', 'Maladresse'], ['jalousie', 'Jalousie'], ['avarice', 'Avarice'], ['mensonge', 'Mensonge'], ['susceptibilite', 'Susceptibilité'], ['peur', 'Peur'], ['ivresse', 'Ivresse'], ['cruaute', 'Cruauté'], ['sournoiserie', 'Sournoiserie'], ['naivete', 'Naïveté'], ['indecision', 'Indécision'], ['defaite', 'Défaite']]],
  ['Steppe', [['airag', 'Airag'], ['cieleternel', 'Ciel éternel'], ['grandesteppe', 'Grande steppe']]],
  ['Artisanat et vie quotidienne', [['pieges', 'Pièges'], ['tannage', 'Tannage'], ['forge', 'Forge'], ['potions', 'Potions'], ['tatouage', 'Tatouage'], ['gibier', 'Gibier'], ['couture', 'Couture'], ['fouilles', 'Fouilles'], ['recits', 'Récits'], ['conseil', 'Conseil'], ['veille', 'Veille'], ['reserves', 'Réserves'], ['cueillette', 'Cueillette'], ['peche', 'Pêche'], ['remedes', 'Remèdes'], ['danse', 'Danse'], ['cartographie', 'Cartographie'], ['peinture', 'Peinture'], ['dessin', 'Dessin'], ['croquis', 'Carnet de croquis'], ['encre', 'Pinceau et encre'], ['astronomie', 'Astronomie'], ['fete', 'Fête'], ['entrainement', 'Entraînement'], ['feudecamp', 'Feu de camp'], ['chant', 'Chant'], ['bottes', 'Bottes']]],
  ['Divers', [['exploration', 'Exploration'], ['blessure', 'Blessure'], ['chance', 'Chance'], ['magie', 'Magie'], ['navigation', 'Navigation'], ['vent', 'Vent']]],
];
const FP_IC_NAME = Object.fromEntries(FP_ICONS.flatMap(g => g[1]));
// Listes : colonnes [clé, libellé, exemple] ; ic : famille d'icônes montrée en premier ; ic0 : icône posée quand rien n'est choisi ; big : dernière colonne sur plusieurs lignes.
const FP_NOTE = [['n', 'Nom', ''], ['d', 'Précision', '']];
const FP_LISTS = {
  passions: { t: 'Passions et engagements', ic: 'Savoir-faire', add: 'une passion', cols: [['n', 'Passion', 'Ex. : Travail du bois'], ['d', 'Précision', 'Facultatif']] },
  lieux:    { t: 'Lieux fréquentés', ic: 'Lieux', add: 'un lieu', cols: [['n', 'Lieu', 'Ex. : Shirogane'], ['d', 'Précision', 'Ex. : Tous les jours']] },
  rumeurs:  { t: "Ce qu'on raconte", add: 'une rumeur', cols: [['d', 'Rumeur', 'Ce qui se dit autour du feu…']], big: true, wide: true },
  aime:     { t: 'Aime', ic: 'Qualités', add: 'une chose aimée', cols: [['n', 'Aime', 'Ex. : Les matins de brume']] },
  aimepas:  { t: "N'aime pas", ic: 'Défauts', add: 'une chose détestée', cols: [['n', "N'aime pas", 'Ex. : Attendre']] },
  amours:   { t: 'Amours', add: 'un amour', cols: FP_NOTE, ic: 'Liens', ic0: 'coeur' },
  famille:  { t: 'Famille', ic: 'Liens', add: 'un proche', cols: [['n', 'Nom', ''], ['d', 'Lien', 'Ex. : Père · chasseur']] },
  amities:  { t: 'Amitiés', ic: 'Liens', add: 'une amitié', cols: [['n', 'Nom', ''], ['d', 'Lien', "Ex. : Ami d'enfance"]] },
  pro:      { t: 'Professionnelles', ic: 'Liens', add: 'une relation', cols: [['n', 'Nom', ''], ['d', 'Lien', 'Ex. : Cliente régulière']] },
  froid:    { t: 'En froid', ic: 'Liens', add: 'une personne en froid', cols: [['n', 'Nom', ''], ['d', 'Raison', 'Ex. : Dispute au marché']] },
  compagnons: { t: 'Compagnons', add: 'un compagnon', cols: [['n', 'Nom', ''], ['d', 'Espèce', 'Ex. : Aigle royal']], ic: 'Compagnons', ic0: 'patte', wide: true },
  comp:     { t: 'Compétences', ic: 'Savoir-faire', add: 'une compétence', cols: [['n', 'Compétence', 'Ex. : Pistage'], ['d', 'Niveau et bonus', '', 'niv']] },
  armes:    { t: "Maîtrises d'arme", add: 'une arme', cols: [['n', 'Arme', 'Ex. : Arc'], ['d', 'Niveau et bonus', '', 'niv']], ic: 'Armes', ic0: 'autre' },
  resist:   { t: 'Résistances', add: 'une résistance', cols: [['n', 'Résistance', 'Ex. : Physique', 'sug'], ['d', 'Niveau et bonus', '', 'niv']] },
  inv:      { t: 'Inventaire', add: 'un objet', cols: [['n', 'Objet', 'Ex. : Potion de soin'], ['q', 'Quantité', '1']] },
  bonus:    { t: 'Bonus de combat', add: 'un bonus', cols: [['v', 'Valeur', '+2'], ['d', 'Bonus', 'Ex. : Entraînement régulier (constitution)']], big: true },
  malus:    { t: 'Malus', ic: 'Caractère', add: 'un malus', cols: [['n', 'Nom', 'Ex. : Colérique'], ['d', 'Explication', '']], big: true },
};
const fpStr = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
const fpRows = (f, k) => (Array.isArray(f?.[k]) ? f[k] : []).filter(r => r && typeof r === 'object');
const fpFull = (r, k) => FP_LISTS[k].cols.some(([c]) => fpStr(r[c]).trim()) || !!fpStr(r.v).trim();
const fpClean = (k, v) => FP_LISTS[k] ? (v || []).filter(r => fpFull(r, k)) : v ?? '';
const fpSame = (a, b) => { const s = v => JSON.stringify(v ?? '', (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(y => [y, x[y]])) : x); return s(a) === s(b); };
const fpEmpty = f => !f || !Object.entries(f).some(([k, v]) => k === 'updatedAt' ? false : FP_LISTS[k] ? fpRows(f, k).some(r => fpFull(r, k)) : k === 'stats' ? Object.values(v || {}).some(x => x?.v || x?.p) : Array.isArray(v) ? v.length : v);

// Enregistrement : seules les rubriques modifiées partent, peu après la saisie (et aussitôt en quittant un champ ou l'appli).
const fpTouch = (id, k, now) => { (fpDirty[id] ||= new Set()).add(k); clearTimeout(fpTimer[id]); if (now) fpFlush(id); else fpTimer[id] = setTimeout(() => fpFlush(id), 700); };
const fpFlush = id => { clearTimeout(fpTimer[id]); const d = fpDirty[id]; if (!d?.size) return;
  const out = Object.fromEntries([...d].map(k => [k, fpClean(k, FICHES[id]?.[k])])); d.clear(); window.RP_SYNC?.saveFiche?.(id, out); };
const fpFlushAll = () => Object.keys(fpDirty).forEach(fpFlush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') fpFlushAll(); });
window.addEventListener('pagehide', fpFlushAll);
// Version reçue de la base : une rubrique en cours de saisie ici n'est pas remplacée.
const ficheApply = (id, d) => {
  // Renvoie vrai si quelque chose a changé à l'écran (l'écho de notre propre saisie ne réaffiche rien).
  if (!d) { if (fpDirty[id]?.size || FICHES[id] === null) return false; FICHES[id] = null; return true; }
  let ch = FICHES[id] === undefined; const f = FICHES[id] ||= {};
  new Set([...Object.keys(f), ...Object.keys(d)]).forEach(k => { if (!fpDirty[id]?.has(k) && !fpSame(fpClean(k, f[k]), d[k] ?? (FP_LISTS[k] ? [] : ''))) { if (k in d) f[k] = d[k]; else delete f[k]; if (k !== 'updatedAt') ch = true; } });
  return ch;
};

// Images : chargées seulement quand la fiche est ouverte, posées sans réafficher la page.
const fpImgOk = s => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
const fpImgAsked = new Set();
const fpPaint = (id, k) => document.querySelectorAll(`#view [data-fp-img="${CSS.escape(id + '/' + k)}"]`).forEach(im => { const s = FP_IMG[id + '/' + k]; if (s) { im.src = s; im.hidden = false; } });
const fpLoadImgs = id => { const f = FICHES[id]; if (!f) return;
  [fpStr(f.portrait), ...fpGal(f).map(g => g.k)].filter(Boolean).forEach(k => { const key = id + '/' + k; if (FP_IMG[key]) return fpPaint(id, k);
    if (fpImgAsked.has(key) || !window.RP_SYNC?.loadFicheImg) return; fpImgAsked.add(key);
    RP_SYNC.loadFicheImg(id, k).then(s => { if (fpImgOk(s)) { FP_IMG[key] = s; fpPaint(id, k); } else fpImgAsked.delete(key); }, () => fpImgAsked.delete(key)); }); };
const fpGal = f => (Array.isArray(f?.gallery) ? f.gallery : []).filter(g => g && /^[a-z0-9]+$/.test(fpStr(g.k)));
const fpImgTag = (id, k, alt) => { const s = FP_IMG[id + '/' + k]; return `<img data-fp-img="${esc(id + '/' + k)}" alt="${esc(alt)}"${s ? ` src="${s}"` : ' hidden'}>`; };

// Naissance : le joueur choisit le jour et le mois et écrit l'âge, jamais d'année (elle n'a pas de sens en jeu).
// « born » garde « AAAA-MM-JJ » : l'année, déduite de l'âge et jamais affichée, le fait avancer à chaque anniversaire. Morceau inconnu : vide (« -06-12 »).
// Sans jour ni mois sur la fiche : l'anniversaire déjà connu de l'appli. « age » : texte libre (« Environ 55 ans »), ou âge sans mois.
const fpBorn = (id, f) => { const m = /^(\d{4})?-(\d{2})?-(\d{2})?$/.exec(fpStr(f?.born)) || [], b = BIRTHDAYS[id], own = m[2] || m[3];
  return { y: m[1] ? +m[1] : null, mo: own ? +m[2] || 0 : b ? b[0] + 1 : 0, day: own ? +m[3] || 0 : b ? b[1] : 0 }; };
// Années entre le 1er janvier de l'année de naissance et le dernier anniversaire (sans jour connu : le 1er du mois ; né un 29 février : le 28 les années non bissextiles, comme bdayOn).
const fpYears = (mo, day) => { const m = rpDay.getMonth() + 1, y = rpDay.getFullYear(); return y - (m < mo || (m === mo && rpDay.getDate() < Math.min(day || 1, new Date(y, mo, 0).getDate())) ? 1 : 0); };
const fpAge = (id, f) => { const { y, mo, day } = fpBorn(id, f), a = y && mo ? fpYears(mo, day) - y : -1; return a >= 0 ? String(a) : fpStr(f?.age).trim(); };
const fpNum = v => { const m = /^(\d{1,4})(?:\s*ans?)?$/i.exec(v.trim()); return m ? +m[1] : null; };
// Âge en chiffres écrit sans année alors que l'anniversaire est connu : on en déduit l'année, sinon il n'avancerait jamais.
const fpAgeFix = (id, f) => { const { y, mo, day } = fpBorn(id, f), n = fpNum(fpStr(f?.age)); if (y || !mo || n === null) return; const two = x => x ? String(x).padStart(2, '0') : '';
  f.born = `${String(fpYears(mo, day) - n).padStart(4, '0')}-${two(mo)}-${two(day)}`; f.age = ''; fpTouch(id, 'age'); fpTouch(id, 'born'); };
const fpDays = (mo, day) => `<option value="">Jour</option>${Array.from({ length: mo ? new Date(2000, mo, 0).getDate() : 31 }, (_, i) => `<option value="${i + 1}"${i + 1 === day ? ' selected' : ''}>${i + 1}</option>`).join('')}`;
const fpBornForm = (id, f) => { const { mo, day } = fpBorn(id, f); return `<div class="fp-born">
      <label class="fp-f"><span>Jour de naissance</span><select id="fp-jour" data-fp-b="jour">${fpDays(mo, day)}</select></label>
      <label class="fp-f"><span>Mois de naissance</span><select id="fp-mois" data-fp-b="mois"><option value="">Mois</option>${MONTHS.map((m, i) => `<option value="${i + 1}"${i + 1 === mo ? ' selected' : ''}>${m[0].toUpperCase() + m.slice(1)}</option>`).join('')}</select></label>
      <label class="fp-f"><span>Âge</span><input type="text" id="fp-age" data-fp-b="age" value="${esc(fpAge(id, f))}" placeholder="Ex. : 27" autocomplete="off"></label></div>
      <p class="reserved">Avec un mois de naissance et un âge en chiffres, l'âge avance tout seul à chaque anniversaire. Âge incertain : écris par exemple « Environ 55 ans », il restera tel quel.</p>`; };
const fpBornInput = (id, f, t, now) => { const $ = k => document.getElementById('fp-' + k), mo = +$('mois').value, age = $('age').value, n = fpNum(age);
  let day = +$('jour').value;
  if (t.id === 'fp-mois') { day = mo ? Math.min(day, new Date(2000, mo, 0).getDate()) : day; $('jour').innerHTML = fpDays(mo, day); }
  const y = mo && n !== null ? String(fpYears(mo, day) - n).padStart(4, '0') : '', two = x => x ? String(x).padStart(2, '0') : '';
  f.born = y || mo || day ? `${y}-${two(mo)}-${two(day)}` : ''; f.age = y ? '' : age;
  fpTouch(id, 'age'); fpTouch(id, 'born', now); };
const fpBirth = (id, f) => {
  const { mo, day } = fpBorn(id, f), a = fpAge(id, f), k = fpNum(a), age = k === null ? a : k + (k > 1 ? ' ans' : ' an'); if (!mo) return { age, line: '' };
  const n = Math.ceil(mo / 2), ord = (x, one) => `${x}<sup>${x === 1 ? one : 'e'}</sup>`, lune = `${ord(n, 're')} lune ${mo % 2 ? 'astrale' : 'ombrale'}`;
  return { age, line: `Né${isFem(id) ? 'e' : ''} ${day ? `le ${ord(day, 'er')} soleil de` : 'pendant'} la ${lune}` };
};
const fpUrl = v => { try { const u = new URL(fpStr(v).trim()); return u.protocol === 'https:' || u.protocol === 'http:' ? u : null; } catch { return null; } };
const fpLieuIc = n => /march|boutique|étal|bazar/i.test(n) ? 'etal' : /temple|sanctuaire|liujia/i.test(n) ? 'temple' : /^chez |maison/i.test(n) ? 'maison' : null;
const FP_TRI = ONIBI.replace('class="onibi"', 'class="fp-tri onibi"');
// Icône d'une ligne : celle choisie, sinon celle de la liste (ou du lieu reconnu à son nom).
const fpIc = (k, r) => { const L = FP_LISTS[k]; if (!L.ic) return ''; const i = fpStr(r.ic); if (Object.hasOwn(FP_IC_NAME, i)) return FP_SVG[i];
  if (k === 'lieux') { const l = fpLieuIc(fpStr(r.n)); return l ? FP_SVG[l] : icon('pin'); } return L.ic0 ? FP_SVG[L.ic0] : ''; };
const fpTodo = '<p class="fp-todo">À compléter.</p>';
// Rubriques vides : absentes de la fiche affichée ; le formulaire, lui, les montre toutes.
const fpPart = (t, html) => html ? `<section><h2>${t}</h2>${html}</section>` : '';
const fpText = v => fpStr(v).trim() ? `<p class="fp-text">${esc(fpStr(v).trim())}</p>` : '';
const fpSubs = (f, ks) => (h => h ? `<div class="fp-subs">${h}</div>` : '')(ks.map(k => fpList(f, k)).join(''));
const fpHead = id => { const c = C.find(x => x.id === id); return `<h1>${c.name}${c.surname ? `<span class="fp-surname">${c.surname}</span>` : ''}</h1>
  <div class="fp-orn" aria-hidden="true"><span></span>${FP_TRI}<span></span></div>`; };

const fpList = (f, k) => { const L = FP_LISTS[k], rows = fpRows(f, k).filter(r => fpFull(r, k));
  if (!rows.length) return '';
  return `<div class="fp-sub${L.wide ? ' wide' : ''}"><h3>${L.t}</h3><ul class="fp-people${k === 'compagnons' ? ' row' : ''}">${rows.map(r => k === 'rumeurs' ? `<li class="fp-rumor">${esc(fpStr(r.d))}</li>`
    : `<li><strong>${fpIc(k, r)}${esc(fpStr(r.n) || '…')}</strong>${fpStr(r.d) ? `<small>${esc(fpStr(r.d))}</small>` : ''}</li>`).join('')}</ul></div>`; };
const fpGameHtml = (id, f) => {
  const vit = (k, l) => `<li><span>${l}</span><b${fpStr(f[k]) ? '' : ' class="fp-none"'}>${esc(fpStr(f[k]) || '—')}</b></li>`;
  const rows = k => fpRows(f, k).filter(r => fpFull(r, k));
  const skill = k => rows(k).length ? `<dl class="fp-stats rows">${rows(k).map(r => `<div><dt>${fpIc(k, r)}<span>${esc(fpStr(r.n) || '…')}${REGLE.niveau(k, r) ? `<small${k === 'resist' ? ' class="fp-niv"' : ''}>${esc(REGLE.niveau(k, r))}</small>` : ''}</span></dt><dd>${REGLE.texte(REGLE.valeur(k, r)) || '—'}</dd></div>`).join('')}</dl>` : fpTodo;
  const mods = k => rows(k).length ? `<ul class="fp-mods ${k}">${rows(k).map(r => `<li><span class="fp-tag">${k === 'malus' ? REGLE.texte(REGLE.valeur(k, r)) : esc(fpStr(r.v))}</span><span>${fpIc(k, r)}${fpStr(r.n) ? `<b>${esc(fpStr(r.n).replace(/\.\s*$/, ''))}.</b> ` : ''}${esc(fpStr(r.d))}</span></li>`).join('')}</ul>` : fpTodo;
  const full = ['pv', 'destin', 'equip'].some(k => fpStr(f[k]).trim()) || Object.values(f.stats || {}).some(x => fpStr(x?.v) || fpStr(x?.p)) || ['comp', 'armes', 'resist', 'bonus', 'malus'].some(k => rows(k).length);
  if (!full) return invBtn(id, true);
  return `<div class="fp-jeu"><details class="fp-sheet" data-fp-fold="${id}:jeu"${fpOpen.has(id + ':jeu') ? ' open' : ''}><summary><span class="fp-sum">Fiche de jeu</span>${fpTuto()}<span class="fp-hint"><span>Toucher pour révéler</span></span></summary><div class="fp-sheet-body">
    <ul class="fp-vitals">${vit('pv', 'PV')}${vit('destin', 'Points de destin')}${vit('equip', 'Équipement')}</ul>
    <div class="fp-block"><h3>Aptitudes</h3><dl class="fp-stats">${FP_STATS.map(([k, l, col]) => { const x = f.stats?.[k] || {}, v = REGLE.texte(REGLE.aptitude(x)); return `<div><dt><i style="background:${col}"></i>${l}</dt><dd${v ? '' : ' class="fp-none"'}>${v || '—'}${fpStr(x.p) ? `<small>${esc(fpStr(x.p))}</small>` : ''}</dd></div>`; }).join('')}</dl></div>
    <div class="fp-block"><h3>Compétences</h3>${skill('comp')}</div>
    <div class="fp-block"><h3>Maîtrises d'arme</h3>${skill('armes')}</div>
    ${rows('resist').length ? `<div class="fp-block"><h3>Résistances</h3>${skill('resist')}</div>` : ''}
    <div class="fp-block"><h3><i class="fp-plus">+</i> Bonus de combat</h3>${mods('bonus')}</div>
    <div class="fp-block"><h3><i class="fp-minus">−</i> Malus</h3>${mods('malus')}</div>
  </div></details>${invBtn(id)}</div>`; };
const fpViewHtml = (id, f) => {
  const c = C.find(x => x.id === id), s = state[id], b = fpBirth(id, f), u = fpUrl(f.music), gal = fpGal(f), port = /^[a-z0-9]+$/.test(fpStr(f.portrait)) ? f.portrait : '';
  const fact = (l, v) => `<div><dt>${l}</dt><dd>${v || '<span class="fp-todo">À compléter</span>'}</dd></div>`, age = esc(b.age);
  return `<header class="fp-hero">${fpHead(id)}
      <p class="fp-epithet${fpStr(f.epithet).trim() ? '' : ' fp-todo'}">${fpStr(f.epithet).trim() ? `« ${esc(fpStr(f.epithet).trim().replace(/^[«"“]\s*|\s*[»"”]$/g, ''))} »` : `Une phrase d'accroche ou une citation de ${c.name} viendra ici.`}</p>
      <aside class="fp-today" aria-label="Humeur du jour"><p class="fp-label">Aujourd'hui</p><p class="${s.done && s.mood ? '' : 'fp-todo'}">${s.done && s.mood ? `« ${esc(s.mood)} »` : 'À définir'}</p></aside>
      <p class="fp-music"><span class="fp-label">${icon('disc')}Mood musical</span>${u ? `<a href="${esc(u.href)}" target="_blank" rel="noopener noreferrer">Écouter${/(^|\.)(youtube\.com|youtu\.be)$/.test(u.hostname) ? ' sur YouTube' : ''}</a>` : '<span class="fp-todo">Lien à venir</span>'}</p>
    </header>
    <section><h2>Identité</h2><div class="fp-identity">
      <figure class="fp-portrait"><div class="fp-ph">${icon('camera')}<span>Capture d'écran de ${c.name}</span></div>${port ? fpImgTag(id, port, 'Portrait de ' + c.name) : ''}</figure>
      <dl class="fp-facts">${fact('Race', esc(fpStr(f.race).trim()))}${fact('Âge', age || b.line ? `${age}${b.line ? `<small>${b.line}</small>` : ''}` : '')}${fact('Origine', esc(fpStr(f.origine).trim()))}${fact('Fonction', `<span class="fp-text">${esc(fpStr(f.fonction).trim())}</span>`.replace('<span class="fp-text"></span>', ''))}${fact('Lieu de vie', esc(fpStr(f.vie).trim()))}${fact('Mode de vie', `<span class="fp-text">${esc(fpStr(f.rythme).trim())}</span>`.replace('<span class="fp-text"></span>', ''))}</dl></div></section>
    ${fpPart('Apparence', fpText(f.apparence))}
    ${fpPart('Caractère', fpText(f.caractere))}
    ${fpPart('Activités', fpSubs(f, ['passions', 'lieux', 'rumeurs']))}
    ${fpPart('Goûts', fpSubs(f, ['aime', 'aimepas']))}
    ${fpPart('Relations', fpSubs(f, ['amours', 'famille', 'amities', 'pro', 'froid', 'compagnons']))}
    ${fpGameHtml(id, f)}
    ${fpPart('Galerie', !gal.length ? '' : `<div class="fp-gal" tabindex="0" aria-label="Galerie d'images">${gal.map((g, i) => `<button type="button" class="fp-shot" data-fp-zoom="${i}" aria-label="Agrandir l'image ${i + 1}">${fpImgTag(id, g.k, fpStr(g.alt))}</button>`).join('')}</div>`)}`;
};

const fpFormHtml = (id, f) => {
  const c = C.find(x => x.id === id), v = k => esc(fpStr(f[k]));
  const inp = (k, l, ph = '', extra = '') => `<label class="fp-f"><span>${l}</span><input type="text" id="fp-${k}" data-fp="${k}" value="${v(k)}" placeholder="${esc(ph)}" ${extra}></label>`;
  const area = (k, l, ph = '', rows = 5) => `<label class="fp-f"><span>${l}</span><textarea id="fp-${k}" data-fp="${k}" rows="${rows}" placeholder="${esc(ph)}">${v(k)}</textarea></label>`;
  const list = k => { const L = FP_LISTS[k], rows = fpRows(f, k); return `<fieldset class="fp-list" data-fp-list="${k}"><legend>${L.t}</legend>
    ${rows.map((r, i) => `<div class="fp-row">${L.ic ? `<button type="button" class="fp-ic" data-fp-ic="${k}" data-fp-i="${i}" title="Choisir l'icône" aria-label="Choisir l'icône${FP_IC_NAME[r.ic] ? ` (${FP_IC_NAME[r.ic]})` : ''}">${fpIc(k, r) || '<span aria-hidden="true">+</span>'}</button>` : ''}
      ${L.cols.map(([col, l, ph, how]) => `<label class="fp-f${col === 'v' || col === 'q' ? ' short' : ''}"><span>${l}</span>${how === 'niv' ? `<select data-fp-l="${k}" data-fp-i="${i}" data-fp-c="${col}">${REGLE.choix(k, r).map(([v, t]) => `<option value="${esc(v)}"${v === REGLE.niveau(k, r) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>` : L.big && col === 'd' ? `<textarea rows="2" data-fp-l="${k}" data-fp-i="${i}" data-fp-c="${col}" placeholder="${esc(ph)}">${esc(fpStr(r[col]))}</textarea>` : `<input type="text" data-fp-l="${k}" data-fp-i="${i}" data-fp-c="${col}"${how === 'sug' ? ' data-list="fp-resist" autocomplete="off"' : ''} value="${esc(fpStr(r[col]))}" placeholder="${esc(ph)}">`}</label>`).join('')}
      <button type="button" class="link ico-btn danger" data-fp-del="${k}" data-fp-i="${i}" title="Retirer" aria-label="Retirer">${icon('trash')}</button></div>`).join('')}
    <button type="button" class="btn" data-fp-add="${k}">+ Ajouter ${L.add}</button></fieldset>`; };
  const part = (k, t, html, extra = '') => `<details class="fp-sheet" data-fp-fold="${id}:e-${k}"${fpOpen.has(id + ':e-' + k) ? ' open' : ''}><summary><span class="fp-sum">${t}</span>${extra}</summary><div class="fp-sheet-body">${html}</div></details>`;
  const port = fpStr(f.portrait), gal = fpGal(f);
  return `<header><p class="kicker">Ma fiche de personnage</p>${`<h1>${c.name}${c.surname ? `<small>${c.surname}</small>` : ''}</h1>`}</header>
    <p class="readonly-note">${icon('eye')}<span>Enregistrée au fil de la saisie et lue par tout le groupe : rien d'intime ici. Tout est facultatif.</span></p>
    ${FP_RP.includes(id) ? `<div class="fp-rp"><button type="button" class="btn" data-fp-rp="${id}"${fpRpBusy.has(id) ? ' disabled' : ''}>${fpRpBusy.has(id) ? 'Reprise en cours…' : 'Reprendre ma fiche RP'}</button><p class="reserved" role="status">${esc(fpRpSay[id] || "Remplit les rubriques vides depuis le site Fiches RP, icônes et images comprises. Ce que tu as déjà écrit n'est pas remplacé.")}</p></div>` : ''}
    ${part('tete', 'Accroche', area('epithet', "Phrase d'accroche ou citation", '', 2) + inp('music', 'Mood musical (lien)', 'https://www.youtube.com/…', 'inputmode="url" autocapitalize="off"'))}
    ${part('id', 'Identité', `<div class="fp-f"><span>Portrait</span><div class="fp-pick">${port ? `<figure class="fp-portrait small">${fpImgTag(id, port, 'Portrait')}</figure>` : ''}<label class="btn fp-file">${port ? 'Changer' : 'Choisir une image'}<input type="file" accept="image/*" id="fp-portrait"></label>${port ? `<button type="button" class="link" data-fp-noport="${id}">Retirer</button>` : ''}</div></div>
      ${inp('race', 'Race', 'Ex. : Raen')}${fpBornForm(id, f)}
      ${inp('origine', 'Origine', 'Ex. : Kugane · Hingashi')}${area('fonction', 'Fonction (une par ligne)', isFem(id) ? 'Ex. : Chasseuse' : 'Ex. : Chasseur', 3)}
      ${inp('vie', 'Lieu de vie', 'Ex. : Shirogane')}${area('rythme', 'Mode et rythme de vie', 'Ex. : Se couche tard, souvent sur les routes', 2)}`)}
    ${part('app', 'Apparence et caractère', area('apparence', 'Apparence', '', 7) + area('caractere', 'Caractère', '', 7))}
    ${part('act', 'Activités', ['passions', 'lieux', 'rumeurs'].map(list).join(''))}
    ${part('gout', "Goûts : aime, n'aime pas", ['aime', 'aimepas'].map(list).join(''))}
    ${part('rel', 'Relations', ['amours', 'famille', 'amities', 'pro', 'froid', 'compagnons'].map(list).join(''))}
    ${part('jeu', 'Fiche de jeu', `<div class="fp-trio">${inp('pv', 'PV', '8')}${inp('destin', 'Points de destin', '0')}${inp('equip', 'Équipement', 'Ex. : Intermédiaire')}</div>
      <fieldset class="fp-list"><legend>Aptitudes</legend><p class="reserved">Écris les points : 1 point donne +50 sur le dé, le bonus se calcule tout seul.</p>${FP_STATS.map(([k, l]) => `<label class="fp-stat-in"><span>${l}</span><input type="text" data-fp-s="${k}" value="${esc(REGLE.points(f.stats?.[k]))}" placeholder="2 pts" aria-label="${l} : points" autocomplete="off"><output>${REGLE.texte(REGLE.aptitude(f.stats?.[k])) || '—'}</output></label>`).join('')}</fieldset>
      ${['comp', 'armes', 'resist', 'bonus', 'malus'].map(list).join('')}<datalist id="fp-resist">${REGLE.resistances.map(x => `<option value="${x}">`).join('')}</datalist>${invBtn(id, true)}`, fpTuto())}
    ${part('gal', 'Galerie', `${gal.map((g, i) => `<div class="fp-gal-row"><div class="fp-shot">${fpImgTag(id, g.k, '')}</div><label class="fp-f"><span>Description</span><input type="text" data-fp-g="${i}" value="${esc(fpStr(g.alt))}" placeholder="Facultatif"></label><button type="button" class="link ico-btn danger" data-fp-gdel="${i}" title="Retirer" aria-label="Retirer l'image ${i + 1}">${icon('trash')}</button></div>`).join('')}
      ${gal.length < FP_GAL_MAX ? `<label class="btn fp-file">+ Ajouter des images<input type="file" accept="image/*" multiple id="fp-gallery"></label>` : ''}<p class="reserved">${gal.length} / ${FP_GAL_MAX} images</p>`)}
    <button type="button" class="btn primary" data-fp-done="${id}">Voir ma fiche</button>`;
};

// ---------- Inventaire du personnage : petit sac à côté de « Fiche de jeu », fenêtre à part ----------
// shared/inventaires = { [perso]: { items: { clé: { n: nom, q: quantité, u?: nombre consommé (barré, jusqu'au choix du joueur), d?: précision, at } | { x: true } (retiré) },
//   last: { n: objet, p: joueur MJ, at } (dernier usage noté par le MJ) } }.
// Dans « shared » et non dans la fiche : le MJ doit pouvoir y noter un usage, alors qu'une fiche n'est écrite que par son joueur.
// L'ancienne liste « inv » de la fiche sert de départ : elle est affichée tant que l'objet de même clé n'a pas bougé, et n'est jamais effacée.
let INV = {};
const INV_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 6.4V5a3.4 3.4 0 0 1 6.8 0v1.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 11c0-3 2-5 5-5h4c3 0 5 2 5 5v8.8a2.2 2.2 0 0 1-2.2 2.2H7.2A2.2 2.2 0 0 1 5 19.8Z" fill="currentColor"/><rect x="1.8" y="13.2" width="2.5" height="6.4" rx="1.1" fill="currentColor"/><rect x="19.7" y="13.2" width="2.5" height="6.4" rx="1.1" fill="currentColor"/><path d="M5 11.2c1.9 2 4.2 3 7 3s5.1-1 7-3" fill="none" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.2"/><rect x="10.4" y="12.4" width="3.2" height="4.2" rx=".7" fill="currentColor" style="stroke:var(--fp-fond,var(--bg))" stroke-width="1.1"/></svg>';
const invView = { id: null, name: '', n: '1' };
const invNum = (v, d = 1) => { const m = /\d+/.exec(String(v ?? '')); return m ? Math.min(999, +m[0]) : d; };
const invKey = n => 'f_' + n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
// Fusion en profondeur, comme celle de Firestore : null efface.
const deepMerge = (a, b) => { for (const [k, v] of Object.entries(b)) { if (v === null) delete a[k]; else if (v && typeof v === 'object' && !Array.isArray(v)) deepMerge(a[k] && typeof a[k] === 'object' ? a[k] : (a[k] = {}), v); else a[k] = v; } return a; };
// Objets de la fiche (rubrique « inv » d'avant la fenêtre). Une quantité écrite en toutes lettres est gardée en précision.
const invSeed = f => { const o = {}; fpRows(f, 'inv').forEach((r, i) => { const n = fpStr(r.n).trim(), q = fpStr(r.q).trim(); if (!n) return; const k = invKey(n), v = invNum(q);
  if (o[k]) { o[k].q = Math.min(999, o[k].q + v); return; } o[k] = { n, q: v, at: i, ...(q && !/^[×x]?\s*\d+$/i.test(q) ? { d: q } : {}) }; }); return o; };
const invAll = id => { const o = invSeed(FICHES[id]); Object.entries(INV[id]?.items || {}).forEach(([k, v]) => { if (!v) return; if (v.x) delete o[k]; else if (v.n) o[k] = { ...o[k], ...v }; }); return o; };
const invRows = id => Object.entries(invAll(id)).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
const invItem = (id, k, q) => { const x = invAll(id)[k]; return { ...x, q: Math.max(0, Math.min(999, q)), x: null }; };
const invSave = (id, items) => { if (!canFiche(id)) return; const f = { [id]: { items } }; deepMerge(INV, JSON.parse(JSON.stringify(f))); window.RP_SYNC?.invSet?.(f); invPaint(); };
const invPut = (id, name, n) => { name = name.trim().replace(/\s+/g, ' ').slice(0, 60); if (!name) return; const k = invKey(name), x = invAll(id)[k];
  invSave(id, { [k]: x ? invItem(id, k, x.q + n) : { n: name, q: n, at: Date.now(), x: null } }); };
// Usage noté par le MJ pendant un évènement (d = −1), ou annulé (d = 1) : la quantité est relue au moment d'écrire.
const invUse = async (id, k, d) => { const x = invAll(id)[k]; if (!x || x.q + d < 0 || d > 0 && !x.u) return false;
  const was = JSON.stringify(INV[id] || null), last = d < 0 ? { n: x.n, p: me, at: Date.now() } : null;
  deepMerge(INV, { [id]: { items: { [k]: { ...invItem(id, k, x.q + d), u: Math.max(0, (x.u || 0) - d) } }, last } }); invPaint();
  const ok = window.RP_SYNC?.invUse ? await RP_SYNC.invUse(id, k, d, x, last) : true;
  if (!ok) { const old = JSON.parse(was); if (old) INV[id] = old; else delete INV[id]; invPaint(); }
  return ok; };
const invBtn = (id, bar) => `<button type="button" class="${bar ? 'inv-bar' : 'inv-sac'}" data-inv-open="${id}" aria-label="Inventaire de ${esc(nameOf(id))}">${INV_SVG}${bar ? '<span>Inventaire</span>' : ''}</button>`;
// Une partie consommée (1 sur 2) : l'objet n'est pas barré, une pastille creuse par exemplaire consommé, pleine par exemplaire restant.
const invPips = x => `<span class="inv-pips">${x.q + x.u <= 8 ? `<i aria-hidden="true">${'<b></b>'.repeat(x.q)}${'<u></u>'.repeat(x.u)}</i>` : ''}${x.u}/${x.q + x.u} consommé${x.u > 1 ? 's' : ''}</span>`;
let invBox = null, invDown = false, invLate = false;
const invHtml = id => { const mine = canFiche(id), L = invRows(id), last = INV[id]?.last;
  const wait = FICHES[id] === undefined && window.RP_SYNC?.watchFiche;
  return `<div class="inv-head"><h2>${INV_SVG}<span>Inventaire <small>${esc(nameOf(id))}</small></span></h2><button type="button" class="inv-b" data-inv="close" aria-label="Fermer">×</button></div>
  <div class="inv-body">${wait ? '<p class="inv-say">Chargement…</p>' : `
    ${L.length ? `<ul class="inv-list">${L.map(([k, x]) => { const out = !x.q, part = x.q && x.u, note = x.d, at = `data-k="${esc(k)}"`; 
      const acts = `<button type="button" class="inv-b inv-t" data-inv="back" ${at} aria-label="Remettre dans le sac : ${esc(x.n)}">Remettre</button><button type="button" class="inv-b inv-t inv-x" data-inv="drop" ${at} aria-label="Retirer du sac : ${esc(x.n)}">Retirer</button>`;
      return `<li class="${out ? 'inv-out' : part ? 'inv-part' : ''}"><span class="inv-dot" aria-hidden="true">◆</span><div><b>${esc(x.n)}${out && x.u > 1 ? ` × ${x.u}` : ''}</b>${out ? `<small>${x.u ? 'Consommé' : 'Épuisé'}</small>` : note ? `<small>${esc(note)}</small>` : ''}</div>
      ${mine && out ? `<div class="inv-q">${acts}</div>` : out ? '' : mine ? `<div class="inv-q"><button type="button" class="inv-b" data-inv="less" ${at} aria-label="Un de moins : ${esc(x.n)}">−</button><input class="inv-num" data-inv-q="${esc(k)}" value="${x.q}" inputmode="numeric" maxlength="3" aria-label="Quantité : ${esc(x.n)}"><button type="button" class="inv-b" data-inv="more" ${at} aria-label="Un de plus : ${esc(x.n)}">+</button></div>`
        : `<span class="inv-n">× ${x.q}</span>`}${part ? `<div class="inv-left">${invPips(x)}${mine ? acts : ''}</div>` : ''}</li>`; }).join('')}</ul>` : `<p class="inv-say">${mine ? 'Ton sac est vide : ajoute un objet ci-dessous.' : `Le sac de ${esc(nameOf(id))} est vide.`}</p>`}
    ${last ? `<p class="inv-say">Dernier usage noté par le MJ (${esc(PLAYER_NAME[last.p] || '?')}) : ${esc(last.n)}, le ${fmtAt(last.at)}.</p>` : ''}
    ${mine ? `<form class="inv-add"><input data-inv-f="name" value="${esc(invView.name)}" placeholder="Nouvel objet" maxlength="60" aria-label="Nouvel objet" autocomplete="off"><input class="inv-num" data-inv-f="n" value="${esc(invView.n)}" inputmode="numeric" maxlength="3" aria-label="Quantité"><button class="inv-b inv-go">Ajouter</button></form>` : ''}`}</div>`; };
// Réaffichage de la fenêtre : le défilement, le champ en cours et le curseur ne bougent pas.
function invPaint() { if (!invBox?.open) return;
  if (invDown) { invLate = true; return; }   // jamais entre l'appui et le relâchement : le clic tomberait à côté
  invLate = false;
  const a = document.activeElement, f = invBox.contains(a) ? a : null, sel = f && (f.dataset.invF ? `[data-inv-f="${f.dataset.invF}"]` : f.dataset.invQ ? `[data-inv-q="${CSS.escape(f.dataset.invQ)}"]` : f.dataset.inv ? `[data-inv="${f.dataset.inv}"]${f.dataset.k ? `[data-k="${CSS.escape(f.dataset.k)}"]` : ''}` : null);
  const val = f?.matches('input') ? [f.value, f.selectionStart, f.selectionEnd] : null, top = invBox.querySelector('.inv-body')?.scrollTop || 0;
  invBox.innerHTML = invHtml(invView.id);
  invBox.querySelector('.inv-body').scrollTop = top;
  const g = sel && invBox.querySelector(sel); if (g) { g.focus({ preventScroll: true }); if (val) { g.value = val[0]; try { g.setSelectionRange(val[1], val[2]); } catch {} } } }
const invOpen = id => { if (!isChar(id)) return; Object.assign(invView, { id, name: '', n: '1' }); window.RP_SYNC?.watchFiche?.(id);
  if (!invBox) { invBox = document.createElement('dialog'); invBox.className = 'inv-win'; document.body.append(invBox);
    invBox.addEventListener('click', e => { if (e.target === invBox) return invBox.close(); const b = e.target.closest('[data-inv]'); if (b && !b.disabled) invAct(b.dataset.inv, b.dataset.k); });
    invBox.addEventListener('pointerdown', () => { invDown = true; });
    invBox.addEventListener('input', e => { const k = e.target.dataset.invF; if (k) invView[k] = e.target.value; });
    invBox.addEventListener('change', e => { const k = e.target.dataset.invQ, id = invView.id, x = k && invAll(id)[k]; if (x) { const q = invNum(e.target.value, x.q); e.target.value = q; if (q !== x.q) invSave(id, { [k]: invItem(id, k, q) }); } });
    invBox.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.invQ) e.target.blur(); });
    invBox.addEventListener('submit', e => { e.preventDefault(); const n = invView.name, q = Math.max(1, invNum(invView.n)); if (!n.trim()) return; Object.assign(invView, { name: '', n: '1' }); document.activeElement?.blur(); invPut(invView.id, n, q); invBox.querySelector('[data-inv-f="name"]')?.focus({ preventScroll: true }); }); }
  invBox.setAttribute('aria-label', `Inventaire de ${nameOf(id)}`); invBox.innerHTML = invHtml(id); invBox.showModal(); invBox.querySelector('.inv-body').scrollTop = 0; };
const invAct = (a, k) => { const id = invView.id, x = k && invAll(id)[k];
  if (a === 'close') return invBox.close();
  if (!canFiche(id)) return;
  if (!x) return;
  if (a === 'less' || a === 'more') return invSave(id, { [k]: invItem(id, k, x.q + (a === 'more' ? 1 : -1)) });
  // Objet barré : le joueur le remet dans le sac, ou le retire (ce qui n'est pas consommé reste).
  if (a === 'back') return invSave(id, { [k]: { ...invItem(id, k, x.q + (x.u || 1)), u: null } });
  if (a === 'drop' && x.q) return invSave(id, { [k]: { ...invItem(id, k, x.q), u: null } });
  if (a === 'drop') invSave(id, { [k]: invSeed(FICHES[id])[k] ? { x: true } : null }); };
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if (invDown) { invDown = false; setTimeout(() => { if (invLate) invPaint(); }, 0); } }, true));
document.addEventListener('click', e => { const b = e.target.closest?.('[data-inv-open]'); if (b) invOpen(b.dataset.invOpen); });

// Partie « Fiche de jeu » en valeurs simples, pour la fiche temporaire du MJ (dev/jeu-mj-part.js).
// undefined : fiche pas encore chargée (RP_SYNC.watchFiche(id)) ; null : rien de rempli ; nombres : null si la case est vide.
const ficheJeu = id => { const f = FICHES[id]; if (f === undefined) return undefined;
  const num = v => { const m = /[-+−–]?\s*\d+/.exec(fpStr(v)); return m ? +m[0].replace(/[−–]/, '-').replace(/\s/g, '') : null; }, s = v => fpStr(v).trim(), rows = k => fpRows(f, k).filter(r => fpFull(r, k));
  const o = { pv: num(f?.pv), destin: num(f?.destin), equip: s(f?.equip), stats: Object.fromEntries(FP_STATS.map(([k]) => [k, REGLE.aptitude(f?.stats?.[k])])),
    ...Object.fromEntries([['comps', 'comp'], ['armes', 'armes'], ['res', 'resist']].map(([o, k]) => [o, rows(k).map(r => ({ n: s(r.n), r: REGLE.niveau(k, r), v: REGLE.valeur(k, r) }))])),
    bonus: rows('bonus').map(r => ({ v: num(r.v), t: s(r.d) })), malus: rows('malus').map(r => ({ v: REGLE.valeur('malus', r), n: s(r.n), t: s(r.d) })), inv: invRows(id).map(([, x]) => ({ n: x.n, q: x.q })) };
  return o.pv === null && o.destin === null && !o.equip && Object.values(o.stats).every(v => v === null) && !['comps', 'armes', 'res', 'bonus', 'malus', 'inv'].some(k => o[k].length) ? null : o; };
function renderFiche(id) {
  const c = C.find(x => x.id === id), f = FICHES[id], mine = canFiche(id), edit = mine && fpEdit.has(id);
  root.className = THEMES[c.theme].cls;
  window.RP_SYNC?.watchFiche?.(id);
  const wait = f === undefined && window.RP_SYNC?.watchFiche, none = fpEmpty(f);
  document.getElementById('view').innerHTML = `${tabsHtml(id)}
    <div class="fp${edit ? ' fp-form' : ''}">${edit ? '' : `<div class="fp-top">${mine && !wait ? `<button type="button" class="btn fp-edit" data-fp-edit="${id}">${icon('pencil')}${none ? 'Remplir ma fiche' : 'Modifier ma fiche'}</button>` : ''}<div data-mj-slot="${id}"></div></div>`}${wait ? '<p class="reserved">Chargement de la fiche…</p>' : edit ? fpFormHtml(id, f || {}) : `
      ${none && !mine ? `<header class="fp-hero">${fpHead(id)}<p class="fp-epithet fp-todo">${PLAYER_NAME[c.player]} n'a pas encore rempli la fiche de ${c.name}.</p></header>${invBtn(id, true)}` : fpViewHtml(id, f || {})}`}</div>`;
  bindTabs(id);
  fpLoadImgs(id);
  window.RP_JEU?.refresh?.(id);   // bouton « MJ » en haut à droite, dans l'emplacement data-mj-slot
}
// Réaffichage après un ajout ou un retrait : le haut de la liste ne bouge pas ; la garde s'arrête aussitôt pour laisser le clavier s'ouvrir.
const fpRedraw = (id, k) => { touched = k ? { sel: `[data-fp-list="${k}"]`, at: Date.now() } : null; renderChar(id); placeGuard?.stop(); touched = null; };
const fpHere = () => state[current]?.view === 'fiche' ? current : null;
const fpMine = () => { const id = fpHere(); return id && canFiche(id) ? id : null; };
// Saisie : la fiche en mémoire suit chaque frappe ; rien n'est réaffiché pendant qu'on écrit.
const fpInput = (t, now) => { const id = fpMine(); if (!id || !t.closest('.fp-form')) return; const f = FICHES[id] ||= {}, d = t.dataset;
  if (d.fpB) return fpBornInput(id, f, t, now);
  if (d.fp) { f[d.fp] = t.value; return fpTouch(id, d.fp, now); }
  if (d.fpS) { const x = f.stats?.[d.fpS]; if (t.value === REGLE.points(x)) return; const y = { p: t.value }; y.v = REGLE.texte(REGLE.aptitude(y));
    (f.stats ||= {})[d.fpS] = y; t.nextElementSibling.textContent = y.v || '—'; return fpTouch(id, 'stats', now); }
  if (d.fpG) { const g = fpGal(f); if (g[+d.fpG]) { g[+d.fpG].alt = t.value; f.gallery = g; fpTouch(id, 'gallery', now); } return; }
  if (d.fpL) { const r = fpRows(f, d.fpL); if (r[+d.fpI]) { const x = r[+d.fpI];
    if (t.matches('select')) { if (t.value === REGLE.niveau(d.fpL, x)) return; x.v = REGLE.texte(REGLE.valeur(d.fpL, { d: t.value })); }   // niveau choisi : le bonus suit
    x[d.fpC] = t.value; f[d.fpL] = r; fpTouch(id, d.fpL, now); } } };
document.addEventListener('input', e => { if (e.target.type !== 'file') fpInput(e.target); });
const fpKey = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fpAddImg = async (id, file, side, max) => { const img = await compressShot(file, side, max), k = fpKey(); FP_IMG[id + '/' + k] = img;
  if (await window.RP_SYNC?.saveFicheImg?.(id, k, img) === false) { delete FP_IMG[id + '/' + k]; throw new Error('envoi'); } return k; };
const fpDropImg = (id, k) => { if (k) { delete FP_IMG[id + '/' + k]; window.RP_SYNC?.saveFicheImg?.(id, k, null); } };
document.addEventListener('change', async e => {
  const t = e.target, id = fpMine(); if (!id) return;
  if (t.type !== 'file') return fpInput(t, true);
  if (t.id !== 'fp-portrait' && t.id !== 'fp-gallery') return;
  const files = [...t.files], lab = t.closest('.fp-file'); if (!files.length) return;
  lab.classList.add('busy'); lab.firstChild.textContent = 'Envoi…'; t.disabled = true;
  let bad = 0;
  if (t.id === 'fp-portrait') { try { const k = await fpAddImg(id, files[0], 1000, 350e3), f = FICHES[id] ||= {}, old = fpStr(f.portrait); f.portrait = k; fpTouch(id, 'portrait', true); fpDropImg(id, old); } catch { bad++; } }
  else for (const file of files) { if (fpGal(FICHES[id]).length >= FP_GAL_MAX) break;
    try { const k = await fpAddImg(id, file, 1400, 450e3), f = FICHES[id] ||= {}; f.gallery = [...fpGal(f), { k, alt: '' }]; fpTouch(id, 'gallery', true); } catch { bad++; } }
  if (fpHere() === id) renderChar(id);
  if (bad) alert(bad > 1 ? `${bad} images n'ont pas pu être ajoutées : essaie en JPEG ou PNG.` : "Une image n'a pas pu être ajoutée : essaie en JPEG ou PNG.");
});
document.addEventListener('toggle', e => { const k = e.target.dataset?.fpFold; if (k) e.target.open ? fpOpen.add(k) : fpOpen.delete(k); }, true);
let fpBox = null, fpAt = 0;
const fpZoom = i => { const id = fpHere(), g = id ? fpGal(FICHES[id]) : []; if (!g.length) return;
  if (!fpBox) { fpBox = document.createElement('dialog'); fpBox.className = 'fp-box'; fpBox.innerHTML = '<img alt=""><button type="button" data-fp-nav="0" aria-label="Fermer">×</button><button type="button" data-fp-nav="-1" aria-label="Image précédente">‹</button><button type="button" data-fp-nav="1" aria-label="Image suivante">›</button>'; document.body.append(fpBox);
    fpBox.addEventListener('click', e => { const n = e.target.closest('[data-fp-nav]')?.dataset.fpNav; if (e.target === fpBox || n === '0') fpBox.close(); else if (n) fpZoom(fpAt + +n); });
    fpBox.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') fpZoom(fpAt - 1); if (e.key === 'ArrowRight') fpZoom(fpAt + 1); }); }
  fpAt = (i + g.length) % g.length; const im = fpBox.querySelector('img'), s = FP_IMG[id + '/' + g[fpAt].k]; if (!s) return; im.src = s; im.alt = fpStr(g[fpAt].alt);
  fpBox.classList.toggle('solo', g.length < 2); if (!fpBox.open) fpBox.showModal(); };
document.addEventListener('click', e => {
  const b = e.target.closest?.('.fp button'); if (!b) return; const d = b.dataset;
  if (d.fpZoom) return fpZoom(+d.fpZoom);
  const id = fpMine(); if (!id) return; const f = FICHES[id];
  if (d.fpEdit) { fpEdit.add(id); if (FICHES[id]) fpAgeFix(id, FICHES[id]); if (!FP_PARTS.some(k => fpOpen.has(id + ':e-' + k))) fpOpen.add(id + ':e-tete').add(id + ':e-id'); renderChar(id); return window.scrollTo({ top: 0 }); }
  if (d.fpDone) { fpFlush(id); fpEdit.delete(id); renderChar(id); return window.scrollTo({ top: 0 }); }
  if (d.fpIc) return fpPickIcon(d.fpIc, +d.fpI);
  if (d.fpRp) return fpImport(id);
  if (d.fpAdd) { const F = FICHES[id] ||= {}, k = d.fpAdd, L = FP_LISTS[k]; F[k] = [...fpRows(F, k), L.ic0 ? { ic: L.ic0 } : {}]; fpRedraw(id, k);
    return document.querySelector(`[data-fp-l="${k}"][data-fp-i="${F[k].length - 1}"][data-fp-c="${L.cols[0][0]}"]`)?.focus({ preventScroll: true }); }
  if (d.fpDel) { f[d.fpDel] = fpRows(f, d.fpDel).filter((_, i) => i !== +d.fpI); fpTouch(id, d.fpDel, true); return fpRedraw(id, d.fpDel); }
  if (d.fpNoport) { const old = f.portrait; f.portrait = ''; fpTouch(id, 'portrait', true); fpDropImg(id, old); return renderChar(id); }
  if (d.fpGdel) { const g = fpGal(f), [x] = g.splice(+d.fpGdel, 1); f.gallery = g; fpTouch(id, 'gallery', true); fpDropImg(id, x?.k); return renderChar(id); }
});
// Choix de l'icône d'une ligne : fenêtre commune, la famille de la liste en premier.
let fpIcBox = null, fpIcAt = null;
const fpPickIcon = (k, i) => { const id = fpMine(), L = FP_LISTS[k], r = id && fpRows(FICHES[id], k)[i]; if (!r) return;
  if (!fpIcBox) { fpIcBox = document.createElement('dialog'); fpIcBox.className = 'fp-box fp-icons'; fpIcBox.setAttribute('aria-label', "Choisir l'icône"); document.body.append(fpIcBox);
    fpIcBox.addEventListener('click', e => { const b = e.target.closest('[data-fp-set]'); if (b) { const a = fpIcAt; fpIcBox.close(); fpSetIcon(a, b.dataset.fpSet); } else if (e.target === fpIcBox || e.target.closest('[data-fp-nav]')) fpIcBox.close(); }); }
  const cur = Object.hasOwn(FP_IC_NAME, fpStr(r.ic)) ? r.ic : '', cell = (x, n, svg) => `<button type="button" data-fp-set="${x}" aria-pressed="${cur === x}">${svg}<span>${n}</span></button>`;
  fpIcAt = { id, k, i, r };
  fpIcBox.innerHTML = `<div class="fp-ic-head"><h2>Icône${fpStr(r.n).trim() ? ` : ${esc(fpStr(r.n).trim())}` : ''}</h2><button type="button" data-fp-nav="0" aria-label="Fermer">×</button></div><div class="fp-ic-body">
    ${[...FP_ICONS].sort((a, b) => (b[0] === L.ic) - (a[0] === L.ic)).map(([t, g], n) => `<h3>${t}</h3><div class="fp-ic-grid">${!n && !L.ic0 ? cell('', k === 'lieux' ? 'Automatique' : 'Sans icône', k === 'lieux' ? fpIc(k, { n: r.n }) : '<b aria-hidden="true">–</b>') : ''}${g.map(([x, l]) => cell(x, l, FP_SVG[x])).join('')}</div>`).join('')}</div>`;
  fpIcBox.showModal(); fpIcBox.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true }); };
const fpSetIcon = ({ id, k, i, r }, x) => { if (fpMine() !== id) return; const rows = fpRows(FICHES[id], k), n = rows.includes(r) ? rows.indexOf(r) : fpStr(rows[i]?.n) === fpStr(r.n) ? i : -1; if (n < 0) return;
  if (x) rows[n].ic = x; else delete rows[n].ic; FICHES[id][k] = rows; fpTouch(id, k, true); fpRedraw(id, k);
  document.querySelector(`[data-fp-ic="${k}"][data-fp-i="${n}"]`)?.focus({ preventScroll: true }); };

// Reprise d'une page du site « Fiches RP » de Nono (public, lu au moment de l'appui, jamais modifié) : seules les rubriques vides sont remplies.
// Dans une liste déjà remplie, seules les icônes manquantes (ou passe-partout) sont posées sur les lignes de même nom.
const FP_RP_URL = 'https://nonomisu.github.io/fiches-rp/', FP_RP = ['unegen'];
const FP_RP_NOIMG = [];   // les images marquées data-iloh="non" sur le site (moments de couple) ne sont jamais reprises
const FP_RP_LISTS = { passions: 'Passions et engagements', lieux: 'Lieux fréquentés', rumeurs: "Ce qu'on raconte", amours: 'Amours', famille: 'Famille', amities: 'Amitiés', pro: 'Professionnelles', froid: 'En froid', compagnons: 'Compagnons', aime: 'Aime', aimepas: "N'aime pas",
  comp: 'Compétences', armes: "Maîtrises d'arme", inv: 'Inventaire', resist: 'Résistances', bonus: 'Bonus de combat', malus: 'Malus' };
const FP_LABEL = { epithet: 'accroche', music: 'mood musical', race: 'race', born: 'date de naissance', age: 'âge', origine: 'origine', fonction: 'fonction', apparence: 'apparence', caractere: 'caractère', pv: 'PV', destin: 'points de destin', equip: 'équipement', stats: 'aptitudes', portrait: 'portrait', gallery: 'galerie' };
const fpSig = svg => svg ? [...svg.querySelectorAll('path,circle,rect,ellipse')].map(x => ['d', 'cx', 'cy', 'r', 'x', 'y', 'width'].map(a => x.getAttribute(a) || '').join(',')).join('|') : '';
const fpReadRP = (html, id) => {
  const doc = new DOMParser().parseFromString(html, 'text/html'), F = doc.querySelector(`.fiche[data-char="${id}"]`); if (!F) return null;
  const sigs = Object.fromEntries(Object.keys(FP_IC_NAME).map(k => [fpSig(new DOMParser().parseFromString(FP_SVG[k], 'text/html').querySelector('svg')), k]));
  const t = (e, br) => { if (!e || e.classList.contains('todo')) return ''; const c = e.cloneNode(true); c.querySelectorAll('.todo, .sr, .heart, svg').forEach(x => x.remove()); c.querySelectorAll('br').forEach(x => x.replaceWith('\u0001'));
    const s = c.textContent.replace(/\s+/g, ' ').replace(/ ?\u0001 ?/g, br || ' ').trim(); return s === '—' ? '' : s; };
  const own = e => { if (!e) return ''; const c = e.cloneNode(true); c.querySelectorAll('small, .tag, .mod-name').forEach(x => x.remove()); return t(c); };
  const out = {}, fact = n => [...F.querySelectorAll('.facts > div')].find(d => n.includes(d.querySelector('dt')?.textContent.trim()))?.querySelector('dd');
  out.epithet = t(F.querySelector('.epithet')).replace(/^«\s*|\s*»$/g, ''); out.music = fpUrl(F.querySelector('a.music-link')?.getAttribute('href'))?.href || '';
  out.race = t(fact(['Race'])); out.origine = t(fact(['Origine'])); out.fonction = t(fact(['Fonction', 'Métier']), '\n');
  const born = F.querySelector('.age[data-born]')?.dataset.born || ''; if (/^\d{4}-\d{2}-(\d{2})?$/.test(born)) out.born = born; else out.age = own(fact(['Âge']));
  for (const k of ['apparence', 'caractere']) out[k] = [...F.querySelectorAll(`section[id$="${k}"] > :not(h2)`)].map(x => t(x, '\n')).filter(Boolean).join('\n\n');
  F.querySelectorAll('.vitals li').forEach(l => { const k = { PV: 'pv', 'Points de destin': 'destin', 'Équipement': 'equip' }[l.querySelector('span')?.textContent.trim()]; if (k) out[k] = t(l.querySelector('b')); });
  F.querySelectorAll('.stats:not(.rows) .stat').forEach(l => { const k = FP_STATS.find(x => x[1] === l.querySelector('dt')?.textContent.trim().replace('Érudisme', 'Magie'))?.[0], v = own(l.querySelector('dd')), p = t(l.querySelector('dd small')); if (k && v) (out.stats ||= {})[k] = { v, ...(p ? { p } : {}) }; });
  const secs = [...F.querySelectorAll('.subgroup, .sheet-block')];
  for (const [k, title] of Object.entries(FP_RP_LISTS)) { const S = secs.find(x => x.querySelector('h3')?.textContent.trim() === title); if (!S) continue;
    out[k] = [...S.querySelectorAll('li:not(.todo), .stat')].map(l => { const st = l.querySelector('strong, dt'), small = t(l.querySelector('small')), tag = t(l.querySelector('.tag')), ic = sigs[fpSig(l.querySelector('svg'))] || (l.querySelector('.heart') ? 'coeur' : FP_LISTS[k].ic0);
      const r = k === 'rumeurs' ? { d: t(l) } : k === 'bonus' ? { v: tag, d: own(l) } : k === 'malus' ? { ...(ic ? { ic } : {}), v: tag, n: t(l.querySelector('.mod-name')).replace(/\.$/, ''), d: own(l) }
        : k === 'inv' ? { n: own(st || l), q: t(l.querySelector('dd') || l.querySelector('small')).replace(/^[×x]\s*/i, '') }
        : { ...(ic && FP_LISTS[k].ic ? { ic } : {}), n: own(st || l), d: small, ...(l.querySelector('dd') ? { v: t(l.querySelector('dd')) } : {}) };
      return Object.fromEntries(Object.entries(r).filter(([, v]) => v)); }).filter(r => fpFull(r, k)); }
  const src = i => { const u = i?.getAttribute('src') || ''; return /^[\w./-]+\.(jpe?g|png|webp)$/i.test(u) && !FP_RP_NOIMG.includes(u) && !i.closest('[data-iloh="non"]') ? u : ''; };
  out.portrait = src(F.querySelector('.portrait img')); out.gallery = [...F.querySelectorAll('.gallery img')].map(i => ({ u: src(i), alt: i.getAttribute('alt') || '' })).filter(g => g.u);
  return out; };
const fpNorm = v => fpStr(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^(le|la|les) |[^\p{L}\p{N} ]/gu, '').trim();
const fpSameName = (a, b) => { a = fpNorm(a); b = fpNorm(b); return !!a && !!b && (a === b || a.startsWith(b + ' ') || b.startsWith(a + ' ')); };
const fpHas = (f, k) => FP_LISTS[k] ? fpRows(f, k).some(r => fpFull(r, k)) : k === 'stats' ? Object.values(f.stats || {}).some(x => fpStr(x?.v) || fpStr(x?.p)) : k === 'gallery' ? fpGal(f).length > 0 : !!fpStr(f[k]).trim();
const fpRpBusy = new Set(), fpRpSay = {};
const fpImport = async id => {
  if (fpRpBusy.has(id) || !canFiche(id) || FICHES[id] === undefined && window.RP_SYNC?.watchFiche) return;
  fpRpBusy.add(id); fpRpSay[id] = ''; const show = () => { if (fpHere() === id) { renderChar(id); } }; show();
  const done = [], kept = []; let icons = 0, bad = 0;
  try {
    const get = async u => { const r = await fetch(FP_RP_URL + u, { cache: 'no-cache' }); if (!r.ok) throw new Error('fiche'); return r; };
    const R = fpReadRP(await (await get('')).text(), id); if (!R) throw new Error('fiche');
    const pics = { portrait: R.portrait, gallery: R.gallery }; delete R.portrait; delete R.gallery;
    const f = FICHES[id] ||= {};
    fpAgeFix(id, f);
    // Âge et date de naissance disent la même chose : si l'un est rempli, l'autre n'est pas ajouté.
    if (fpHas(f, 'age') && !fpHas(f, 'born')) { delete R.born; kept.push('age'); }
    for (const [k, v] of Object.entries(R)) { if (FP_LISTS[k] ? !v.length : k === 'stats' ? !v : !v) continue;
      if (k === 'inv' ? !invRows(id).length : !fpHas(f, k)) { if (k === 'inv') { const old = Object.entries(INV[id]?.items || {}).filter(([, x]) => x?.x).map(([y]) => [y, null]); if (old.length) invSave(id, Object.fromEntries(old)); }
        f[k] = v; fpTouch(id, k); done.push(k); continue; }
      if (!FP_LISTS[k] ? !fpSame(f[k], v) : !fpSame(fpClean(k, f[k]), v)) kept.push(k);
      if (!FP_LISTS[k]?.ic) continue;
      const rows = fpRows(f, k); let n = 0;
      for (const r of rows) { const m = v.find(x => fpSameName(x.n, r.n)), was = fpStr(r.ic); if (m?.ic && m.ic !== was && (!was || was === 'patte' || was === 'autre')) { r.ic = m.ic; n++; } }
      if (n) { icons += n; f[k] = rows; fpTouch(id, k); } }
    fpFlush(id);
    const pic = async (u, side, max) => fpAddImg(id, await (await get(u)).blob(), side, max);
    if (pics.portrait) { if (fpHas(f, 'portrait')) kept.push('portrait'); else try { const k = await pic(pics.portrait, 1000, 350e3), g = FICHES[id] ||= {}; if (fpHas(g, 'portrait')) fpDropImg(id, k); else { g.portrait = k; fpTouch(id, 'portrait', true); done.push('portrait'); } } catch { bad++; } }
    if (pics.gallery.length) { if (fpHas(FICHES[id], 'gallery')) kept.push('gallery'); else { let n = 0;
      for (const p of pics.gallery) { if (fpGal(FICHES[id]).length >= FP_GAL_MAX) break; try { const k = await pic(p.u, 1400, 450e3), g = FICHES[id] ||= {}; g.gallery = [...fpGal(g), { k, alt: p.alt }]; fpTouch(id, 'gallery', true); n++; } catch { bad++; } }
      if (n) done.push('gallery'); } }
    const names = a => [...new Set(a)].map(k => FP_LABEL[k] || FP_LISTS[k].t.toLowerCase()).join(', ');
    fpRpSay[id] = [done.length ? `Repris : ${names(done)}.` : 'Aucune rubrique vide à remplir.', icons ? `${icons} icône${icons > 1 ? 's' : ''} ajoutée${icons > 1 ? 's' : ''} à tes lignes.` : '',
      kept.length ? `Déjà rempli, laissé tel quel : ${names(kept)}.` : '', bad ? `${bad} image${bad > 1 ? 's' : ''} non reprise${bad > 1 ? 's' : ''} : réessaie plus tard.` : ''].filter(Boolean).join(' ');
  } catch { fpFlush(id); fpRpSay[id] = "La fiche RP n'a pas pu être lue. Vérifie ta connexion et réessaie."; }
  fpRpBusy.delete(id); show(); };
const FP_PARTS = ['tete', 'id', 'app', 'act', 'rel', 'jeu', 'gal'];

const b4wrap = () => { const b = document.querySelector('.wrap-btn'); if (b) { b.disabled = true; b.textContent = "Chargement de l’année…"; } };
function renderHistory(id) {
  const c = C.find(x => x.id === id), t = THEMES[c.theme], s = state[id];
  root.className = t.cls;
  const cur = s.cal || (s.cal = { y: rpDay.getFullYear(), m: rpDay.getMonth() });
  const { y, m } = cur, n = daysIn(y, m);
  if (window.RP_SYNC && !RP_SYNC.hasMonth(y, m)) RP_SYNC.loadMonth(y, m).then(() => { if (current === id && s.view === 'history') renderChar(id); });
  const days = Array.from({ length:n }, (_, i) => new Date(y, m, i + 1));
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;            // semaine commençant le lundi
  const sel = s.calSel && s.calSel.getMonth() === m && s.calSel.getFullYear() === y ? s.calSel : null;
  const selRec = sel && dayRecord(c, sel);
  const st = statsFor(c, days);
  const wrapOn = s.wrap;
  const wy = wrapYear();   // année du wrap (l'année écoulée en janvier)
  const yearDays = Array.from({ length: 366 }, (_, i) => new Date(wy, 0, 1 + i)).filter(d => d.getFullYear() === wy);
  const ws = wrapOn ? statsFor(c, yearDays) : null;
  const doneArcs = arcsOf(id).filter(a => a.done);
  const firstSnow = wrapOn && defaultCity(id) ? yearDays.find(d => d <= rpDay && snowCoverOn(defaultCity(id), d)) : null;

  const wrapSection = () => `
    <section>
      ${wrapBanner('')}
      <button type="button" class="btn wrap-btn" id="wrap-${id}">${wrapOn ? 'Masquer le wrap' : wrapReady() ? 'Revivre ' + wy : 'Aperçu du wrap ' + wy}</button>
      ${wrapReady() ? '' : `<p class="reserved">Aperçu secret : invisible pour tous jusqu'au 27 décembre à 14 h. <button type="button" class="link" id="simwrap-${id}">Simuler le 28 décembre</button></p>`}
      ${wrapOn ? `<article class="wrap">
        <p class="kicker">L'année ${wy} de</p>
        <h2 class="wrap-name">${c.name}</h2>
        <div class="wrap-big"><div><b>${ws.filled}</b><span>journées racontées</span></div>
          <div><b>${ws.trips}</b><span>voyages</span></div>
          <div><b>${doneArcs.length}</b><span>arcs bouclés</span></div></div>
        <dl class="stats-list">
          <div><dt>Ce qui l'a occupé</dt><dd>${listOf(ws.acts)}</dd></div>
          <div><dt>Là où on l'a vu</dt><dd>${listOf(ws.places)}</dd></div>
          <div><dt>Humeur de l'année</dt><dd>${listOf(ws.moods)}</dd></div>
          ${ws.hottest ? `<div><dt>Jour le plus chaud</dt><dd>${deg(ws.hottest.max)} le ${fmtDay(ws.hottest.d)}</dd></div>
          <div><dt>Jour le plus froid</dt><dd>${deg(ws.coldest.min)} le ${fmtDay(ws.coldest.d)}</dd></div>` : ''}
          ${firstSnow ? `<div><dt>Premier sol enneigé</dt><dd>${fmtDay(firstSnow)}</dd></div>` : ''}
          ${(ms => ms.length ? `<div><dt>Moments marquants</dt><dd>${ms.map(m => `${esc(m.type)}${m.with ? ' avec ' + esc(whoLabel(m.with)) : ''} (${fmtDay(new Date(...m.key.split('-').map((v, i) => i === 1 ? v - 1 : +v)))})`).join(', ')}</dd></div>` : '')(milestonesOf(id).filter(m => m.key.startsWith(wy + '-')))}
          ${doneArcs.length ? `<div><dt>Arcs bouclés</dt><dd>${doneArcs.map(a => esc(a.title)).join(', ')}</dd></div>` : ''}
        </dl>
        ${wrapExtrasHtml(c, wy)}
      </article>` : ''}
    </section>`;
  document.getElementById('view').innerHTML = `
    ${tabsHtml(id)}
    <header><p class="kicker">${t.glyph} ${c.groups.join(' · ')}</p><h1>${c.name}${c.surname ? `<small>${c.surname}</small>` : ''}</h1></header>
    <section>
      <div class="cal-head"><button type="button" class="btn" id="cal-prev" aria-label="Mois précédent">‹</button>
        <h2>${MONTHS[m]} ${y}</h2>
        <button type="button" class="btn" id="cal-next" aria-label="Mois suivant">›</button></div>
      <div class="cal" role="grid">
        ${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<span class="cal-dow">${d}</span>`).join('')}
        ${'<span></span>'.repeat(lead)}
        ${days.map(d => { const r = dayRecord(c, d), f = festivalFor(c, d, r || { real: sameDay(d, rpDay) }), bd = birthdaysOn(c.id, d).length, ms = milestonesOn(c.id, d).length;
          const ct = CONTRATS_DE.includes(id) ? ctBande(isoDay(d)) : ''; return `<button type="button" class="cal-day ${r ? 'filled' : ''} ${sameDay(d, rpDay) ? 'today' : ''} ${sel && sameDay(d, sel) ? 'sel' : ''} ${d > rpDay && !ct ? 'future' : ''}" data-day="${d.getDate()}" ${d > rpDay && !ct ? 'disabled' : ''}>
            <span class="n">${d.getDate()}</span>${r?.cond ? icon(r.cond.icon) : ''}${f ? '<i class="fest-dot"></i>' : ''}${bd ? '<i class="bday-dot"></i>' : ''}${ms ? '<i class="ms-mark">✦</i>' : ''}${ct}</button>`; }).join('')}
      </div>
      <p class="reserved cal-legend"><span class="key filled"></span> journée remplie · <i class="fest-dot"></i> fête · <i class="bday-dot"></i> anniversaire · <i class="ms-mark">✦</i> moment marquant${CONTRATS_DE.includes(id) ? ' · <i class="ct-bande"></i> contrat de chasse' : ''}</p>
      ${sel ? `<div class="day-detail">
        ${milestonesOn(id, sel).map(m => `<p class="milestone">${icon('ring')}<span>${esc(msLabel(m))}</span></p>`).join('')}
        ${selRec?.rp ? `<p class="where">${icon('star')}<span>Journée jouée en RP${isChar(selRec.rp) ? ' avec ' + esc(nameOf(selRec.rp)) : ''}</span></p>` : ''}
        <h3>${fmtDay(sel)}${specialDays(c, sel, selRec || { real: sameDay(sel, rpDay) }).map(x => ' · ' + esc(x)).join('')}</h3>
        ${CONTRATS_DE.includes(id) ? ctCalHtml(id, isoDay(sel)) : ''}
        ${selRec ? `
          ${selRec.mood ? `<p class="recap-mood small">${esc(selRec.mood)}</p>` : ''}
          ${selRec.faits ? `<p class="where">${icon('star')}<span>Faits notoires : ${esc(selRec.faits)}</span></p>` : ''}
          ${selRec.cond ? `<p class="where">${icon(selRec.cond.icon)}<span>${selRec.cond.label} · ${deg(selRec.cond.tp.max)} / ${deg(selRec.cond.tp.min)}</span></p>` : ''}
          ${selRec.place ? `<p class="where">${icon('pin')}<span>${esc(selRec.place)}</span></p>` : ''}
          ${selRec.acts.length ? `<p class="where">${icon('matin')}<span>${selRec.acts.map(a => esc(a + withTxt(selRec.withActs, a))).join(' · ')}</span></p>` : ''}
          ${seesNights(id) && (selRec.nightStates?.length || selRec.nightNote) ? `<p class="where">${icon('nuit')}<span>Nuit : ${esc([nightStatesText(id, selRec.nightStates, selRec.nightNotes, selRec.calmWith), selRec.nightNote].filter(Boolean).join(' · '))}</span></p>` : ''}
          ${statesLine(id, selRec.phys, selRec.notes, 'heartbeat')}${statesLine(id, selRec.mental, selRec.notes, 'brain')}
          ${selRec.trip ? `<p class="where">${icon('route')}<span>Voyage${selRec.tripInfo?.from ? ' : ' + esc(REGIONS[selRec.tripInfo.from]?.label || '') + (selRec.tripInfo.to ? ' → ' + esc(REGIONS[selRec.tripInfo.to]?.label || '') : '') : ''}${selRec.tripInfo && tripBits(selRec.tripInfo) ? ' · ' + esc(tripBits(selRec.tripInfo)) : ''}</span></p>` : ''}`
        : sel > rpDay ? '' : '<p class="reserved">Pas de fiche remplie ce jour-là.</p>'}
      </div>` : '<p class="reserved">Touche un jour pour revoir sa fiche.</p>'}
    </section>

    <section class="month-recap"><h2>Récap de ${MONTHS[m]}</h2>
      <dl class="stats-list">
        <div><dt>Journées remplies</dt><dd>${st.filled} / ${st.total}</dd></div>
        <div><dt>Activités phares</dt><dd>${listOf(st.acts)}</dd></div>
        <div><dt>Lieux fréquentés</dt><dd>${listOf(st.places)}</dd></div>
        <div><dt>Humeurs dominantes</dt><dd>${listOf(st.moods)}</dd></div>
        ${st.weather.length ? `<div><dt>Météo</dt><dd>${listOf(st.weather)}</dd></div>` : ''}
        ${st.hottest ? `<div><dt>Températures</dt><dd>de ${deg(st.coldest.min)} (${fmtDay(st.coldest.d)}) à ${deg(st.hottest.max)} (${fmtDay(st.hottest.d)})</dd></div>` : ''}
        ${st.phys.length ? `<div><dt>État physique</dt><dd>${listOf(st.phys)}</dd></div>` : ''}
        ${st.mental.length ? `<div><dt>État mental</dt><dd>${listOf(st.mental)}</dd></div>` : ''}
        ${st.trips ? `<div><dt>Voyages</dt><dd>${st.trips}</dd></div>` : ''}
      </dl>
    </section>

    ${!wrapVisible() ? '' : wrapSection()}`;
  bindTabs(id);
  document.getElementById('cal-prev').addEventListener('click', () => { cur.m--; if (cur.m < 0) { cur.m = 11; cur.y--; } s.calSel = null; renderChar(id); });
  document.getElementById('cal-next').addEventListener('click', () => { cur.m++; if (cur.m > 11) { cur.m = 0; cur.y++; } s.calSel = null; renderChar(id); });
  document.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => { s.calSel = new Date(y, m, +b.dataset.day); renderChar(id); }));
  document.getElementById('wrap-' + id)?.addEventListener('click', async () => { s.wrap = !s.wrap; if (s.wrap && window.RP_SYNC) { b4wrap(); await RP_SYNC.loadYear(wrapYear()); } renderChar(id); });
  document.getElementById('simwrap-' + id)?.addEventListener('click', async () => { simulateWrapDay = true; s.wrap = true; if (window.RP_SYNC) { b4wrap(); await RP_SYNC.loadYear(wrapYear()); } renderChar(id); });
}

// ---------- Sections de la journée : état physique, capture, arcs ----------
// ---------- Moments marquants (mariage, naissance…) : restent dans l'historique ----------
const MILESTONE_TYPES = ['Rencontre', 'Fiançailles', 'Mariage', 'Grossesse', 'Naissance', 'Séparation', 'Deuil', 'Autre'];
const SHARED_TYPES = ['Rencontre', 'Fiançailles', 'Mariage', 'Grossesse', 'Naissance', 'Séparation'];
const MILESTONES = {};   // id → [{ key, type, note, with }]
const milestonesOf = id => (MILESTONES[id] ||= []);
const milestonesOn = (id, d) => milestonesOf(id).filter(m => m.key === keyOf(d));
const msLabel = m => `${m.type}${m.with ? ' avec ' + whoLabel(m.with) : ''}${m.note ? ' — ' + m.note : ''}`;
// Ce qui se passe aujourd'hui autour du personnage (fêtes, anniversaires).
// Haut de fiche : moments marquants, évènements de groupe et évènements sur mesure du jour.
const headEvents = c => [
  ...milestonesOn(c.id, rpDay).map(m => ['ring', msLabel(m)]),
  ...eventsFor(c).filter(e => e.today).map(e => ['flag', e.label]),
  ...(state[c.id].dayEvents || []).map(x => ['star', x]),
].map(([ic, x]) => `<span class="fest">${icon(ic)}${esc(x)}</span>`).join('');
const dayHighlights = c => [
  ...(f => f ? [['star', f.name]] : [])(inEorzeaToday(c.id) ? festivalOn(rpDay) : null),
  ...birthdaysOn(c.id, rpDay).map(x => ['cake', x]),
].map(([ic, x]) => `<p class="where">${icon(ic)}<span>${esc(x)}</span></p>`).join('');
const milestoneSection = (id, inner) => {
  const s = state[id], today = milestonesOn(id, rpDay), p = partnerOf(id);
  return `${inner ? '' : '<section><h2>Moment marquant</h2>'}
    ${today.map((m, i) => `<p class="milestone">${icon('ring')}<span>${esc(msLabel(m))}</span><button type="button" class="link small" data-ms-del="${i}" aria-label="Retirer">×</button></p>`).join('')}
    ${s.msOpen ? `<div class="event-form">
        <div class="place-list" role="group" aria-label="Type">${MILESTONE_TYPES.map(t => `<button type="button" data-ms-type="${t}" aria-pressed="${s.msType === t}">${t}</button>`).join('')}</div>
        <input type="text" id="ms-note-${id}" placeholder="Précisions (facultatif)">
        ${p && SHARED_TYPES.includes(s.msType) ? `<label class="check-inline"><input type="checkbox" id="ms-with-${id}" checked> Avec ${nameOf(p)} (ajouté aussi sur sa fiche)</label>` : ''}
        <div class="special-row"><button type="button" class="btn" id="ms-save-${id}" ${s.msType ? '' : 'disabled'}>Enregistrer</button><button type="button" class="link ico-btn" id="ms-cancel-${id}" title="Annuler" aria-label="Annuler">${icon('cross')}</button></div>
      </div>` : `<button type="button" class="link alert-add ico-btn" id="ms-add-${id}" title="Noter un moment marquant (mariage, naissance…)" aria-label="Noter un moment marquant">${icon('plus')}${icon('ring')}</button>`}
  ${inner ? '' : '</section>'}`;
};
const bindMilestones = id => {
  const s = state[id];
  document.getElementById('ms-add-' + id)?.addEventListener('click', () => { s.msOpen = true; s.msType = null; renderChar(id); });
  document.getElementById('ms-cancel-' + id)?.addEventListener('click', () => { s.msOpen = false; renderChar(id); });
  document.querySelectorAll('[data-ms-type]').forEach(b => b.addEventListener('click', () => {
    const note = document.getElementById('ms-note-' + id)?.value || ''; s.msType = b.dataset.msType; renderChar(id);
    const el = document.getElementById('ms-note-' + id); if (el) el.value = note;
  }));
  document.getElementById('ms-save-' + id)?.addEventListener('click', () => {
    const note = document.getElementById('ms-note-' + id).value.trim(), withP = document.getElementById('ms-with-' + id)?.checked ? partnerOf(id) : null;
    const key = keyOf(rpDay);
    milestonesOf(id).push({ key, type: s.msType, note, with: withP });
    if (withP) { milestonesOf(withP).push({ key, type: s.msType, note, with: id });
      notify(id, withP, (MS_NEWS[s.msType] || ((a, b) => `Moment marquant pour ${a} et ${b} : ${s.msType.toLowerCase()}`))(nameOf(withP), nameOf(id)), 'ms:' + key + ':' + s.msType + ':' + [id, withP].sort().join('+')); }
    s.msOpen = false; renderChar(id);
  });
  document.querySelectorAll('[data-ms-del]').forEach(b => b.addEventListener('click', () => {
    const m = milestonesOn(id, rpDay)[+b.dataset.msDel];
    MILESTONES[id] = milestonesOf(id).filter(x => x !== m);
    if (m.with && isChar(m.with)) MILESTONES[m.with] = milestonesOf(m.with).filter(x => !(x.key === m.key && x.type === m.type && x.with === id));
    renderChar(id);
  }));
};
// « Avec qui ? » pour la nuit calme.
const calmWithPicker = (id, scope) => {
  const cur = scope === 'next' ? calmWithOf(id) : prevEntry(id)?.calmWith || null;
  const chips = [partnerOf(id)].filter(Boolean);
  const others = C.filter(x => x.id !== id && !chips.includes(x.id));
  return `<div class="place-list calm-with" role="group" aria-label="Avec qui ?">
      ${chips.map(w => `<button type="button" data-calm-with="${esc(w)}" data-calm-scope="${scope}" aria-pressed="${cur === w}">${esc(whoLabel(w))}</button>`).join('')}
      <button type="button" data-calm-with="" data-calm-scope="${scope}" aria-pressed="${!cur}">Seul·e</button>
      <select data-calm-select="${scope}" aria-label="Autre personnage"><option value="">Autre…</option>${others.map(x => `<option value="${x.id}" ${cur === x.id ? 'selected' : ''}>${x.name}</option>`).join('')}</select>
    </div>
    ${scope === 'next' && cur && isChar(cur) ? `<p class="reserved">Cochée aussi sur la fiche ${deName(nameOf(cur))}.</p>` : ''}`;
};
// Repliées par défaut pour gagner de la place ; le titre rappelle ce qui est coché. État gardé sur l'appareil.
const NIGHT_OPEN = (() => { try { return new Set(JSON.parse(localStorage.getItem('rp-night-open') || '[]')); } catch { return new Set(); } })();
const setNightOpen = (k, on) => { on ? NIGHT_OPEN.add(k) : NIGHT_OPEN.delete(k); try { localStorage.setItem('rp-night-open', JSON.stringify([...NIGHT_OPEN])); } catch {} };
const nightChips = (id, set, attr, question, notes = {}) => { const k = id + ':' + attr, scope = attr === 'data-prev-night' ? 'prev' : 'next';
  const on = [...NIGHT_STATES.filter(x => set.has(x)).map(x => x === 'Nuit calme' ? calmLabel(id, scope === 'next' ? calmWithOf(id) : prevEntry(id)?.calmWith) : physLabel(id, x))];
  return `<details class="night-more" data-night-fold="${k}" ${NIGHT_OPEN.has(k) ? 'open' : ''}>
    <summary>${icon('nuit')}<span>${question}${on.length ? ` <small>· ${esc(on.join(', '))}</small>` : ''}</span></summary>
    <div class="night-kind"><h4 class="chrono-sub">Type de nuit</h4>
      <div class="night-kind-pick"><label class="act night"><input type="checkbox" ${attr}="Nuit calme" ${set.has('Nuit calme') ? 'checked' : ''}>${icon(NIGHT_ICON['Nuit calme'])}<span>${esc(physLabel(id, 'Nuit calme'))}</span></label></div>
      ${set.has('Nuit calme') ? nightNoteInput(id, scope, 'Nuit calme', notes['Nuit calme']) + calmWithPicker(id, scope) : ''}</div>
    <div class="night-extra"><h4 class="chrono-sub">Et aussi… <small>(cumulables)</small></h4>
      ${NIGHT_STATES.filter(x => x !== 'Nuit calme').map(x => `<label class="act night"><input type="checkbox" ${attr}="${esc(x)}" ${set.has(x) ? 'checked' : ''}>${icon(NIGHT_ICON[x])}<span>${esc(physLabel(id, x))}</span></label>${set.has(x) ? nightNoteInput(id, scope, x, notes[x]) : ''}${x === 'Nuit calme' && set.has(x) ? calmWithPicker(id, scope) : ''}`).join('')}</div>
  </details>`; };
const prevNightBlock = id => {
  const s = state[id], n = prevNight(id);
  const filled = n.states.length || n.note || Object.values(n.notes).some(Boolean);
  const head = `<h3 class="chrono-h">Nuit précédente <small>${fmtDay(prevDay())}</small></h3>`;
  if (filled && !s.prevEdit) return `<div class="chrono-part">${head}${prevNightLine(id).replace('Nuit précédente : ', '')}
    <p class="reserved">Reprise de la nuit à venir de la veille. <button type="button" class="link small ico-btn" id="prev-edit-${id}" title="Modifier" aria-label="Modifier">${icon('pencil')}</button></p></div>`;
  return `<div class="chrono-part">${head}
    ${nightChips(id, new Set(n.states), 'data-prev-night', 'Comment s\'est passée la nuit ?', n.notes)}
    ${filled ? `<button type="button" class="link small ico-btn" id="prev-done-${id}" title="Terminé" aria-label="Terminé">${icon('check')}</button>` : ''}</div>`;
};
const statesBlock = id => { const s = state[id]; s.phys ||= new Set(); s.mental ||= new Set(); s.stateNotes ||= {};
  const group = (title, list, set, attr) => `<h3 class="state-h">${icon(title === 'État physique' ? 'heartbeat' : 'brain')}${title}</h3>
    <div class="place-list" role="group" aria-label="${title}">${list.map(p => `<button type="button" ${attr}="${p}" aria-pressed="${set.has(p)}">${esc(physLabel(id, p))}</button>`).join('')}</div>
    ${list.filter(p => set.has(p)).map(p => `<input type="text" class="state-note" data-state-note="${p}" placeholder="${esc(physLabel(id, p))} : ${STATE_HINT[p] ? `à préciser (ex. : ${STATE_HINT[p]})` : 'précision (facultatif)'}" value="${esc(s.stateNotes[p] || '')}">`).join('')}`;
  return group('État physique', PHYS, s.phys, 'data-phys') + group('État mental', MENTAL, s.mental, 'data-mental'); };
const shotSection = id => { const s = state[id];
  return `<section><h2>Capture du jour</h2>
    ${shotOf(id) ? `<figure class="shot"><img src="${shotOf(id)}" alt="Capture du jour de ${esc(C.find(x => x.id === id).name)}"><figcaption><button type="button" class="link ico-btn" id="shot-off-${id}" title="Retirer la capture" aria-label="Retirer la capture">${icon('minus')}</button></figcaption></figure>`
      : `<label class="btn file-btn">${icon('camera')}Joindre une capture<input type="file" id="shot-${id}" accept="image/*" hidden></label>`}
  </section>`; };
const arcsSection = id => {
  const s = state[id], list = arcsOf(id), open = list.filter(a => !a.done), done = list.filter(a => a.done);
  const arcHtml = a => `<div class="arc ${a.done ? 'done' : ''}">
      <div class="arc-head">
        ${s.arcEdit === a.id ? `<input type="text" id="arc-title-${a.id}" value="${esc(a.title)}"><button type="button" class="btn" data-arc-save="${a.id}">OK</button>`
          : `<label class="check-inline arc-title"><input type="checkbox" data-arc-done="${a.id}" ${a.done ? 'checked' : ''}><b>${esc(a.title)}</b></label>
             <span class="arc-progress">${a.steps.filter(x => x.done).length}/${a.steps.length}</span>
             <button type="button" class="link ico-btn" data-arc-edit="${a.id}" title="Modifier" aria-label="Modifier">${icon('pencil')}</button>
             ${s.arcDel === a.id ? `<button type="button" class="link danger" data-arc-del-ok="${a.id}">Confirmer la suppression</button>` : `<button type="button" class="link ico-btn" data-arc-del="${a.id}" title="Supprimer" aria-label="Supprimer">${icon('trash')}</button>`}`}
      </div>
      <ul class="arc-steps">${a.steps.map((st, i) => `<li><label class="check-inline"><input type="checkbox" data-step="${a.id}:${i}" ${st.done ? 'checked' : ''}> ${esc(st.t)}</label>
        <button type="button" class="link small" data-step-del="${a.id}:${i}" aria-label="Retirer l'étape">×</button></li>`).join('')}</ul>
      ${a.done ? '' : `<div class="special-row"><input type="text" id="step-new-${a.id}" placeholder="Nouvelle étape"><button type="button" class="btn" data-step-add="${a.id}">+</button></div>`}
    </div>`;
  return `<section><h2>Arcs narratifs</h2>
    ${open.length ? open.map(arcHtml).join('') : '<p class="reserved">Aucun arc en cours.</p>'}
    <div class="special-row"><input type="text" id="arc-new-${id}" placeholder="Nouvel arc (ex. : Retrouver le masque volé)"><button type="button" class="btn" id="arc-add-${id}">Créer</button></div>
    ${done.length ? `<details class="arcs-done"><summary>Arcs terminés (${done.length})</summary>${done.map(arcHtml).join('')}</details>` : ''}
  </section>`;
};
const bindDaySections = id => {
  const s = state[id], list = arcsOf(id), find = aid => list.find(a => a.id === aid);
  document.querySelectorAll('[data-phys]').forEach(b => b.addEventListener('click', () => {
    const p = b.dataset.phys;
    if (s.phys.has(p)) { s.phys.delete(p); delete s.stateNotes[p]; }
    else { if (p === 'En forme') [...s.phys].forEach(x => { s.phys.delete(x); delete s.stateNotes[x]; }); else s.phys.delete('En forme'); s.phys.add(p); }
    renderChar(id);
  }));
  document.querySelectorAll('[data-mental]').forEach(b => b.addEventListener('click', () => {
    const p = b.dataset.mental;
    if (s.mental.has(p)) { s.mental.delete(p); delete s.stateNotes[p]; }
    else { MENTAL_EXCL.filter(g => g.includes(p)).flat().forEach(x => { s.mental.delete(x); delete s.stateNotes[x]; }); s.mental.add(p); }
    renderChar(id);
  }));
  document.querySelectorAll('[data-state-note]').forEach(i => i.addEventListener('input', () => { s.stateNotes[i.dataset.stateNote] = i.value.trim(); }));
  document.getElementById('shot-' + id)?.addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    compressShot(f).then(img => { SHOTS[id] = img; window.RP_SYNC?.saveShot?.(id, img); renderChar(id); }, () => alert("Image illisible : essaie une capture en JPEG ou PNG."));
  });
  document.getElementById('shot-off-' + id)?.addEventListener('click', () => { SHOTS[id] = null; window.RP_SYNC?.saveShot?.(id, null); renderChar(id); });
  document.getElementById('arc-add-' + id)?.addEventListener('click', () => {
    const v = document.getElementById('arc-new-' + id).value.trim(); if (!v) return;
    list.push({ id:'arc-' + (arcSeq++), title:v, done:false, steps:[] }); renderChar(id);
  });
  document.querySelectorAll('[data-arc-done]').forEach(cb => cb.addEventListener('change', e => { find(cb.dataset.arcDone).done = e.target.checked; renderChar(id); }));
  document.querySelectorAll('[data-arc-edit]').forEach(b => b.addEventListener('click', () => { s.arcEdit = b.dataset.arcEdit; renderChar(id); }));
  document.querySelectorAll('[data-arc-save]').forEach(b => b.addEventListener('click', () => {
    const v = document.getElementById('arc-title-' + b.dataset.arcSave).value.trim(); if (v) find(b.dataset.arcSave).title = v;
    s.arcEdit = null; renderChar(id);
  }));
  document.querySelectorAll('[data-arc-del]').forEach(b => b.addEventListener('click', () => { s.arcDel = b.dataset.arcDel; renderChar(id); }));
  document.querySelectorAll('[data-arc-del-ok]').forEach(b => b.addEventListener('click', () => {
    list.splice(list.findIndex(a => a.id === b.dataset.arcDelOk), 1); s.arcDel = null; renderChar(id);
  }));
  document.querySelectorAll('[data-step]').forEach(cb => cb.addEventListener('change', e => {
    const [aid, i] = cb.dataset.step.split(':'); find(aid).steps[+i].done = e.target.checked; renderChar(id);
  }));
  document.querySelectorAll('[data-step-del]').forEach(b => b.addEventListener('click', () => {
    const [aid, i] = b.dataset.stepDel.split(':'); find(aid).steps.splice(+i, 1); renderChar(id);
  }));
  document.querySelectorAll('[data-step-add]').forEach(b => b.addEventListener('click', () => {
    const aid = b.dataset.stepAdd, v = document.getElementById('step-new-' + aid).value.trim(); if (!v) return;
    find(aid).steps.push({ t:v, done:false }); renderChar(id);
  }));
};

let navCentered = null;   // page pour laquelle la liste a déjà été centrée
function renderNav() {
  const list = document.getElementById('navList');
  const visible = C.filter(shown);
  let html = `<li><button type="button" class="chip" id="nav-home" style="${vars(THEMES.yokai)}" data-go="home" ${current==='home'?'aria-current="true"':''}><span class="g" aria-hidden="true">${ONIBI}</span>Compendium</button></li>`;
  const seen = new Set();
  GROUPS.forEach(g => {
    const members = visible.filter(c => c.groups.includes(g));
    if (!members.length) return;
    html += `<li class="nav-group">${g}</li>`;
    members.forEach(c => {
      const t = THEMES[c.theme], dup = seen.has(c.id); seen.add(c.id);
      html += `<li class="${dup?'dup':''}"><button type="button" class="chip" id="nav-${c.id}-${g}" style="${vars(t)}" data-go="${c.id}" ${current===c.id?'aria-current="true"':''}><span class="g" aria-hidden="true">${t.glyph}</span>${c.name}${myNews().some(n => !n.read && n.charId === c.id) ? '<span class="news-dot" aria-label="nouvelle"></span>' : ''}<span class="dot ${state[c.id].done || rpPlayed[c.id] ? 'done' : ''}" aria-label="${state[c.id].done ? 'terminé' : rpPlayed[c.id] ? 'jouée en RP' : 'à faire'}"></span></button></li>`;
    });
  });
  list.innerHTML = html;
  // Centre le personnage actif dans la barre de puces, en ne faisant défiler QUE la barre (jamais la page).
  // Seulement quand on change de page : un simple réaffichage (données reçues, envoi Discord…) ne touche pas
  // à la position de la liste, que l'on peut faire défiler librement.
  if (navCentered === current) return;
  navCentered = current;
  const cur = list.querySelector('[aria-current="true"]');
  for (let el = cur?.parentElement; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    const st = getComputedStyle(el), r = el.getBoundingClientRect(), cr = cur.getBoundingClientRect();
    if (/(auto|scroll)/.test(st.overflowX) && el.scrollWidth > el.clientWidth) el.scrollLeft += (cr.left + cr.width / 2) - (r.left + r.width / 2);
    if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight) el.scrollTop += (cr.top + cr.height / 2) - (r.top + r.height / 2);
  }
}


const FX_PREF = 'rp-anim-meteo';
const fxWanted = () => { try { return localStorage.getItem(FX_PREF) !== 'off'; } catch { return true; } };
const fxReduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const rnd = (a, b) => a + Math.random() * (b - a);
document.addEventListener('visibilitychange', () => { if (!document.hidden && current === 'home') spStart(); });
try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { if (current === 'home') spStart(); }); } catch {}
document.addEventListener('change', e => { if (e.target.id !== 'fx-toggle') return;
  try { localStorage.setItem(FX_PREF, e.target.checked ? 'on' : 'off'); } catch {} spStart(); });
const fxToggleHtml = () => `<label class="check-inline fx-toggle"><input type="checkbox" id="fx-toggle" ${fxWanted() ? 'checked' : ''} ${fxReduced() ? 'disabled' : ''}> Lueurs et lucioles dans le fond${fxReduced() ? ' <small>(coupée : l\'appareil demande moins d\'animations)</small>' : ''}</label>`;

// ---------- Fond du Compendium : lueurs et lucioles (choix de Nono : aucune autre animation) ----------
// Un canvas fixe, derrière toute la page (z-index négatif) : aucun clic capté, aucune place prise.
// 30 images par seconde au plus ; arrêt quand l'appli n'est pas à l'écran, hors de l'accueil, ou si l'appareil demande moins d'animations.
const SP = { cv: null, c: null, raf: 0, last: 0, t: 0, flies: [], glows: [] };
const spLight = (c, x, y, r, a, rgb) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const spFrame = now => { const cv = SP.cv;
  if (!cv?.isConnected || current !== 'home' || document.hidden) { SP.raf = 0; return; }
  SP.raf = requestAnimationFrame(spFrame); if (now - SP.last < 31) return;
  const dt = Math.min(.08, (now - (SP.last || now)) / 1000), w = innerWidth, h = innerHeight, dpr = Math.min(1.5, devicePixelRatio || 1), c = SP.c; SP.last = now; SP.t += dt;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.globalCompositeOperation = 'lighter';
  // lueurs : trois nappes très lentes
  while (SP.glows.length < 3) SP.glows.push({ x: rnd(0, 1), y: rnd(.1, .9), r: rnd(.3, .5), t: rnd(0, 6.3), s: rnd(.05, .11) });
  for (const g of SP.glows) { const a = SP.t * g.s + g.t; spLight(c, w * (g.x + .16 * Math.sin(a)), h * (g.y + .14 * Math.cos(a * 1.3)), Math.max(w, h) * g.r, .1 + .04 * Math.sin(a * 3), '47,158,152'); }
  // lucioles
  while (SP.flies.length < (w > 900 ? 26 : 14)) SP.flies.push({ x: rnd(0, w), y: rnd(0, h), r: rnd(1.1, 2.1), t: rnd(0, 6.3), sp: rnd(.4, 1.1), vx: rnd(-9, 9), vy: rnd(-7, 5), c: Math.random() < .6 ? '244,226,150' : '143,230,222' });
  c.globalAlpha = 1;
  SP.flies = SP.flies.filter(p => { p.t += dt * p.sp; p.x += (p.vx + Math.sin(p.t * 1.3) * 9) * dt; p.y += (p.vy + Math.cos(p.t) * 7) * dt;
    const a = .1 + .75 * Math.max(0, Math.sin(p.t * 1.6)); spLight(c, p.x, p.y, p.r * 7, a * .55, p.c); c.fillStyle = `rgba(255,252,226,${a})`; c.beginPath(); c.arc(p.x, p.y, p.r * .75, 0, 6.3); c.fill();
    return p.x > -30 && p.x < w + 30 && p.y > -30 && p.y < h + 30; });
};
const spOff = () => { cancelAnimationFrame(SP.raf); SP.raf = 0; SP.cv?.remove(); root.classList.remove('esprits'); };
const spStart = () => { if (current !== 'home' || !fxWanted() || fxReduced()) return spOff();
  if (!SP.cv) { SP.cv = Object.assign(document.createElement('canvas'), { className: 'sp-fx' }); SP.cv.setAttribute('aria-hidden', 'true'); SP.c = SP.cv.getContext('2d'); }
  if (!SP.cv.isConnected) document.body.prepend(SP.cv); root.classList.add('esprits');
  if (!SP.raf && !document.hidden) { SP.last = 0; SP.raf = requestAnimationFrame(spFrame); } };

// ---------- Compte à rebours (accueil) : un nombre de jours qui baisse de 1 à chaque journée RP ----------
// shared/countdown = { text, end (AAAA-MM-JJ, le jour où il arrive à 0), at, by } ou { off: true } une fois retiré par l'admin.
let COUNTDOWN = null;   // null : aucun compte à rebours
const cdView = { del: false, form: false };
const cdNow = () => COUNTDOWN && !COUNTDOWN.off ? COUNTDOWN : null;
const cdLeft = c => Math.round((new Date(c.end + 'T12:00:00') - new Date(isoDay(rpDay) + 'T12:00:00')) / 864e5);
const countdownHtml = () => { const c = cdNow(), adm = isAdminMe();
  if (!c) return adm ? (cdView.form ? `<div class="cd-form"><input type="number" id="cd-days" min="1" max="999" value="23" aria-label="Nombre de jours">
      <input type="text" id="cd-text" maxlength="120" value="" placeholder="avant la prochaine lune" aria-label="Texte">
      <button type="button" class="btn small" id="cd-start">Lancer le compte à rebours</button><button type="button" class="link small" data-cd-form="0">Annuler</button></div>`
    : `<p class="cd-admin"><button type="button" class="link small" data-cd-form="1">${icon('plus')}Compte à rebours</button></p>`) : '';
  const n = cdLeft(c);
  return `<section class="countdown${n <= 3 ? ' urgent' : ''}" aria-live="polite">${icon('hourglass')}
    ${c.full ? `<div class="cd-full"><p>${esc(c.text)}</p>${n > 0 ? `<p class="cd-sub"><b>${n}</b> jour${n > 1 ? 's' : ''} ${esc(c.until || '')}</p>` : `<p class="cd-sub cd-done">${esc(c.done || '')}</p>`}</div>`
      : `<p>${n > 0 ? `<b>${n}</b> <span>jour${n > 1 ? 's' : ''} ${esc(c.text)}</span>` : `<span class="cd-done">${esc(c.done || 'Le compte à rebours est terminé.')}</span>`}</p>`}
    ${adm ? `<span class="cd-tools">${cdView.del ? `<button type="button" class="link small danger" id="cd-off">Retirer le compte à rebours</button> <button type="button" class="link small" data-cd-del="0">Annuler</button>`
      : `<button type="button" class="link small" data-cd-del="1" title="Retirer le compte à rebours">Retirer</button>`}</span>` : ''}</section>`; };
document.addEventListener('click', e => { const t = e.target; if (current !== 'home') return;
  const d = t.closest('[data-cd-del]'); if (d) { cdView.del = d.dataset.cdDel === '1'; return evRefresh(); }
  const f = t.closest('[data-cd-form]'); if (f) { cdView.form = f.dataset.cdForm === '1'; return evRefresh(); }
  if (t.closest('#cd-off') && isAdminMe()) { COUNTDOWN = { off: true, at: Date.now(), by: me }; cdView.del = false; window.RP_SYNC?.setCountdown?.(COUNTDOWN); return evRefresh(); }
  if (t.closest('#cd-start') && isAdminMe()) { const n = Math.max(1, Math.min(999, parseInt(document.getElementById('cd-days').value, 10) || 0)), txt = document.getElementById('cd-text').value.trim().replace(/\s+/g, ' ');
    if (!txt) return document.getElementById('cd-text').focus();
    const end = new Date(rpDay); end.setDate(end.getDate() + n);
    COUNTDOWN = { text: txt, end: isoDay(end), at: Date.now(), by: me }; cdView.form = false; window.RP_SYNC?.setCountdown?.(COUNTDOWN); return evRefresh(); }
});
// ---------- Capture du jour : enregistrée (compressée) à côté de la fiche, dans days/{perso}/months/{AAAA-MM-JJ}~shot ----------
// Fiches recopiées : la capture vient de Journée RP (recopiée par le service du VPS) ; les autres : enregistrée ici.
const SHOTS = {};
const shotOf = id => SHOTS[id] || null;
// Plus grand côté 1400 px, JPEG ; on réduit jusqu'à rester sous ~600 Ko (une fiche Firestore est limitée à 1 Mo).
const compressShot = (file, side0 = 1400, max = 600e3) => new Promise((ok, ko) => { const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => { URL.revokeObjectURL(url); let side = side0, q = .8, out = '';
    for (let i = 0; i < 8; i++) { const k = Math.min(1, side / Math.max(im.width, im.height)), cv = document.createElement('canvas');
      cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      out = cv.toDataURL('image/jpeg', q); if (out.length < max) break; side *= .8; q = Math.max(.55, q - .07); }
    ok(out); };
  im.onerror = () => { URL.revokeObjectURL(url); ko(new Error('image')); }; im.src = url; });
function renderHome() {
  ctNews();
  setTimeout(birthdayNews, 0);
  root.className = 't-yokai';
  const visible = C.filter(shown);
  document.getElementById('view').innerHTML = `
    <p class="session">Connecté : ${PLAYER_NAME[me]} · <button type="button" class="link" id="signout">Se déconnecter</button></p>
    <header class="comp-head"><p class="kicker">${ONIBI} ${APP_NAME}</p><h1>Compendium</h1><p class="date">${today}<br>${eorzeaDate}</p>${(f => f ? `<p class="fest home-fest">${icon('star')}En Eorzea : ${f.name}</p>` : '')(festivalOn(rpDay))}</header>
    ${actuBandHtml()}
    <nav class="comp-nav" aria-label="Rubriques du Compendium">
      ${[['data-go="journal"', 'book', 'Journal des entités', (n => n ? `${n} Yokai${n > 1 ? 's' : ''}` : 'Aucun Yokai')(entites().length)], ['data-go="profils"', 'users', 'Profils', `${C.length} chasseurs`],
        ['data-go="events"', 'torii', 'Évènements RP', (n => n ? `${n} à venir` : 'Rien de prévu')(activeEvents().length)], ['data-go="enquetes"', 'lantern', 'Enquêtes', 'Pistes communes'], ['data-go="actualites"', 'scroll', 'Actualités', (n => n ? `${n} en ce moment` : 'Rien de neuf')(actuLive().length)], ['data-open-page="search"', 'search', 'Rechercher', 'Dans les journées']]
        .map(([at, ic, t, n]) => `<button type="button" class="comp-tile" ${at}>${icon(ic)}<span><b>${t}</b><small>${n}</small></span></button>`).join('')}
    </nav>
    ${countdownHtml()}
    ${((unread, day) => `<section class="news"><h2>${icon('bell')}Nouvelles${unread.length ? ` <span class="badge">${unread.length}</span>` : ''}</h2>
      ${unread.length ? `<ul>${unread.slice(0, 8).map(n => `<li class="unread ${newsKind(n)}">${newsLink(n, esc(n.text))}</li>`).join('')}</ul>
      <button type="button" class="link ico-btn" id="news-read" title="Tout marquer comme lu" aria-label="Tout marquer comme lu">${icon('checks')}</button>` : '<p class="reserved">Rien de nouveau pour l\'instant.</p>'}
      <details class="news-day"${newsDayOpen ? ' open' : ''}><summary>Nouvelles du jour (${day.length})</summary>
        ${day.length ? `<ul>${day.map(n => `<li class="${n.read ? '' : 'unread'} ${newsKind(n)}">${newsLink(n, `<small>${newsHour(n)}</small> ${esc(n.text)}`)}</li>`).join('')}</ul>` : '<p class="reserved">Aucune nouvelle depuis 5 h ce matin.</p>'}</details>
      </section>`)(myNews().filter(n => !n.read), newsOfToday())}
    ${groupEventsHtml()}
    ${homeProjectsHtml()}
    ${wrapBanner(`<div class="wrap-open">${C.filter(c => c.player === me).map(c => `<button type="button" class="btn" data-wrap-open="${c.id}">${c.name}</button>`).join('')}</div>`)}
    <div class="grid">
      ${visible.map(c => { const t = THEMES[c.theme]; const s = state[c.id];
        return `<button type="button" class="card" id="card-${c.id}" style="${vars(t)}" data-go="${c.id}">
          <span class="grp">${t.glyph} ${c.groups.join(' · ')}</span><span class="name">${c.name}</span>
          ${(w => w ? `<span class="wx">${icon(w.icon)}${w.label}</span>` : '')(weatherFor(c.id))}
          ${alerts[c.id] ? `<span class="card-alert">${icon('warn')}${esc(alerts[c.id])}</span>` : ''}
          <span class="state ${s.done || rpPlayed[c.id] ? 'done' : ''}">${s.done ? '✓ Terminé' : rpPlayed[c.id] ? '✓ Jouée en RP' : (s.mood || s.checked.size || s.trip ? 'En cours' : 'À remplir')}</span></button>`; }).join('')}
    </div>
    ${fxToggleHtml()}
    ${window.RP_PUSH ? RP_PUSH.html() : ''}
    ${isAdminMe() && window.RP_DISCORD ? RP_DISCORD.settingsHtml() : ''}
    ${window.RP_ADMIN_UI ? RP_ADMIN_UI.html() : ''}`;
  spStart();
}

// Réaffichage sans saut de page : la hauteur est gardée pendant le remplacement, et l'élément touché
// (case, bouton…) reste au même endroit de l'écran.
const anchorSel = el => !el || el === document.body ? null : el.id ? '#' + CSS.escape(el.id)
  : [...el.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('') || null;
let lastPage = null;   // page affichée (personnage + vue) : la hauteur n'est gardée que sur la même page
// Dernier élément touché : Safari (iPhone, Mac) ne donne pas le focus aux cases ni aux boutons, donc on le note
// au moment du toucher. Il sert de repère pendant quelques secondes (réaffichages qui suivent l'enregistrement).
let touched = null;
document.addEventListener('pointerdown', e => {
  let el = e.target.closest?.('input, button, select, summary, textarea, label'); if (!el) return;
  if (el.tagName === 'LABEL') el = el.querySelector('input, select') || el;
  const sel = anchorSel(el); if (sel) touched = { sel, at: Date.now() };
}, true);
// ---------- Listes déroulantes ----------
// Les <select> restent la source (valeur, évènements « input » et « change ») : seule la liste ouverte est remplacée, parce que
// celle du navigateur ne se met pas aux couleurs de l'appli. Le focus passe sur la liste (#lst, voir isTyping dans persist.js),
// jamais sur le <select> au doigt : sur iPhone, cela ouvrirait aussi le menu du téléphone.
const LST = { touch: false, close: () => {} };
(() => {
  let cur = null, tap = null, typed = '', typedAt = 0;
  const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const usable = s => s && !s.disabled && !s.multiple && s.options.length;
  // La page a pu être réaffichée entre-temps : on retrouve la même liste.
  const live = () => { if (!cur.sel.isConnected) { const q = anchorSel(cur.sel), n = q && document.querySelector('select' + q); if (n) { cur.sel = n; n.classList.add('lst-on'); } } return cur.sel.isConnected; };
  // Sous le champ, ou au-dessus s'il y a plus de place ; toujours entre « top » et « bot ».
  const fit = (el, b, top, bot, most) => {
    const r = el.getBoundingClientRect(), M = 8, vw = document.documentElement.clientWidth;
    b.style.minWidth = Math.min(r.width, vw - 2 * M) + 'px'; b.style.maxWidth = Math.min(vw - 2 * M, Math.max(r.width, 420)) + 'px';
    b.style.maxHeight = 'none'; const full = b.scrollHeight + 2, below = bot - r.bottom - 4, above = r.top - 4 - top;
    const up = full > below && above > below, h = Math.min(full, Math.max(120, Math.min(up ? above : below, most)));
    b.style.maxHeight = h + 'px';
    b.style.top = Math.max(top, Math.min(up ? r.top - 4 - h : r.bottom + 4, bot - h)) + 'px';
    b.style.left = Math.max(M, Math.min(r.left, vw - M - b.offsetWidth)) + 'px';
  };
  const place = () => {
    if (!cur) return; if (!live()) return close();
    const pad = getComputedStyle(cur.back);
    fit(cur.sel, cur.box, 8 + parseFloat(pad.paddingTop), innerHeight - 8 - parseFloat(pad.paddingBottom), 460);
  };
  const mark = (i, scroll = true) => {
    const els = cur.box.children; els[cur.i]?.classList.remove('on'); cur.i = i; const el = els[i];
    if (!el) return cur.box.removeAttribute('aria-activedescendant');
    el.classList.add('on'); cur.box.setAttribute('aria-activedescendant', el.id);
    if (scroll) { const b = cur.box; if (el.offsetTop < b.scrollTop) b.scrollTop = el.offsetTop - 5; else if (el.offsetTop + el.offsetHeight > b.scrollTop + b.clientHeight) b.scrollTop = el.offsetTop + el.offsetHeight - b.clientHeight + 5; }
  };
  const move = (i, d) => { const o = cur.sel.options; i = Math.max(0, Math.min(o.length - 1, i)); while (o[i]?.disabled) i += d; if (o[i]) mark(i); };
  const close = LST.close = (back = false) => {
    if (!cur) return; const { sel, box, back: bk } = cur; cur = null;
    sel.classList.remove('lst-on'); if (back && !LST.touch && sel.isConnected) sel.focus({ preventScroll: true });
    box.remove(); bk.remove();
  };
  const pick = i => {
    if (!live()) return close();
    const sel = cur.sel, o = sel.options[i]; if (!o || o.disabled) return;
    const changed = sel.selectedIndex !== i; close(true); if (!changed) return;
    const a = anchorSel(sel); if (a) touched = { sel: a, at: Date.now() };
    sel.selectedIndex = i;
    sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const open = sel => {
    close(); if (!usable(sel)) return;
    const back = Object.assign(document.createElement('div'), { className: 'lst-back' });
    const box = Object.assign(document.createElement('div'), { className: 'lst', id: 'lst', tabIndex: -1 });
    box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', sel.getAttribute('aria-label') || sel.labels?.[0]?.querySelector('span')?.textContent || 'Choix');
    [...sel.options].forEach((o, i) => {
      const d = Object.assign(document.createElement('div'), { className: 'lst-o' + (o.value ? '' : ' vide'), id: 'lst-' + i, textContent: o.text });
      d.setAttribute('role', 'option'); d.setAttribute('aria-selected', i === sel.selectedIndex); if (o.disabled) d.setAttribute('aria-disabled', 'true');
      box.append(d); });
    // Rien ne remonte aux écoutes de la page : un choix dans la liste n'est pas un clic sur ce qu'elle recouvre.
    [back, box].forEach(x => ['click', 'mousedown', 'keydown'].forEach(t => x.addEventListener(t, e => e.stopPropagation())));
    back.addEventListener('mousedown', e => e.preventDefault()); back.addEventListener('click', () => close(true));
    box.addEventListener('click', e => { const o = e.target.closest('.lst-o'); if (o) pick([...box.children].indexOf(o)); });
    box.addEventListener('pointermove', e => { const o = e.pointerType === 'mouse' && e.target.closest('.lst-o'); if (o && !o.hasAttribute('aria-disabled')) { const i = [...box.children].indexOf(o); if (i !== cur?.i) mark(i, false); } });
    box.addEventListener('keydown', keys);
    box.addEventListener('blur', () => setTimeout(() => { if (cur?.box === box && document.hasFocus() && document.activeElement !== box) close(); }, 0));
    document.body.append(back, box); cur = { sel, box, back, i: -1 }; sel.classList.add('lst-on');
    typed = ''; place(); box.focus({ preventScroll: true }); if (sel.selectedIndex >= 0) mark(sel.selectedIndex);
  };
  const keys = e => {
    const n = cur.sel.options.length, k = e.key;
    if (e.ctrlKey || e.metaKey) return;
    if (k === 'Tab') return close(true);   // le navigateur passe ensuite au champ suivant
    if (k === 'Escape' || (e.altKey && k === 'ArrowUp')) { e.preventDefault(); return close(true); }
    if (k === 'Enter' || (k === ' ' && !(typed && Date.now() - typedAt < 800))) { e.preventDefault(); return pick(cur.i); }
    const to = { ArrowDown: [cur.i + 1, 1], ArrowUp: [cur.i - 1, -1], Home: [0, 1], End: [n - 1, -1], PageDown: [cur.i + 8, -1], PageUp: [cur.i - 8, 1] }[k];
    if (to) { e.preventDefault(); return move(...to); }
    if (k.length !== 1) return;
    // Premières lettres du nom, comme dans une liste du navigateur ; la même lettre répétée passe au suivant.
    e.preventDefault(); const now = Date.now(); typed = (now - typedAt < 800 ? typed : '') + plain(k); typedAt = now;
    const q = [...typed].every(c => c === typed[0]) ? typed[0] : typed, from = q.length === 1 ? cur.i + 1 : Math.max(0, cur.i);
    for (let j = 0; j < n; j++) { const i = (from + j) % n, o = cur.sel.options[i]; if (!o.disabled && plain(o.text).startsWith(q)) return mark(i); }
  };
  const selAt = e => { const s = e.target.closest?.('select'); return usable(s) ? s : null; };
  document.addEventListener('pointerdown', e => { LST.touch = e.pointerType !== 'mouse'; }, true);
  document.addEventListener('mousedown', e => { const s = e.button === 0 && selAt(e); if (s) { e.preventDefault(); open(s); } });
  // Au doigt : un toucher bref ouvre la liste, un glissement fait défiler la page.
  document.addEventListener('touchstart', e => { const t = e.touches[0]; tap = e.touches.length === 1 && selAt(e) ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  document.addEventListener('touchmove', e => { const t = e.touches[0]; if (tap && Math.hypot(t.clientX - tap.x, t.clientY - tap.y) > 10) tap = null; }, { passive: true });
  document.addEventListener('touchcancel', () => { tap = null; });
  document.addEventListener('touchend', e => { const s = tap && selAt(e); tap = null; if (s && e.cancelable) { e.preventDefault(); open(s); } }, { passive: false });
  // Toucher l'intitulé d'une liste l'ouvre aussi (sinon l'iPhone ouvrirait la sienne).
  document.addEventListener('click', e => { const l = LST.touch && e.target.closest?.('label'); if (l && l.control?.tagName === 'SELECT' && !e.target.closest('select, button, a, input') && usable(l.control)) { e.preventDefault(); open(l.control); } });
  document.addEventListener('keydown', e => { const s = selAt(e); if (!s || e.ctrlKey || e.metaKey) return;
    if ([' ', 'Enter', 'F4', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); LST.touch = false; open(s); } });
  addEventListener('scroll', e => { if (cur && e.target !== cur.box) place(); }, true); addEventListener('resize', place);

  // ---------- Champs à suggestions : attribut data-list (id d'un datalist) ----------
  // « data-list » et pas « list » : le navigateur ouvrirait sinon son propre menu. Le champ garde le focus, la saisie reste libre.
  let sug = null, filling = false;
  const sugClose = () => { if (!sug) return; sug.el.removeAttribute('aria-activedescendant'); sug.el.setAttribute('aria-expanded', 'false'); sug.box.remove(); sug = null; };
  const sugPlace = () => { if (!sug) return; if (!sug.el.isConnected) return sugClose();
    const v = window.visualViewport, top = v ? v.offsetTop : 0; fit(sug.el, sug.box, top + 8, top + (v ? v.height : innerHeight) - 8, 264); };   // au-dessus du clavier du téléphone
  const sugMark = i => { const L = sug.box.children; L[sug.i]?.classList.remove('on'); sug.i = i; const o = L[i];
    if (!o) return sug.el.removeAttribute('aria-activedescendant');
    o.classList.add('on'); o.scrollIntoView({ block: 'nearest' }); sug.el.setAttribute('aria-activedescendant', o.id); };
  const sugPick = i => { const { el, box } = sug, v = box.children[i].textContent; sugClose(); el.value = v; filling = true; el.dispatchEvent(new Event('input', { bubbles: true })); filling = false; };
  const sugOpen = el => {
    sugClose(); const q = plain(el.value);
    const L = [...document.getElementById(el.dataset.list)?.options || []].map(o => o.value).filter(v => plain(v).includes(q)); if (!L.length || (L.length === 1 && plain(L[0]) === q)) return;
    const box = Object.assign(document.createElement('div'), { className: 'lst', id: 'lst-sug' }); box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Suggestions');
    L.forEach((v, i) => { const d = Object.assign(document.createElement('div'), { className: 'lst-o', id: 'lst-sug-' + i, textContent: v }); d.setAttribute('role', 'option'); box.append(d); });
    box.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); });   // le champ garde le focus
    box.addEventListener('click', e => { e.stopPropagation(); const o = e.target.closest('.lst-o'); if (o) sugPick([...box.children].indexOf(o)); });
    document.body.append(box); sug = { el, box, i: -1 };
    el.setAttribute('role', 'combobox'); el.setAttribute('aria-autocomplete', 'list'); el.setAttribute('aria-controls', 'lst-sug'); el.setAttribute('aria-expanded', 'true'); sugPlace();
  };
  const sugField = e => e.target.closest?.('input[data-list]');
  document.addEventListener('click', e => { const f = sugField(e); if (f && sug?.el !== f) sugOpen(f); });
  document.addEventListener('input', e => { const f = sugField(e); if (f && !filling) sugOpen(f); });
  document.addEventListener('pointerdown', e => { if (sug && !sug.box.contains(e.target) && e.target !== sug.el) sugClose(); }, true);
  document.addEventListener('focusout', e => { if (sug?.el === e.target && document.hasFocus()) sugClose(); });
  document.addEventListener('keydown', e => { const f = sugField(e); if (!f || e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (sug?.el !== f) sugOpen(f); if (sug) { const n = sug.box.children.length, d = e.key === 'ArrowDown' ? 1 : -1; sugMark(sug.i < 0 ? (d > 0 ? 0 : n - 1) : (sug.i + d + n) % n); } return; }
    if (!sug) return;
    if (e.key === 'Enter' && sug.i >= 0) { e.preventDefault(); e.stopPropagation(); return sugPick(sug.i); }   // prend la suggestion ; un second Entrée valide
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); }
    if (['Escape', 'Enter', 'Tab'].includes(e.key)) sugClose(); }, true);
  addEventListener('scroll', e => { if (sug && e.target !== sug.box) sugPlace(); }, true); addEventListener('resize', sugPlace); window.visualViewport?.addEventListener('resize', sugPlace);
})();
const anchorNow = () => (touched && Date.now() - touched.at < 6000 ? touched.sel : null) || anchorSel(document.activeElement);
// Cale placée sous la fiche : compense ce qui disparaît (bloc replié, options masquées) pour que le navigateur
// ne remonte pas la page. Une cale plutôt qu'une hauteur minimale : la fiche est une grille, qui s'étirerait.
const spacer = () => { let s = document.getElementById('view-spacer');
  if (!s) { s = document.createElement('div'); s.id = 'view-spacer'; s.setAttribute('aria-hidden', 'true'); document.getElementById('view').after(s); }
  return s; };
const fullH = () => document.getElementById('view').offsetHeight + spacer().offsetHeight;
const holdHeight = h => { const sp = spacer(); sp.style.height = '0px'; sp.style.height = Math.max(0, h - document.getElementById('view').offsetHeight) + 'px'; };
const resetSpacer = () => { spacer().style.height = '0px'; };
// Blocs repliables (catégories, nuits…) : même compensation quand on les replie.
let toggleH = null;
document.addEventListener('click', e => { if (e.target.closest('#view summary')) toggleH = fullH(); }, true);
document.addEventListener('toggle', e => { if (toggleH != null && e.target.closest?.('#view')) { holdHeight(toggleH); toggleH = null; } }, true);
const pageKey = id => { const s = state[id]; return id + ':' + (['history', 'liens', 'contrats'].includes(s.view) ? s.view : s.view === 'fiche' ? (fpEdit.has(id) ? 'fiche-saisie' : 'fiche') : s.done || !canEdit(id) ? 'recap' : 'form'); };
function renderChar(id) {
  const view = document.getElementById('view');
  if (lastPage !== pageKey(id)) {   // autre fiche ou autre vue (récap, historique…) : affichage neuf
    resetSpacer(); renderCharNow(id); lastPage = pageKey(id); return;
  }
  const sel = anchorNow();
  const before = sel && view.querySelector(sel)?.getBoundingClientRect().top, y = window.scrollY, h = fullH();
  try { renderCharNow(id); holdHeight(h); }
  finally {
    if (lastPage !== pageKey(id)) { resetSpacer(); lastPage = pageKey(id); }   // la vue a changé pendant l'affichage
    // La hauteur ne diminue pas tant qu'on reste sur la fiche (sinon le navigateur remonte la page quand
    // un bloc se replie en bas) ; elle est libérée en changeant de page.
    const el = sel && view.querySelector(sel);
    if (el && before != null) { if (!(LST.touch && el.tagName === 'SELECT')) try { el.focus({ preventScroll: true }); } catch {} window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - before }); holdPlace(sel, before); }
    else { window.scrollTo({ top: y }); holdPlace(null, y); }
  }
}
// Garde-fou (Firefox notamment) : le navigateur peut encore déplacer la page juste après le réaffichage
// (focus perdu, case remplacée…). Pendant un court instant, on remet l'élément touché à sa place ;
// le moindre geste de l'utilisateur (molette, toucher, clavier) arrête aussitôt la correction.
let placeGuard = null;
const holdPlace = (sel, pos) => {
  placeGuard?.stop();
  const view = document.getElementById('view'), until = Date.now() + 700;
  const fix = () => {
    if (Date.now() > until) return stop();
    const el = sel && view.querySelector(sel);
    if (el) { const d = el.getBoundingClientRect().top - pos; if (Math.abs(d) > 2) window.scrollTo({ top: window.scrollY + d }); }
    else if (!sel && Math.abs(window.scrollY - pos) > 2) window.scrollTo({ top: pos });
  };
  let raf = 0; const loop = () => { fix(); if (Date.now() <= until) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); removeEventListener('scroll', fix); ['wheel', 'touchstart', 'keydown'].forEach(e => removeEventListener(e, stop, true)); placeGuard = null; };
  addEventListener('scroll', fix); ['wheel', 'touchstart', 'keydown'].forEach(e => addEventListener(e, stop, true));
  raf = requestAnimationFrame(loop); placeGuard = { stop };
};
function renderCharNow(id) {
  const c = C.find(x => x.id === id), t = THEMES[c.theme], s = state[id];
  if (s.view === 'history') return renderHistory(id);
  if (s.view === 'fiche') return renderFiche(id);
  if (s.view === 'liens') return renderLiens(id);
  if (s.view === 'contrats' && CONTRATS_DE.includes(id)) return renderContrats(id);
  root.className = t.cls;
  // Activités retirées de la liste (ex. : une habitude abandonnée) : masquées, l'historique est conservé.
  const removed = c.removedActs ||= new Set();
  const live = k => (c.acts[k] || []).filter(a => !removed.has(a));
  const cats = catsOf(c).filter(k => live(k).length || (s.manageActs && !CATS[k]));
  [...s.checked].forEach(l => { if (!actAvailable(id, l)) s.checked.delete(l); });
  if (s.checked.delete('Voyage')) delete s.slots['Voyage'];
  s.nightStates ||= new Set();
  if (activeContract(id) && !s.contractOff) { s.checked.add(CONTRACT_ACT); ctCompagnons(id); }
  if (!activeContract(id)) s.checked.delete(CONTRACT_ACT);
  const actRow = (label, special) => {
    const on = s.checked.has(label);
    const k = activeContract(id) || {};
    const contract = on && label === CONTRACT_ACT && k.key ? `<div class="contract"><p class="wide contract-day">${icon('target')}<span>${esc(k.monster)}, rang ${k.rank}, ${esc(k.place)} : ${contractDay(k)}</span></p><button type="button" class="link wide" data-ct-onglet style="justify-self:start;min-height:36px;font-size:.92rem;color:var(--gold);text-decoration:underline">Voir les contrats de chasse</button></div>`
      : on && label === CONTRACT_ACT ? `<div class="contract">
        <p class="wide contract-day">${icon('target')}<span>${k.n ? (k.n > 1 ? `Contrat en cours : ${contractDay(k)}` : `Nouveau contrat : ${contractDay(k)}`) : ''}</span></p>
        <label><span>Début</span><input type="date" data-contract="start" value="${k.start || isoDay(rpDay)}" max="${isoDay(rpDay)}"></label>
        <label><span>Rang</span><select data-contract="rank"><option value="">—</option>${RANKS.map(r => `<option ${k.rank === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
        <label><span>Durée (jours)</span><input type="number" min="1" max="60" inputmode="numeric" data-contract="days" value="${k.days || ''}"></label>
        <label class="wide"><span>Monstre chassé</span><input type="text" data-contract="monster" value="${esc(k.monster || '')}" placeholder="Ex. : Béhémoth"></label>
        <label class="wide"><span>Lieu de la chasse</span><input type="text" data-contract="place" value="${esc(k.place || '')}" placeholder="Ex. : Mor Dhona"></label>
        ${k.days && k.n < k.days ? `<button type="button" class="link small wide" id="contract-end-${id}">Contrat terminé plus tôt (aujourd'hui)</button>` : ''}
      </div>` : '';
    const drawn = on && RANDOM_ACTS[label] ? `<p class="act-detail drawn">${icon('star')}<span>${esc(s.details?.[label] || '…')}</span> <button type="button" class="link small ico-btn" data-redraw="${esc(label)}" title="Autre tirage" aria-label="Autre tirage">${icon('dice')}</button></p>` : '';
    const detail = on && DETAIL_ACTS[label] ? `<input type="text" class="act-detail" data-detail="${esc(label)}" value="${esc(s.details?.[label] || '')}" placeholder="${DETAIL_ACTS[label]}">` : '';
    const slots = on ? `<div class="slots" role="group" aria-label="Moment de la journée">${SLOTS.map(sl => `<button type="button" data-slot="${sl.id}" data-for="${esc(label)}" aria-pressed="${(s.slots[label] || []).includes(sl.id)}" title="${sl.hint}">${icon(sl.icon)}${sl.label}</button>`).join('')}</div>` : '';
    const regionOpts = sel => c.regions.map(r => `<option value="${r}" ${sel === r ? 'selected' : ''}>${REGIONS[r].label}</option>`).join('');
    const trip = label === 'Voyage' && on && s.trip ? `<p class="act-detail">${icon('route')}<span>${(b => b ? esc(b) : 'Détails dans la section « Voyage », plus bas')(tripBits(s.trip))}</span></p>` : '';
    const withRow = on && canShareAct(label) ? withPickHtml(id, label) : '';
    return `<div class="act-wrap"><label class="act ${special?'special':''}"><input type="checkbox" data-act="${esc(label)}" ${on?'checked':''}><span>${label === 'Voyage' ? icon('route') : ''}${esc(label)}</span></label>${drawn}${detail}${contract}${trip}${slots}${withRow}</div>`;
  };
  const dispLabel = l => dispBase(l) + withTxt(s.withActs, l);
  const dispBase = l => l === CONTRACT_ACT && activeContract(id) ? l + contractText(activeContract(id)) : s.details?.[l] && (DETAIL_ACTS[l] || RANDOM_ACTS[l]) ? `${l} : ${s.details[l]}` : l === 'Voyage' && s.trip ? `Voyage${s.trip.modes?.size ? ` (${[...s.trip.modes].join(', ').toLowerCase()})` : ''} : ${legLabel(s.trip.from)} → ${legLabel(s.trip.to)}` : l;
  const picked = [...s.checked];
  const byKey = {};
  // Une activité sur plusieurs périodes apparaît dans chacune (plus de période combinée « Aube → Matin »).
  picked.forEach(l => { const ids = (s.slots[l] || []).filter(x => SLOTS.some(sl => sl.id === x)); (ids.length ? ids.map(x => spanOf([x])) : [spanOf([])]).forEach(sp => (byKey[sp.key] ||= { sl:sp, items:[] }).items.push(l)); });
  const groups = Object.values(byKey).sort((a, b) => a.sl.order - b.sl.order || a.sl.key.length - b.sl.key.length);
  const regLabel = s.region ? REGIONS[s.region].label : '';
  // Sélecteur Région → (Zone) → Lieux, pour la journée ou pour une étape de voyage.
  const picker = (T, leg) => {
    const L = leg ? ` data-leg="${leg}"` : '', reg = T.region && REGIONS[T.region];
    let html = `<div class="place-list regions" role="group" aria-label="Région">${c.regions.map(r => `<button type="button"${L} data-region="${r}" aria-pressed="${T.region === r}">${icon('globe')}${REGIONS[r].label}${!leg && c.added?.has(r) ? '<small class="added">ajoutée</small>' : ''}</button>`).join('')}</div>`;
    if (!reg) return html;
    if (reg.zones) html += `<div class="place-list subs zones" role="group" aria-label="Zone">${Object.entries(reg.zones).filter(([z]) => !(HIDDEN_ZONES[id] || []).includes(z)).map(([z, zone]) => `<button type="button"${L} data-zone="${z}" aria-pressed="${T.zone === z}">${icon('zone')}${zone.label}</button>`).join('')}</div>`;
    const elsewhere = !leg && reg.zones && MULTI_ZONE.includes(T.region) ? [...T.places].filter(pl => ZONE_OF[pl] && ZONE_OF[pl] !== T.zone) : [];
    if (elsewhere.length) html += `<p class="reserved other-zones">Aussi aujourd'hui : ${elsewhere.map(pl => `<button type="button" class="link small" data-place="${esc(pl)}" title="Retirer ce lieu">${esc(pl)} <small>(${esc(reg.zones[ZONE_OF[pl]]?.label || '')})</small> ×</button>`).join(' ')}</p>`;
    if (reg.zones && !T.zone) return html;
    const base = reg.zones ? reg.zones[T.zone].places : reg.places;
    const own = c.places.filter(pl => PLACE_REGION[pl] === T.region && (!reg.zones || ZONE_OF[pl] === T.zone));
    const subs = [...new Set([...base, ...own])].filter(pl => canSee(id, pl));
    if (subs.length) html += `<div class="place-list subs ${reg.zones ? 'deep' : ''}" role="group" aria-label="Lieux">${subs.map(pl => `<button type="button"${L} data-place="${esc(pl)}" aria-pressed="${T.places.has(pl)}">${icon('pin')}${esc(pl)}</button>`).join('')}</div>`;
    return html;
  };
  const pathOf = T => {
    if (!T.region) return '…';
    const R = REGIONS[T.region], by = {};
    [...T.places].forEach(pl => (by[ZONE_OF[pl] || ''] ||= []).push(pl));
    const zs = Object.keys(by);
    if (R.zones && MULTI_ZONE.includes(T.region) && (zs.length > 1 || (zs[0] && zs[0] !== T.zone)))   // plusieurs zones : « Zone : lieux · Zone : lieux »
      return R.label + ' — ' + zs.map(z => (R.zones[z]?.label ? R.zones[z].label + ' : ' : '') + by[z].join(', ')).join(' · ');
    return [R.label, zoneOf(T)?.label, [...T.places].join(', ')].filter(Boolean).join(' — ');
  };
  const placesLine = s.trip ? `<p class="where">${icon('route')}<span>${esc(pathOf(s.trip.from))} → ${esc(pathOf(s.trip.to))}${tripBits(s.trip) ? '<small> · ' + esc(tripBits(s.trip)) + '</small>' : ''}</span></p>` : (s.region || s.places.size) ? `<p class="where">${icon('pin')}<span>${esc(pathOf(s))}</span></p>` : '';
  const timeline = (groups.length || s.places.size || s.region || s.trip) ? `<section><h2>Déroulé du jour</h2>${placesLine}<div class="timeline">${groups.map(({ sl, items }) => `
    <div class="period"><p class="period-head">${sl.icon ? icon(sl.icon) : ''}<span>${sl.label}</span>${sl.hint ? `<small>${sl.hint}</small>` : ''}</p>
    <ul>${items.map(l => `<li>${esc(dispLabel(l))}</li>`).join('')}</ul></div>`).join('')}</div></section>` : '';
  const chips = `${conditionsFor(id).map(w => `<span class="wx">${icon(w.icon)}${w.label}${w.tp ? ` · ${deg(w.tp.max)}<small>/ ${deg(w.tp.min)}</small>` : ''}${w.where ? `<small>${w.where}</small>` : ''}</span>`).join('')}
        ${(f => f ? `<span class="fest">${icon('star')}${f.name}</span>` : '')(inEorzeaToday(id) ? festivalOn(rpDay) : null)}
        ${birthdaysOn(id, rpDay).map(x => `<span class="fest">${icon('cake')}${esc(x)}</span>`).join('')}
        ${snowCoverOn(TEMP_CITY(id), rpDay) ? `<span class="snowcover">${icon('ground')}${SNOW[TEMP_CITY(id)].eternal ? 'Neiges éternelles' : 'Sol enneigé'}</span>` : ''}`;

  // Journée validée, ou fiche de l'autre joueur : visuel synthétique, sans les options de saisie.
  const readOnly = !canEdit(id);
  if (s.done || readOnly) {
    document.getElementById('view').innerHTML = `
    ${tabsHtml(id)}
    ${sharedActsHtml(id, canComplete(id))}
    ${joinsFicheHtml(id)}
    ${canComplete(id) ? projFicheHtml(id) : ''}
    ${complementHtml(id)}
    ${readOnly ? `<p class="readonly-note">${icon('eye')}${isMirror(id) ? `Fiche tenue par ${PLAYER_NAME[c.player]} dans Journée RP, recopiée ici : lecture seule.` : `Fiche de ${PLAYER_NAME[c.player]} : lecture seule.`}</p>` : ''}
    <article class="recap">
      ${alertBlock(id, false)}
      <header class="recap-head">
        <p class="kicker">${t.glyph} ${c.groups.join(' · ')}</p>
        <h1>${c.name}${c.surname ? `<small>${c.surname}</small>` : ''}</h1>
        <p class="date">${today} · ${eorzeaDate}</p>
        <div class="day-info">${chips}</div>
      </header>
      ${rpPlayed[id] ? `<p class="where">${icon('star')}<span>${esc(rpLabel(id))}</span></p>` : ''}
      ${!s.done && !s.mood && !s.checked.size && !rpPlayed[id] ? `<p class="reserved">${c.name} n'a pas encore rempli sa journée.</p>` : s.mood ? `<blockquote class="recap-mood">${esc(s.mood)}</blockquote>` : '<p class="reserved">Pas de mood renseigné.</p>'}
      ${placesLine}
      ${eventsBlock(c, false)}
      ${(s.dayEvents || []).map(x => `<p class="where">${icon('star')}<span>${esc(x)}</span></p>`).join('')}
      ${milestonesOn(id, rpDay).map(m => `<p class="milestone">${icon('ring')}<span>${esc(msLabel(m))}</span></p>`).join('')}
      ${statesLine(id, [...(s.phys || [])], s.stateNotes, 'heartbeat').replace('</span></p>', s.physNote ? ' — ' + esc(s.physNote) + '</span></p>' : '</span></p>')}
      ${statesLine(id, [...(s.mental || [])], s.stateNotes, 'brain')}
      ${seesNights(id) ? prevNightLine(id) : ''}
      ${seesNights(id) ? nightLine(id) : ''}
      ${groups.length ? `<ul class="recap-list">${groups.map(({ sl, items }) => `<li>
        <span class="recap-when">${sl.icon ? icon(sl.icon) : ''}${sl.label}</span>
        <span class="recap-what">${items.map(l => esc(dispLabel(l))).join(' · ')}</span></li>`).join('')}</ul>` : ''}
      ${actuDayRecap(id)}
      ${s.faits?.trim() ? `<div class="recap-infos"><span>Faits notoires</span><p>${esc(s.faits.trim())}</p></div>` : ''}
      ${s.infos?.trim() ? `<div class="recap-infos"><span>Informations</span><p>${esc(s.infos.trim())}</p></div>` : ''}
      ${shotOf(id) ? `<img class="recap-shot" src="${shotOf(id)}" alt="Capture du jour">` : ''}
      ${readOnly ? `<footer class="recap-foot"><span>${s.done ? '✓ Journée terminée' : 'Journée en cours'}</span></footer>` : `<footer class="recap-foot"><span>✓ Journée validée${window.RP_DISCORD ? RP_DISCORD.status(id) : ''}</span>
        <span class="foot-btns"><button type="button" class="btn" id="png-${id}">${icon('camera')}Image du récap</button>
        <button type="button" class="btn" id="edit-${id}">Modifier la journée</button></span></footer>`}
    </article>
    <div id="png-out-${id}" class="png-out" aria-live="polite"></div>`;
    document.getElementById('png-'+id)?.addEventListener('click', () => recapPng(id));
    document.getElementById('edit-'+id)?.addEventListener('click', () => { s.done = false; renderNav(); renderChar(id); });
    document.querySelectorAll('#view [data-join-from]').forEach(b => b.addEventListener('click', () => { joinAct(id, b.dataset.joinFrom, b.dataset.joinAct); renderChar(id); }));
    bindTabs(id);
    return;
  }

  document.getElementById('view').innerHTML = `
    ${tabsHtml(id)}
    ${alertBlock(id, true)}
    <header><p class="kicker">${t.glyph} ${c.groups.join(' · ')}</p><h1>${c.name}${c.surname ? `<small>${c.surname}</small>` : ''}</h1>
      <p class="date">${today}<br>${eorzeaDate}</p>
      <div class="day-info">${chips}${headEvents(c)}</div>
      ${HOMES[HOME_OF[id]]?.optIn ? `<label class="check-inline wx-toggle"><input type="checkbox" id="wx-${id}" ${weatherOn[HOME_OF[id]]?'checked':''}> Météo du jour</label>` : ''}
      </header>
    <section class="rp-played"><label class="act"><input type="checkbox" id="rp-${id}" ${rpPlayed[id] ? 'checked' : ''}>${icon('star')}<span>Journée jouée en RP</span></label>
      ${rpPlayed[id] ? `<label class="check-inline">avec <select id="rp-with-${id}"><option value="pnj">personne d'autre (seul·e ou PNJ)</option>
        ${C.filter(x => x.id !== id).map(x => `<option value="${x.id}" ${rpPlayed[id] === x.id ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>
      <p class="reserved">La fiche compte comme remplie${isChar(rpPlayed[id]) ? `, et celle ${deName(nameOf(rpPlayed[id]))} aussi` : ''}, même sans activités cochées.</p>` : ''}</section>
    <section><h2>Mood du jour</h2>
      <textarea id="mood-${id}" placeholder="Comment se sent ${c.name} aujourd'hui ?">${esc(s.mood)}</textarea>
      ${statesBlock(id)}</section>
    <section><h2>Lieux du jour</h2>
      ${s.trip ? `<p class="reserved">${icon('route')} Journée de voyage : le départ et l'arrivée se renseignent dans la section « Voyage », après les activités.</p>` : `
      ${picker(s, '')}
      ${s.region ? `
        ${c.added?.has(s.region) ? `<button type="button" class="link ico-btn" id="rmregion-${id}" title="Retirer ${REGIONS[s.region].label} de la fiche ${deName(c.name)}" aria-label="Retirer ${REGIONS[s.region].label} de la fiche">${icon('minus')}${icon('globe')}</button>` : ''}
        ${(more => s.region === 'autres' && more.length ? `<div class="more-regions"><p class="reserved">Ajouter une région existante à la fiche ${deName(c.name)} :</p>
          <div class="place-list">${more.map(r => `<button type="button" data-addregion="${r}">+ ${REGIONS[r].label}</button>`).join('')}</div></div>` : '')(REGION_ORDER.filter(r => !c.regions.includes(r)))}
        ${!REGIONS[s.region].zones || s.zone ? `<div class="special-row"><input type="text" id="place-${id}" placeholder="Autre lieu en ${zoneOf(s)?.label || REGIONS[s.region].label}"><button type="button" class="btn" id="addplace-${id}">Ajouter</button></div>` : ''}`
      : `<p class="reserved">Choisis d'abord la région du jour pour voir ses lieux.</p>`}`}
    </section>
    <section class="chrono"><h2>Chronologie du jour</h2>
    ${prevNightBlock(id)}
    <div class="chrono-part"><h3 class="chrono-h">Activités</h3>
      ${sharedActsHtml(id, true)}
      ${joinsFicheHtml(id)}
      ${cats.length ? '' : `<p class="reserved">Liste d'activités à définir. En attendant, utilise le champ « Activité spéciale » et coche « L'ajouter aussi à la liste ».</p>`}
      ${!s.manageActs && cats.length > 1 ? `<div class="fold-all"><button type="button" class="link small ico-btn" data-fold-all="1" title="Tout replier" aria-label="Tout replier">${icon('foldall')}</button><button type="button" class="link small ico-btn" data-fold-all="0" title="Tout déplier" aria-label="Tout déplier">${icon('unfoldall')}</button></div>` : ''}
      ${s.manageActs ? '' : projFicheHtml(id)}
      ${cats.map(k => !s.manageActs ? (list => `<details class="cat fold" data-fold="${k}" ${isFolded(id, k) ? '' : 'open'}>
        <summary><h3>${esc(catLabel(c, k))}<small>${list.filter(a => s.checked.has(a)).length ? ` · ${list.filter(a => s.checked.has(a)).length} cochée${list.filter(a => s.checked.has(a)).length > 1 ? 's' : ''}` : ''}</small></h3></summary>
        ${list.map(a => actRow(a)).join('')}</details>`)(live(k).filter(a => actAvailable(id, a)))
      : `<div class="cat">${s.manageActs && s.renaming === k
        ? `<div class="special-row"><input type="text" id="rename-${id}" value="${esc(catLabel(c, k))}" aria-label="Nouveau nom"><button type="button" class="btn" data-rename-ok="${k}">OK</button><button type="button" class="link small ico-btn" data-rename-cancel title="Annuler" aria-label="Annuler">${icon('cross')}</button></div>`
        : `<h3>${esc(catLabel(c, k))}${s.manageActs ? ` <button type="button" class="link small ico-btn" data-rename="${k}" title="Renommer" aria-label="Renommer">${icon('pencil')}</button>` : ''}</h3>`}${s.manageActs
        ? (live(k).length ? live(k).map(a => `<div class="act manage"><span>${esc(a)}</span>
            <select class="cat-move" data-act-cat="${esc(a)}" aria-label="Catégorie de ${esc(a)}">${catsOf(c).map(x => `<option value="${x}" ${x === k ? 'selected' : ''}>${esc(catLabel(c, x))}</option>`).join('')}</select>
            ${s.actDel === a ? `<button type="button" class="link small danger" data-act-remove="${esc(a)}">Confirmer la suppression</button>` : `<button type="button" class="link small ico-btn" data-act-del="${esc(a)}" title="Supprimer" aria-label="Supprimer">${icon('trash')}</button>`}</div>`).join('')
          : `<p class="reserved">Catégorie vide : déplace-y des activités. <button type="button" class="link small ico-btn" data-cat-del="${k}" title="Supprimer la catégorie" aria-label="Supprimer la catégorie">${icon('trash')}</button></p>`)
        : live(k).filter(a => actAvailable(id, a)).map(a => actRow(a)).join('')}</div>`).join('')}
      ${s.manageActs ? `<div class="special-row new-cat"><input type="text" id="newcat-${id}" placeholder="Nouvelle catégorie (ex. : Loisirs)">
        <button type="button" class="btn" id="newcat-add-${id}">Créer</button></div>` : ''}
      ${canEdit(id) ? `<button type="button" class="link small manage-toggle ico-btn" id="manage-acts-${id}" title="${s.manageActs ? 'Terminer' : 'Gérer la liste d\'activités et les catégories'}" aria-label="${s.manageActs ? 'Terminer' : 'Gérer la liste d\'activités et les catégories'}">${icon(s.manageActs ? 'check' : 'gear')}</button>` : ''}
      ${s.specials.length ? `<div class="cat"><h3>Spéciales du jour</h3>${s.manageActs
        ? s.specials.map(a => `<div class="act manage"><span>${esc(a)}</span>${s.actDel === 'spe:' + a ? `<button type="button" class="link small danger" data-special-remove="${esc(a)}">Confirmer la suppression</button>` : `<button type="button" class="link small ico-btn" data-act-del="spe:${esc(a)}" title="Supprimer" aria-label="Supprimer">${icon('trash')}</button>`}</div>`).join('')
        : s.specials.map(a => actRow(a, true)).join('')}</div>` : ''}
      <h4 class="chrono-sub">Activité spéciale</h4>
      <div class="special-row"><input type="text" id="special-${id}" placeholder="Ex. : réception à l'ambassade">
        <button type="button" class="btn" id="add-${id}">Ajouter</button></div>
      <label class="check-inline"><input type="checkbox" id="keep-${id}"> L'ajouter aussi à la liste ${deName(c.name)}</label>
    </div>
    <div class="chrono-part"><h3 class="chrono-h">Nuit à venir</h3>
      ${nightChips(id, s.nightStates, 'data-next-night', 'Comment va se passer la nuit ?', s.nightNotes || {})}
    </div>
    </section>
    <section class="trip-sec"><h2>Voyage</h2>
      <label class="act"><input type="checkbox" id="trip-${id}" ${s.trip ? 'checked' : ''}>${icon('route')}<span>${c.name} a voyagé aujourd'hui</span></label>
      ${s.trip ? `${['from', 'to'].map(leg => `<div class="leg"><h3>${leg === 'from' ? 'Départ' : 'Arrivée'}</h3>${picker(s.trip[leg], leg)}</div>`).join('')}
      <h3>Durée du voyage</h3>
      <div class="trip-row dur"><label><input type="number" min="0" max="240" inputmode="numeric" id="trip-h-${id}" value="${Math.floor((s.trip.minutes || 0) / 60) || ''}" placeholder="0"> h</label>
        <label><input type="number" min="0" max="59" step="5" inputmode="numeric" id="trip-m-${id}" value="${(s.trip.minutes || 0) % 60 || ''}" placeholder="0"> min</label></div>
      <h3>Mode de déplacement</h3>
      <div class="trip-row modes" role="group" aria-label="Mode de déplacement">${TRAVEL_MODES.map(m => `<label class="check-inline"><input type="checkbox" data-mode="${m}" ${s.trip.modes?.has(m) ? 'checked' : ''}> ${m}</label>`).join('')}</div>
      <h3>Motif du voyage</h3>
      <input type="text" id="trip-reason-${id}" placeholder="Ex. : une affaire à Kugane, rendre visite à un ami…" value="${esc(s.trip.reason || '')}">` : ''}
    </section>
    ${actuDayHtml(id)}
    <section class="faits"><h2>Faits notoires</h2>
      <textarea id="faits-${id}" placeholder="Ce qui a marqué la journée ${deName(c.name)}…">${esc(s.faits || '')}</textarea></section>
    <section class="events-sec"><h2>Évènements importants</h2>
      <p class="where">${icon('cake')}<span>${today} · ${eorzeaDate}</span></p>
      ${dayHighlights(c)}
      ${eventsBlock(c, true)}
    ${s.eventEdit ? `<div class="event-form">
        <h3>Nouvel évènement</h3>
        <input type="text" id="ev-label-${id}" placeholder="Ex. : Fête des lanternes">
        <label class="check-inline">Pour la catégorie
          <select id="ev-group-${id}">${c.groups.map(g => `<option value="${esc(g)}" ${g === s.eventGroup ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
        ${(members => members.length > 1 ? `<p class="reserved">Personnages non concernés (absence…) :</p>
          <div class="place-list">${members.map(m => `<label class="check-inline"><input type="checkbox" data-ev-except="${m.id}"> ${m.name}</label>`).join('')}</div>` : '')(C.filter(m => m.groups.includes(s.eventGroup || c.groups[0])))}
        <div class="special-row"><button type="button" class="btn" id="ev-create-${id}">Créer l'évènement</button><button type="button" class="link ico-btn" id="ev-cancel-${id}" title="Annuler" aria-label="Annuler">${icon('cross')}</button></div>
      </div>` : `<button type="button" class="link alert-add ico-btn" id="ev-add-${id}" title="Ajouter un évènement de groupe" aria-label="Ajouter un évènement de groupe">${icon('plus')}${icon('flag')}</button>`}
      ${(s.dayEvents || []).map((x, i) => `<p class="where">${icon('star')}<span>${esc(x)}</span><button type="button" class="link small" data-dayev-del="${i}" aria-label="Retirer">×</button></p>`).join('')}
      <div class="special-row"><input type="text" id="dayev-${id}" placeholder="Évènement sur mesure (ex. : un navire arrive à Kugane)"><button type="button" class="btn" id="dayev-add-${id}">Ajouter</button></div>
      <h3 class="chrono-sub">Moment marquant</h3>
      ${milestoneSection(id, true)}
    </section>
    ${arcsSection(id)}
    <section class="infos-sec"><h2>Informations supplémentaires</h2>
      <textarea id="infos-${id}" placeholder="Facultatif — utile pour les autres : une rumeur entendue au marché, une annonce affichée…">${esc(s.infos || '')}</textarea></section>
    ${shotSection(id)}
    ${timeline}
    <button type="button" class="btn primary" id="done-${id}" ${s.done?'disabled':''}>${s.done ? '✓ Journée validée' : "J'ai terminé"}</button>
`;

  document.getElementById('mood-'+id).addEventListener('input', e => s.mood = e.target.value);
  document.getElementById('infos-'+id)?.addEventListener('input', e => s.infos = e.target.value);
  document.getElementById('faits-'+id)?.addEventListener('input', e => s.faits = e.target.value);
  document.getElementById('dayev-add-'+id)?.addEventListener('click', () => { const v = document.getElementById('dayev-'+id).value.trim(); if (!v) return; (s.dayEvents ||= []).push(v); renderChar(id); });
  document.querySelectorAll('[data-dayev-del]').forEach(b => b.addEventListener('click', () => { s.dayEvents.splice(+b.dataset.dayevDel, 1); renderChar(id); }));
  bindTabs(id); bindDaySections(id); bindMilestones(id);
  document.getElementById('alert-add-'+id)?.addEventListener('click', () => { s.alertEdit = true; renderChar(id); });
  document.getElementById('alert-save-'+id)?.addEventListener('click', () => {
    const v = document.getElementById('alert-text-'+id).value.trim(); if (!v) return;
    alerts[id] = v; s.alertEdit = false; renderChar(id);
  });
  document.getElementById('alert-off-'+id)?.addEventListener('click', () => { delete alerts[id]; renderChar(id); });
  document.querySelectorAll('[data-event]').forEach(cb => cb.addEventListener('change', e => { EVENTS.find(x => x.id === cb.dataset.event).today = e.target.checked; }));
  document.querySelectorAll('[data-event-end]').forEach(b => b.addEventListener('click', () => { EVENTS.find(x => x.id === b.dataset.eventEnd).active = false; renderChar(id); }));
  document.getElementById('ev-add-'+id)?.addEventListener('click', () => { s.eventEdit = true; s.eventGroup = c.groups[0]; renderChar(id); });
  document.getElementById('ev-cancel-'+id)?.addEventListener('click', () => { s.eventEdit = false; renderChar(id); });
  document.getElementById('ev-group-'+id)?.addEventListener('change', e => {
    const label = document.getElementById('ev-label-'+id).value; s.eventGroup = e.target.value; renderChar(id);
    document.getElementById('ev-label-'+id).value = label;
  });
  document.getElementById('ev-create-'+id)?.addEventListener('click', () => {
    const label = document.getElementById('ev-label-'+id).value.trim(); if (!label) return;
    const except = [...document.querySelectorAll('[data-ev-except]')].filter(x => x.checked).map(x => x.dataset.evExcept);
    EVENTS.push({ id:'ev-' + Date.now(), label, group: s.eventGroup || c.groups[0], except, active:true, today:true });
    s.eventEdit = false; renderChar(id);
  });
  // Mode voyage : partagé entre la section Lieux et l'activité « Voyage ».
  const setTrip = on => {
    if (on && !s.trip) {
      s.trip = { from:{ region: s.region || homeRegion(id), places: new Set(s.places) }, to:{ region:null, places: new Set() }, modes: new Set() };
    } else if (!on && s.trip) {
      s.trip = null;
    }
    renderChar(id);
  };
  document.querySelectorAll('[data-addregion]').forEach(b => b.addEventListener('click', () => {
    const r = b.dataset.addregion;
    c.regions = REGION_ORDER.filter(x => x === r || c.regions.includes(x));   // garde l'ordre habituel
    (c.added ||= new Set()).add(r);
    s.region = r; s.places = new Set(); renderChar(id);
  }));
  document.getElementById('rmregion-'+id)?.addEventListener('click', () => {
    const r = s.region;
    c.regions = c.regions.filter(x => x !== r); c.added.delete(r);
    s.region = null; s.places = new Set(); renderChar(id);
  });
  document.querySelectorAll('[data-mode]').forEach(cb => cb.addEventListener('change', e => {
    const m = cb.dataset.mode; (s.trip.modes ||= new Set()); e.target.checked ? s.trip.modes.add(m) : s.trip.modes.delete(m);
  }));
  document.getElementById('trip-'+id)?.addEventListener('change', e => setTrip(e.target.checked));
  const setDur = () => { const h = Math.max(0, +document.getElementById('trip-h-'+id).value || 0), m = Math.max(0, Math.min(59, +document.getElementById('trip-m-'+id).value || 0)); s.trip.minutes = h * 60 + m; };
  document.getElementById('trip-h-'+id)?.addEventListener('input', setDur);
  document.getElementById('trip-m-'+id)?.addEventListener('input', setDur);
  document.getElementById('trip-reason-'+id)?.addEventListener('input', e => { s.trip.reason = e.target.value.trim(); });
  const setLegRegion = (leg, r) => { const L = s.trip[leg]; L.region = r || null; L.zone = null; L.places = new Set(); renderChar(id); };
  document.getElementById('tripfrom-'+id)?.addEventListener('change', e => setLegRegion('from', e.target.value));
  document.getElementById('tripto-'+id)?.addEventListener('change', e => setLegRegion('to', e.target.value));
  document.querySelectorAll('[data-region]').forEach(b => b.addEventListener('click', () => {
    const r = b.dataset.region, leg = b.dataset.leg;
    if (leg) return setLegRegion(leg, s.trip[leg].region === r ? null : r);
    s.region = s.region === r ? null : r; s.zone = null;
    s.places = new Set([...s.places].filter(pl => PLACE_REGION[pl] === s.region && !ZONE_OF[pl]));
    renderChar(id);
  }));
  document.querySelectorAll('[data-zone]').forEach(b => b.addEventListener('click', () => {
    const T = b.dataset.leg ? s.trip[b.dataset.leg] : s, z = b.dataset.zone;
    T.zone = T.zone === z ? null : z;
    // Eorzea : les lieux déjà cochés dans les autres zones restent ; ailleurs, une seule zone par jour.
    if (!(T === s && MULTI_ZONE.includes(T.region))) T.places = new Set([...T.places].filter(pl => ZONE_OF[pl] === T.zone));
    renderChar(id);
  }));
  document.querySelectorAll('[data-place]').forEach(b => b.addEventListener('click', () => {
    const pl = b.dataset.place, set = b.dataset.leg ? s.trip[b.dataset.leg].places : s.places;
    set.has(pl) ? set.delete(pl) : set.add(pl); renderChar(id);
  }));
  document.querySelectorAll('[data-contract]').forEach(i => i.addEventListener('change', () => {
    const f = i.dataset.contract, v = i.value.trim(), k = CONTRACTS[id] ||= { start: isoDay(rpDay) };
    if (f === 'days') k.days = v ? Math.max(1, Math.min(60, Math.round(+v))) : null;
    else if (f === 'start') k.start = v && v <= isoDay(rpDay) ? v : isoDay(rpDay);
    else k[f] = v;
    if (!activeContract(id)) k.days = dayIndex(k);   // un début trop ancien prolonge la durée jusqu'à aujourd'hui
    renderChar(id); }));
  document.getElementById('contract-end-'+id)?.addEventListener('click', () => { CONTRACTS[id].days = dayIndex(CONTRACTS[id]); renderChar(id); });
  document.querySelectorAll('[data-redraw]').forEach(b => b.addEventListener('click', () => { const l = b.dataset.redraw; (s.details ||= {})[l] = drawFor(l, s.details[l]); renderChar(id); }));
  document.querySelectorAll('[data-detail]').forEach(i => i.addEventListener('change', () => { (s.details ||= {})[i.dataset.detail] = i.value.trim(); renderChar(id); }));
  document.querySelectorAll('[data-next-night]').forEach(b => b.addEventListener('change', () => {
    const x = b.dataset.nextNight;
    if (x === 'Nuit calme') { setCalm(id, !(calmBy[id] || s.nightStates.has(x))); return renderChar(id); }
    if (s.nightStates.has(x)) { s.nightStates.delete(x); if (s.nightNotes) delete s.nightNotes[x]; }
    else { NIGHT_EXCL.filter(g => g.includes(x)).flat().forEach(y => s.nightStates.delete(y)); s.nightStates.add(x); }
    renderChar(id);
  }));
  // Nuit précédente : enregistrée sur la journée d'hier (même nuit)
  const prevStates = () => new Set(prevNight(id).states);
  document.querySelectorAll('[data-night-note][data-night-scope="next"]').forEach(i => i.addEventListener('input', () => { (s.nightNotes ||= {})[i.dataset.nightNote] = i.value.trim(); }));
  document.querySelectorAll('[data-night-note][data-night-scope="prev"]').forEach(i => i.addEventListener('change', () => {
    s.prevEdit = true; setPrev(id, { nightNotes: { ...prevNight(id).notes, [i.dataset.nightNote]: i.value.trim() } }); }));
  document.getElementById('prev-edit-'+id)?.addEventListener('click', () => { s.prevEdit = true; renderChar(id); });
  document.getElementById('prev-done-'+id)?.addEventListener('click', () => { s.prevEdit = false; renderChar(id); });
  document.querySelectorAll('[data-prev-night]').forEach(b => b.addEventListener('change', () => {
    const x = b.dataset.prevNight, st = prevStates(), patch = {};
    if (st.has(x)) { st.delete(x); const nn = { ...prevNight(id).notes }; if (nn[x]) { delete nn[x]; patch.nightNotes = nn; } if (x === 'Nuit calme') patch.calmWith = null; }
    else { NIGHT_EXCL.filter(g => g.includes(x)).flat().forEach(y => st.delete(y)); st.add(x); if (x === 'Nuit calme') { patch.calmWith = partnerOf(id) || null; } }
    s.prevEdit = true; setPrev(id, { ...patch, nightStates: [...st] }); renderChar(id);
  }));
  const pickCalm = (scope, w) => {
    if (scope === 'next') setCalm(id, true, w);
    else { s.prevEdit = true; setPrev(id, { calmWith: w || null }); }
    renderChar(id);
  };
  document.querySelectorAll('[data-calm-with]').forEach(b => b.addEventListener('click', () => pickCalm(b.dataset.calmScope, b.dataset.calmWith)));
  document.querySelectorAll('[data-calm-select]').forEach(sel => sel.addEventListener('change', () => { if (sel.value) pickCalm(sel.dataset.calmSelect, sel.value); }));
  document.getElementById('rp-'+id)?.addEventListener('change', e => { setRp(id, e.target.checked, partnerOf(id)); renderNav(); renderChar(id); });
  document.getElementById('rp-with-'+id)?.addEventListener('change', e => { setRp(id, true, e.target.value); renderNav(); renderChar(id); });
  document.getElementById('addplace-'+id)?.addEventListener('click', () => {
    const v = document.getElementById('place-'+id).value.trim(); if (!v || !s.region) return;
    PLACE_REGION[v] ||= s.region; if (s.zone) ZONE_OF[v] ||= s.zone;
    if (!c.places.includes(v)) { c.places.push(v); (c.customPlaces ||= []).push({ name: v, region: s.region, zone: s.zone || null }); }
    s.places.add(v); renderChar(id);
  });
  document.getElementById('wx-'+id)?.addEventListener('change', e => { weatherOn[HOME_OF[id]] = e.target.checked; renderChar(id); });
  document.querySelectorAll('[data-act]').forEach(cb => cb.addEventListener('change', e => {
    const l = e.target.dataset.act;
    if (l === 'Voyage') return setTrip(e.target.checked);
    if (l === CONTRACT_ACT) { s.contractOff = !e.target.checked;
      if (e.target.checked && !activeContract(id)) CONTRACTS[id] = { start: isoDay(rpDay) };
      if (!e.target.checked && CONTRACTS[id]?.start === isoDay(rpDay)) delete CONTRACTS[id]; }   // contrat créé par erreur aujourd'hui
    if (e.target.checked) { s.checked.add(l); if (!s.slots[l] && guessSlot(l)) s.slots[l] = [...guessSlot(l)]; if (RANDOM_ACTS[l] && !s.details?.[l]) (s.details ||= {})[l] = drawFor(l); }
    else { s.checked.delete(l); projUncheck(id, l); delete s.slots[l]; clearWith(id, l); if (RANDOM_ACTS[l] && s.details) delete s.details[l]; }
    renderChar(id);
  }));
  document.querySelectorAll('[data-join-from]').forEach(b => b.addEventListener('click', () => { joinAct(id, b.dataset.joinFrom, b.dataset.joinAct); renderChar(id); }));
  document.querySelectorAll('[data-share]').forEach(b => b.addEventListener('click', () => {
    setWith(id, b.dataset.shareAct, b.dataset.share, b.getAttribute('aria-pressed') !== 'true'); renderChar(id);
  }));
  document.querySelectorAll('details[data-with-fold]').forEach(d => d.addEventListener('toggle', () => { const k = id + ':' + d.dataset.withFold; d.open ? withOpen.add(k) : withOpen.delete(k); }));
  document.querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => {
    const l = b.dataset.for;
    const cur = new Set(s.slots[l] || []), id2 = b.dataset.slot;
    cur.has(id2) ? cur.delete(id2) : cur.add(id2);
    s.slots[l] = SLOTS.map(x => x.id).filter(x => cur.has(x));
    if (s.slots[l].length) lastSlot[l] = s.slots[l]; else delete s.slots[l];
    renderChar(id);
  }));
  document.getElementById('manage-acts-'+id)?.addEventListener('click', () => { s.manageActs = !s.manageActs; s.renaming = null; renderChar(id); });
  document.querySelectorAll('details[data-night-fold]').forEach(d => d.addEventListener('toggle', () => setNightOpen(d.dataset.nightFold, d.open)));
  document.querySelectorAll('details[data-fold]').forEach(d => d.addEventListener('toggle', () => setFolded(id, d.dataset.fold, !d.open)));
  document.querySelectorAll('[data-fold-all]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('details[data-fold]').forEach(d => { setFolded(id, d.dataset.fold, b.dataset.foldAll === '1'); d.open = b.dataset.foldAll !== '1'; });
  }));
  document.querySelectorAll('[data-act-cat]').forEach(sel => sel.addEventListener('change', () => { moveAct(c, sel.dataset.actCat, sel.value); renderChar(id); }));
  document.querySelectorAll('[data-rename]').forEach(b => b.addEventListener('click', () => { s.renaming = b.dataset.rename; renderChar(id); document.getElementById('rename-'+id)?.focus(); }));
  document.querySelectorAll('[data-rename-cancel]').forEach(b => b.addEventListener('click', () => { s.renaming = null; renderChar(id); }));
  const renameOk = k => {
    const v = document.getElementById('rename-'+id).value.trim(); if (!v) return;
    if (catsOf(c).some(x => x !== k && catLabel(c, x).toLowerCase() === v.toLowerCase())) return;
    renameCat(c, k, v); s.renaming = null; renderChar(id);
  };
  document.querySelectorAll('[data-rename-ok]').forEach(b => b.addEventListener('click', () => renameOk(b.dataset.renameOk)));
  document.getElementById('rename-'+id)?.addEventListener('keydown', e => { if (e.key === 'Enter') renameOk(s.renaming); });
  document.querySelectorAll('[data-cat-del]').forEach(b => b.addEventListener('click', () => { c.customCats = (c.customCats || []).filter(x => x.key !== b.dataset.catDel); renderChar(id); }));
  document.getElementById('newcat-add-'+id)?.addEventListener('click', () => {
    const v = document.getElementById('newcat-'+id).value.trim(); if (!v) return;
    if (catsOf(c).some(k => catLabel(c, k).toLowerCase() === v.toLowerCase())) return;
    (c.customCats ||= []).push({ key: 'cat-' + Date.now().toString(36), label: v }); renderChar(id);
  });
  document.querySelectorAll('[data-act-remove]').forEach(b => b.addEventListener('click', () => {
    const l = b.dataset.actRemove; s.actDel = null;
    // Définitif : retirée de la liste (et des activités ajoutées) ; masquée pour de bon si elle vient de la fiche de base.
    c.removedActs.add(l); pullAct(c, l); c.addedActs = (c.addedActs || []).filter(x => x !== l); if (c.actCat) delete c.actCat[l];
    s.checked.delete(l); delete s.slots[l]; renderChar(id); }));
  document.querySelectorAll('[data-special-remove]').forEach(b => b.addEventListener('click', () => {
    const l = b.dataset.specialRemove; s.actDel = null; s.specials = s.specials.filter(x => x !== l); s.checked.delete(l); delete s.slots[l]; renderChar(id); }));
  document.querySelectorAll('[data-act-del]').forEach(b => b.addEventListener('click', () => { s.actDel = b.dataset.actDel; renderChar(id); }));
  document.getElementById('add-'+id).addEventListener('click', () => {
    const inp = document.getElementById('special-'+id), v = inp.value.trim(); if (!v) return;
    if (document.getElementById('keep-'+id).checked) { c.removedActs?.delete(v); (c.acts.quotidien ||= []).push(v); (c.addedActs ||= []).push(v); }
    else s.specials.push(v);
    s.checked.add(v); renderChar(id);
  });
  document.getElementById('done-'+id).addEventListener('click', () => { s.done = true; s.doneAt ??= Date.now(); renderNav(); renderChar(id); window.RP_SYNC?.saveNow(); window.RP_DISCORD?.send(id); });
}

// ---------- Profils : une carte par chasseur, tirée de sa fiche ----------
const profil = id => { const f = FICHES[id] || {}, port = fpStr(f.portrait), comp = fpRows(f, 'comp').filter(r => fpFull(r, 'comp')); return {
  img: /^[a-z0-9]+$/.test(port) ? port : '', age: fpBirth(id, f).age, vie: fpStr(f.vie).trim(), rythme: fpStr(f.rythme).trim(), comps: comp.map(r => [fpStr(r.n) || '…', REGLE.niveau('comp', r)]) }; };
function renderProfils() {
  root.className = 't-yokai';
  C.forEach(c => { if (FICHES[c.id] === undefined) window.RP_SYNC?.watchFiche?.(c.id); else fpLoadImgs(c.id); });
  const todo = '<span class="fp-todo">À compléter</span>';
  document.getElementById('view').innerHTML = `
    <p class="ev-back"><button type="button" class="link" data-go="home">‹ Compendium</button></p>
    <header><p class="kicker">${APP_NAME}</p><h1>Profils</h1></header>
    <div class="pro-list">${C.map(c => { const p = profil(c.id), t = THEMES[c.theme], fact = (l, v) => `<div><dt>${l}</dt><dd>${v}</dd></div>`; return `
      <article class="pro" style="${vars(t)}">
        <figure class="pro-img"><span class="pro-ph" aria-hidden="true">${t.glyph}</span>${p.img ? fpImgTag(c.id, p.img, 'Portrait de ' + c.name) : ''}</figure>
        <div class="pro-body"><h2>${c.name}<small>${c.surname || ''}</small></h2>
          <dl>${fact('Âge', p.age ? esc(p.age) + (/^\d+$/.test(p.age) ? ' ans' : '') : todo)}${fact('Lieu de vie', p.vie ? esc(p.vie) : todo)}${fact('Rythme de vie', p.rythme ? esc(p.rythme) : todo)}
          ${fact('Compétences', p.comps.length ? `<ul class="pro-comps">${p.comps.map(([n, d]) => `<li>${esc(n)}${d ? `<small>${esc(d)}</small>` : ''}</li>`).join('')}</ul>` : todo)}</dl>
          <p class="pro-foot"><button type="button" class="link" data-pro-fiche="${c.id}">Fiche complète</button><button type="button" class="link" data-go="${c.id}">Sa journée</button><small>Joué${isFem(c.id) ? 'e' : ''} par ${PLAYER_NAME[c.player]}</small></p></div>
      </article>`; }).join('')}</div>
    <p class="reserved">Chaque profil reprend la fiche du personnage : seul son joueur peut la modifier.</p>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pro-fiche]'); if (!b) return; state[b.dataset.proFiche].view = 'fiche'; go(b.dataset.proFiche); });

// ---------- Journal des entités : une page par Yokai trouvé ----------
// ENTITES : { id: { nom, kanji, nature, accroche, img, alt, histoire, comportement: [], faiblesses: [], signes: [[sens, texte]], temoin: perso, date: 'AAAA-MM-JJ', mot, exemple } } : lu par tous,
// une entité n'y arrive qu'une fois validée par un MJ. ENTITES_MJ : réglages réservés aux MJ (jamais envoyés aux autres joueurs).
let ENTITES = null, ENTITES_MJ = null;
const YK_MOTS = { jour: 'Pendant la journée', nuit: 'Pendant la nuit', eau: 'Au bord de l\'eau', maison: 'À la maison', ville: 'En ville', montagne: 'En montagne', foret: 'En forêt', dehors: 'En extérieur' };
const YK_SENS = { vue: ['eye', 'Vue'], ouie: ['bell', 'Ouïe'], odorat: ['flame', 'Odorat'], toucher: ['snow', 'Toucher'], instinct: ['warn', 'Instinct'] };
const isMjMe = () => !!PLAYERS.find(p => p.id === me)?.mj;
const entites = () => Object.entries(ENTITES || {}).filter(([, y]) => y).sort((a, b) => b[1].date.localeCompare(a[1].date));
const ykView = { id: null };
const ykKanji = y => [...(y.kanji || '')].map(k => `<i>${esc(k)}</i>`).join('');   // un caractère par ligne
const ykEx = y => y.exemple ? '<span class="yk-ex">Exemple</span>' : '';
const ykImg = y => /^data:image\//.test(y.img || '') ? `<img src="${esc(y.img)}" alt="${esc(y.alt || y.nom)}">` : `<span class="pro-ph" aria-hidden="true">${ONIBI}</span>`;
const ykCard = ([id, y]) => `<button type="button" class="yk-card" data-yk="${esc(id)}">
  <span class="yk-pic">${ykImg(y)}<span class="yk-kanji" lang="ja" aria-hidden="true">${ykKanji(y)}</span></span>
  <span class="yk-name">${esc(y.nom)}</span><small>Vu par ${esc(nameOf(y.temoin))}, le ${fmtIso(y.date)}</small>${ykEx(y)}</button>`;
const ykMjHtml = id => { const r = isMjMe() && ENTITES_MJ?.[id]; if (!r) return '';
  const row = (l, v) => `<div><dt>${l}</dt><dd>${v}</dd></div>`;
  return `<details class="yk-mj"><summary>${icon('eye')}Réglages du MJ <small>(invisibles des autres joueurs)</small></summary><dl class="yk-facts">
    ${row('Mots clefs', r.mots.map(m => `<span class="yk-mot">${esc(YK_MOTS[m])}</span>`).join(' '))}${row('Rareté', esc(r.rarete))}${row('Moment obligatoire', r.moment ? esc(r.moment) : 'Aucun')}
    ${row('Personnages concernés', r.persos?.length ? r.persos.map(i => esc(nameOf(i))).join(', ') : 'Tous')}${row('Seulement par une actualité', r.actu ? 'Oui' : 'Non')}</dl></details>`; };
const ykFiche = (id, y) => `
    <p class="ev-back"><button type="button" class="link" data-yk="">‹ Journal des entités</button></p>
    <article class="yk">
      <header class="yk-hero"><figure class="yk-pic">${ykImg(y)}</figure>
        <div class="yk-id"><p class="yk-kanji" lang="ja" aria-hidden="true">${ykKanji(y)}</p><div><p class="kicker">${esc(y.nature || 'Yokai')}</p><h1>${esc(y.nom)}</h1>${ykEx(y)}
          ${y.accroche ? `<p class="yk-epi">${esc(y.accroche)}</p>` : ''}
          <dl class="yk-facts"><div><dt>Témoin</dt><dd>${C.some(c => c.id === y.temoin) ? `<button type="button" class="link" data-go="${y.temoin}">${esc(nameOf(y.temoin))}</button>` : esc(y.temoin || '')}</dd></div>
            <div><dt>Manifestation</dt><dd>${fmtIso(y.date)}</dd></div><div><dt>Mot clef</dt><dd><span class="yk-mot">${esc(YK_MOTS[y.mot] || y.mot || '')}</span></dd></div></dl></div></div></header>
      ${y.signes?.length ? `<section><h2>Signes</h2><p class="reserved">Ce que ${esc(nameOf(y.temoin))} a perçu avant de le voir.</p>
        <ul class="yk-signes">${y.signes.map(([s, t]) => { const [ic, l] = YK_SENS[s] || YK_SENS.instinct; return `<li>${icon(ic)}<div><b>${l}</b><p>${esc(t)}</p></div></li>`; }).join('')}</ul></section>` : ''}
      ${y.histoire ? `<section><h2>Histoire</h2>${y.histoire.split('\n').map(t => `<p class="yk-text">${esc(t)}</p>`).join('')}</section>` : ''}
      <div class="yk-cols">${[['Comportement', y.comportement, 'comp'], ['Faiblesses', y.faiblesses, 'faib']].map(([t, L, k]) => L?.length ? `<section><h2>${t}</h2><ul class="yk-list ${k}">${L.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '').join('')}</div>
      ${ykMjHtml(id)}</article>`;
function renderJournal() {
  root.className = 't-yokai';
  const L = entites(), y = ykView.id && ENTITES?.[ykView.id];
  document.getElementById('view').innerHTML = y ? ykFiche(ykView.id, y) : `
    <p class="ev-back"><button type="button" class="link" data-go="home">‹ Compendium</button></p>
    <header><p class="kicker">${APP_NAME}</p><h1>Journal des entités</h1></header>
    ${L.length ? `<div class="yk-grid">${L.map(ykCard).join('')}</div>` : '<p class="reserved">Le Journal est encore vide.</p>'}
    <p class="reserved">Un Yokai entre dans ce Journal quand un personnage l'a vu et qu'un MJ a validé sa fiche.</p>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-yk]'); if (!b) return; ykView.id = b.dataset.yk || null; go('journal', true); });

// ---------- Contrats de chasse d'Unegen ----------
// Chaque semaine (du lundi 5 h au lundi suivant), 0 à 3 contrats sont proposés, chacun un jour tiré au sort. Le tirage vient de la date seule : il est le
// même sur tous les appareils et ne demande aucun service. Un contrat accepté est recopié en entier dans shared/contrats : changer le bestiaire ou les
// barèmes ne modifie jamais un contrat déjà pris. Seul le joueur d'Unegen répond aux offres ; les autres voient ses chasses en cours et terminées.
// { items: { clé: { ...contrat, st: 'cours' | 'fini' | 'refus', d (1er jour), av: { perso: true }, res: 'ok' | 'echec', fin, bonus, gain, arch } } }
let CONTRATS = null;   // rempli par sync.js
const CONTRATS_DE = ['unegen'];
const CT_NIV = ['Facile', 'Intermédiaire', 'Élite'], CT_SIT = { solo: 'En solo', groupe: 'En groupe', choix: 'Au choix, seul ou en groupe' };
// Rangs : niveau, points de réputation, prime de base et supplément par jour. 1 gil = 1 yen : au Japon, une commune paie de 5 000 à 50 000 yens par ours abattu.
const CT_RANGS = { D: [0, 10, 6000, 12000, 3000], C: [0, 15, 14000, 26000, 5000], B: [1, 25, 40000, 65000, 9000], A: [1, 40, 90000, 150000, 15000], S: [2, 70, 220000, 380000, 25000], SS: [2, 110, 500000, 800000, 40000], SSS: [2, 180, 1200000, 2000000, 80000] };
const CT_ORDRE = Object.keys(CT_RANGS), CT_GROUPE = ['SS', 'SSS'];   // rangs toujours en groupe
// Réputation : titre, rang débloqué, points à atteindre, contrats du rang précédent à remplir. D et C sont ouverts dès le départ.
// Prime obtenue : + 20 % des points. Échec : moitié des points perdue, sans jamais redescendre sous un jalon atteint.
const CT_JALONS = [['Chasseur de passage', 'C', 0, 0], ['Pisteur', 'B', 60, 2], ['Traqueur', 'A', 160, 3], ['Chasseur d\'élite', 'S', 320, 3], ['Fléau des bêtes', 'SS', 560, 2], ['Légende vivante', 'SSS', 900, 2]];
// Chances selon l'écart avec le meilleur rang débloqué : les contrats suivent la réputation, les petits rangs se font rares.
const CT_CHANCES = [26, 30, 22, 12, 6, 3, 2];
// Zones : région, lieu, chances, autorités émettrices possibles (tirées au sort avec la zone).
const CT_ZONES = {
  rubis: ['Othard', 'Mer de Rubis', 6, ["Confédération de la mer de Rubis", "Kojins", "Village d'Isari"]], yanxia: ['Othard', 'Yanxia', 7, ["Enclave domienne", "Village de Namai", "Temple des Héritiers des Dosojins", "Liujia"]], doma: ['Othard', 'Doma', 5, ["Enclave domienne", "Maison Rijin", "Shinobis de Doma"]],
  kugane: ['Hingashi', 'Environs de Kugane', 6, ["Sekiseigumi", "Marchands de Kugane", "Compagnie de l'Est d'Aldenard"]], shirogane: ['Hingashi', 'Shirogane', 3, ["Sekiseigumi", "Habitants de Shirogane"]], steppe: ['Othard', "Steppe d'Azim", 4, ["Marchands du Ralliement", "Tribu Mol", "Tribu Oronir", "Tribu Adarkim", "Tribu Kha", "Tribu Dotharl", "Tribu Qestir", "Tribu Buduga", "Tribu Himaa"]],
  nagxia: ['Othard', 'Nagxia', 3, ["Résistance de Nagxia"]], dalmasca: ['Othard', 'Dalmasca', 2, ["Résistance dalmasque", "Clan Centurio"]],
  noscea: ['Eorzea', 'Noscea', 2, ["Le Maelstrom", "Guilde des pêcheurs de Limsa Lominsa", "Casaques Jaunes", "Pirates"]], sombre: ['Eorzea', 'Sombrelinceul', 2, ["L'Ordre des Deux Vipères", "Guilde des tanneurs de Gridania", "Guilde des botanistes", "Flèches Divines"]], thanalan: ['Eorzea', 'Thanalan', 2, ["Les Immortels", "Guilde des mineurs d'Ul'dah", "Lames de cuivre"]], mordhona: ['Eorzea', 'Mor Dhona', 1, ["Aventuriers du Glas des revenants", "Héritiers de la Septième Aube"]],
  coerthas: ['Eorzea', 'Coerthas', 2, ["Templiers d'Ishgard", "Clan Centurio", "Maison Fortemps", "Maison Dzemael"]], dravania: ['Eorzea', 'Dravania', 1, ["Aventuriers d'Idyllée", "Gobelins de la Main indigo"]], gyr: ['Eorzea', 'Gyr Abania', 2, ["République d'Ala Mhigo"]],
  thavnair: ['Ilsabard', 'Thavnair', 2, ["Ost Rayonnant", "Pêcheurs de Yedlihmad"]], mersud: ['Ilsabard', 'Îles des Mers du Sud', 1, ["Ost Rayonnant"]], garlemald: ['Ilsabard', 'Garlemald', 1, ["Contingent d'Ilsabard"]], werlyt: ['Ilsabard', 'Werlyt', 1, ["Habitants de Rocasternes", "République de Werlyt"]], bozja: ['Ilsabard', 'Bozja', 1, ["Résistance bozjienne"]],
  tural: ['Tural', "Yak T'el", 1, ["Légion de l'Aurore", "Chasseurs de Yak T'el", "Habitants de Mamook"]], shaaloani: ['Tural', 'Shaaloani', 1, ["Compagnie d'exploitation minière de Shaaloani"]], kozama: ['Tural', "Kozama'uka", 1, ["Légion de l'Aurore", "Hanu Hanu", "Mobelins", "Embarcadère de Poga"]], urqopacha: ['Tural', 'Urqopacha', 1, ["Légion de l'Aurore", "Pelupelu", "Yok Huy"]] };
const CT_PARTOUT = ['Clan Centurio', .1];   // peut émettre un contrat dans n'importe quelle zone : une fois sur dix, en plus des zones où il est déjà nommé
// Bestiaire : vrais monstres de FFXIV, sous leur nom français officiel, placés dans leur zone du jeu. Doma, Shirogane, les environs de Kugane, les Mers du Sud, Nagxia,
// Dalmasca et Werlyt n'ont pas de bestiaire à elles dans le jeu : elles reprennent celui des régions voisines.
// Nom, pluriel, dessin, palier (0 : D et C ; 1 : B ; 2 : A ; 3 : S à SSS), zones, nombre (de, à), signalement, preuve à rapporter. Paliers 1 à 3 : les « élites » du jeu, à leur rang.
const CT_CIBLES = [
  ['Requin volant', 'Requins volants', 'requin', 0, 'rubis shirogane mersud', 2, 4, 'Ils rôdent autour des jonques à l\'heure où l\'on vide le poisson.', 'les ailerons'],
  ['Raie rayée', 'Raies rayées', 'raie', 0, 'rubis shirogane mersud', 3, 6, 'Les pêcheuses de perles n\'osent plus plonger. Deux d\'entre elles ont été piquées.', 'les dards'],
  ['Serpent de mer', 'Serpents de mer', 'serpent', 0, 'rubis kugane shirogane mersud', 2, 4, 'Ils s\'enroulent aux ancres et font chavirer les petites barques.', 'les peaux entières'],
  ['Shiranui', 'Shiranui', 'esprit', 0, 'rubis kugane shirogane', 3, 6, 'Des feux dansent sur l\'eau la nuit. Les barques qui les suivent ne rentrent pas.', 'leurs cendres, dans une urne scellée'],
  ['Serpent d\'eau', 'Serpents d\'eau', 'serpent', 0, 'yanxia doma nagxia', 4, 8, 'Les paysans n\'osent plus entrer dans l\'eau pour repiquer le riz.', 'les peaux entières'],
  ['Tigre yanxien', 'Tigres yanxiens', 'tigre', 0, 'yanxia doma nagxia', 1, 3, 'Des empreintes tout autour du puits, et trois chèvres de moins.', 'les griffes'],
  ['Vanara', 'Vanaras', 'singe', 0, 'yanxia doma nagxia', 3, 6, 'Ils vident les vergers et jettent des pierres à qui proteste.', 'un collier par bête'],
  ['Rhinoscarabée', 'Rhinoscarabées', 'guepe', 0, 'yanxia doma kugane', 4, 8, 'Ils percent les greniers et les toits de chaume.', 'les cornes'],
  ['Dhole de la steppe', 'Dholes de la steppe', 'loup', 0, 'steppe', 4, 8, 'La meute suit les troupeaux et ne craint plus les feux de camp.', 'les queues'],
  ['Baras', 'Baras', 'tigre', 0, 'steppe', 1, 3, 'Il a pris un cheval au milieu du campement, sans réveiller les chiens.', 'les crocs'],
  ['Vombrellule', 'Vombrellules', 'guepe', 0, 'steppe', 5, 10, 'Leur bourdonnement affole les bêtes. Un troupeau entier s\'est dispersé.', 'les ailes'],
  ['Khun chuluu', 'Khun chuluu', 'golem', 0, 'steppe', 2, 3, 'Les vieilles pierres se sont remises en marche sur la piste des marchands.', 'un éclat de chacune'],
  ['Fileuse', 'Fileuses', 'araignee', 0, 'gyr dalmasca', 4, 8, 'Elles ont tendu leurs toiles en travers du seul sentier praticable.', 'les crochets à venin'],
  ['Pantera', 'Panteras', 'tigre', 0, 'gyr dalmasca', 1, 3, 'Elle suit les convois de loin et choisit toujours le dernier homme.', 'la peau'],
  ['Frelon gazelle', 'Frelons gazelles', 'guepe', 0, 'gyr werlyt', 4, 8, 'Un nid gros comme une charrette, à deux pas du village.', 'les dards'],
  ['Vrai griffon', 'Vrais griffons', 'rapace', 0, 'gyr', 1, 2, 'Il emporte les messagers montés, puis laisse tomber les selles.', 'les serres'],
  ['Grizzli de montagne', 'Grizzlis de montagne', 'ours', 0, 'gyr werlyt dravania', 1, 3, 'Il a pris goût aux provisions des carriers et défonce les portes.', 'la patte droite'],
  ['Bhut glacial', 'Bhuts glaciaux', 'esprit', 0, 'gyr nagxia', 3, 5, 'Le froid tombe d\'un coup dans la vieille ruine, même en plein été.', 'leurs cendres, dans une urne scellée'],
  ['Loup cendré', 'Loups cendrés', 'loup', 0, 'coerthas', 3, 6, 'On les entend chaque nuit un peu plus près des remparts.', 'les queues'],
  ['Ours polaire', 'Ours polaires', 'ours', 0, 'coerthas', 1, 3, 'La faim l\'a fait descendre des glaciers jusqu\'aux premières fermes.', 'la peau'],
  ['Hippogriffe', 'Hippogriffes', 'rapace', 0, 'coerthas mordhona', 2, 4, 'Ils plongent sur tout ce qui porte une crinière.', 'les rémiges'],
  ['Ours brun', 'Ours bruns', 'ours', 0, 'dravania', 2, 4, 'Ils ont pillé le camp de chasse et n\'ont laissé que les marmites.', 'les griffes'],
  ['Bandersnatch', 'Bandersnatchs', 'loup', 0, 'dravania', 2, 5, 'Ils traquent les chocobos sauvages, et maintenant ceux des voyageurs.', 'les crocs'],
  ['Wyverne dravanienne', 'Wyvernes dravaniennes', 'dragon', 0, 'dravania', 1, 2, 'Elles tournent au-dessus du col et attendent qu\'un chariot s\'attarde.', 'une écaille par bête'],
  ['Cobra des lacs', 'Cobras des lacs', 'serpent', 0, 'mordhona', 3, 6, 'Ils se chauffent sur la route, exactement de la couleur de la route.', 'les crochets'],
  ['Mégalocrabe', 'Mégalocrabes', 'crabe', 0, 'noscea mersud', 3, 6, 'Ils coupent les filets et pincent les ramasseurs à marée basse.', 'une pince par bête'],
  ['Coeurl des jungles', 'Coeurls des jungles', 'tigre', 0, 'noscea mersud', 1, 3, 'On ne voit de lui que deux moustaches et une ombre dans les fougères.', 'les moustaches'],
  ['Loup sauvage', 'Loups sauvages', 'loup', 0, 'noscea', 3, 6, 'Les bergers dorment à tour de rôle, et ce n\'est plus suffisant.', 'les queues'],
  ['Verrat sauvage', 'Verrats sauvages', 'sanglier', 0, 'sombre', 2, 5, 'Trois potagers retournés en une nuit, et une clôture neuve couchée à terre.', 'les défenses'],
  ['Adamankhélone', 'Adamankhélones', 'tortue', 0, 'sombre', 1, 2, 'Elle s\'est couchée en travers du chemin et mord ceux qui la contournent.', 'un éclat de carapace'],
  ['Vide-gousset Ventrerouge', 'Vide-goussets Ventrerouge', 'bandit', 0, 'sombre', 4, 7, 'Ils connaissent les horaires des convois. Quelqu\'un les renseigne.', 'leurs masques'],
  ['Yarzon charognard', 'Yarzons charognards', 'araignee', 0, 'sombre thanalan', 4, 8, 'Ils déterrent les morts, et commencent à ne plus attendre.', 'les pattes avant'],
  ['Peiste sablon', 'Peistes sablon', 'dragon', 0, 'thanalan dalmasca', 2, 4, 'Son souffle raidit les membres. Un porteur est revenu la main grise.', 'la langue'],
  ['Crabe d\'Akyaali', 'Crabes d\'Akyaali', 'crabe', 0, 'thavnair', 3, 6, 'Ils ont pris la plage, les paniers et la cabane du pêcheur.', 'une pince par bête'],
  ['Bhujanga', 'Bhujanga', 'serpent', 0, 'thavnair', 2, 4, 'Il attend dans les racines, à hauteur de cheville.', 'les crochets'],
  ['Kacchapa', 'Kacchapa', 'tortue', 0, 'thavnair', 1, 3, 'Il a piétiné deux étals d\'épices et semble y avoir pris goût.', 'un éclat de carapace'],
  ['Canis lupinus', 'Canes lupini', 'loup', 0, 'garlemald werlyt', 3, 6, 'Ils chassent dans les rues vides, entre les maisons abandonnées.', 'les queues'],
  ['Ours d\'Éblana', 'Ours d\'Éblana', 'ours', 0, 'garlemald', 1, 2, 'La neige garde ses traces : elles font le tour de chaque abri.', 'la peau'],
  ['Vengeur autonome', 'Vengeurs autonomes', 'golem', 0, 'garlemald werlyt', 1, 3, 'Plus personne ne le commande, et il continue sa ronde.', 'le noyau magitek'],
  ['Taïpan de Bozja', 'Taïpans de Bozja', 'serpent', 0, 'bozja', 3, 6, 'Les sapeurs en trouvent dans chaque tranchée rouverte.', 'les crochets'],
  ['Bandersnatch de Bozja', 'Bandersnatchs de Bozja', 'loup', 0, 'bozja', 2, 5, 'Ils suivent l\'odeur des cuisines de campagne.', 'les crocs'],
  ['Spectre de Bozja', 'Spectres de Bozja', 'esprit', 0, 'bozja', 3, 5, 'La citadelle est tombée, mais ses morts tiennent encore la muraille.', 'leurs cendres, dans une urne scellée'],
  ['Morbol turalien', 'Morbols turaliens', 'plante', 0, 'kozama', 1, 2, 'L\'odeur suffit à fermer le chemin sur une demi-malm.', 'une liane'],
  ['Poliste', 'Polistes', 'guepe', 0, 'kozama', 5, 9, 'Les récolteurs ont abandonné leurs paniers et courent encore.', 'les dards'],
  ['Ocelot', 'Ocelots', 'tigre', 0, 'kozama tural', 2, 4, 'Il visite les poulaillers et referme presque la porte derrière lui.', 'une touffe de poils tachetés'],
  ['Endeuilleur', 'Endeuilleurs', 'araignee', 0, 'kozama tural', 3, 6, 'Son nom vient de ceux qui restent.', 'les crochets à venin'],
  ['Morpho bleu', 'Morphos bleus', 'guepe', 0, 'tural', 5, 9, 'Leur poussière d\'ailes endort. On a retrouvé un cueilleur au bout de deux jours.', 'les ailes intactes'],
  ['Aspic', 'Aspics', 'serpent', 0, 'shaaloani', 3, 6, 'Les éleveurs perdent un rroneek par semaine le long de la voie ferrée.', 'les crochets'],
  ['Crabe virevolteur', 'Crabes virevolteurs', 'crabe', 0, 'shaaloani', 4, 8, 'On les prend pour des buissons poussés par le vent. C\'est une erreur.', 'une pince par bête'],
  ['Loup argenté', 'Loups argentés', 'loup', 0, 'urqopacha', 3, 6, 'La meute coupe la route des alpagas à chaque passage du col.', 'les queues'],
  ['Bandercoeurl', 'Bandercoeurls', 'tigre', 0, 'urqopacha', 1, 2, 'Il laisse passer les caravanes chargées et suit celles qui boitent.', 'les moustaches'],
  ['Gauki la Lame forte', 'Gauki la Lame forte', 'tortue', 1, 'rubis shirogane', 1, 1, 'Pillard des Kojins rouges, fine lame. Plusieurs pêcheurs ont croisé sa route.', 'son sabre'],
  ['Guhuo Niao', 'Guhuo Niao', 'rapace', 1, 'rubis kugane shirogane', 1, 1, 'Il imite les pleurs d\'un nourrisson. Ses victimes sont retrouvées vidées de leur sang.', 'une plume noire'],
  ['Deidar', 'Deidar', 'golem', 1, 'yanxia doma kugane', 1, 1, 'La tête d\'un colosse d\'argile, éveillée par un rituel manqué. Elle roule en quête d\'un corps.', 'l\'ofuda collé à son front'],
  ['Gyorai le Vif', 'Gyorai le Vif', 'bandit', 1, 'yanxia doma nagxia', 1, 1, 'Ancien marchand namazu, devenu brigand. Rapide, et mauvais perdant.', 'sa bourse'],
  ['Kurma', 'Kurma', 'tortue', 1, 'steppe', 1, 1, 'Une vénérable carapace qui a déjà coûté la vie à bien des chasseurs. Les tribus la saluent.', 'un éclat de carapace'],
  ['Aswang', 'Aswang', 'dragon', 1, 'steppe nagxia', 1, 1, 'Un lézard ailé que l\'on croyait inventé par un marchand trop bavard.', 'une membrane d\'aile'],
  ['Ouzelum', 'Ouzelum', 'rapace', 1, 'gyr dalmasca', 1, 1, 'Un gagana géant au bec en faucille. Des enfants ont disparu.', 'le bec'],
  ['Gwas-y-neidr', 'Gwas-y-neidr', 'guepe', 1, 'gyr werlyt', 1, 1, 'La plus forte de son espèce : elle a dévoré tous ses prétendants.', 'une aile'],
  ['Manes', 'Manes', 'esprit', 1, 'gyr bozja', 1, 1, 'Un noble oublié dans un cachot secret d\'Ala Mhigo. Il réclame encore qu\'on lui ouvre.', 'la clé de sa cellule'],
  ['Naul', 'Naul', 'dragon', 1, 'coerthas', 1, 1, 'Cette wyverne a pris part à la ruine de la Veille d\'Acier. Le Saint-Siège paie pour sa tête.', 'une corne'],
  ['Texta', 'Texta', 'loup', 1, 'dravania', 1, 1, 'Pourquoi chasser, quand les caravanes livrent les repas ?', 'les crocs'],
  ['Roi des sangsues', 'Roi des sangsues', 'plante', 1, 'mordhona', 1, 1, 'Il a grossi dans les eaux troubles du lac, et il a encore soif.', 'sa ventouse'],
  ['Casque noir', 'Casque noir', 'crabe', 1, 'noscea mersud', 1, 1, 'Il porte le casque d\'un aventurier, et en cherche un plus grand. L\'ancien propriétaire est parfois encore dedans.', 'le casque'],
  ['Sophie la dardante', 'Sophie la dardante', 'guepe', 1, 'sombre thanalan', 1, 1, 'Un frelon géant engraissé aux abeilles, et pourtant très agile.', 'le dard'],
  ['Iravati', 'Iravati', 'mammouth', 1, 'thavnair nagxia', 1, 1, 'Il a bu les élixirs des alchimistes, et presque tous leurs secrets.', 'une défense'],
  ['Rosier de l\'empereur', 'Rosier de l\'empereur', 'plante', 1, 'garlemald werlyt', 1, 1, 'Offert à l\'empereur, échappé de sa serre, et parfaitement remis du froid.', 'une rose entière'],
  ['Pita dément', 'Pita dément', 'plante', 1, 'urqopacha', 1, 1, 'Il aurait dû faner depuis longtemps. Il frappe encore.', 'le cœur de la plante'],
  ['Go\'ozoabek\'be', 'Go\'ozoabek\'be', 'singe', 1, 'kozama', 1, 1, 'Il a déjà tué chez les Hanuhanu, et il recommencera.', 'ses griffes'],
  ['Hadoll Ja le foufeuillu', 'Hadoll Ja le foufeuillu', 'plante', 1, 'tural', 1, 1, 'Un démon de feuillage qui appelle l\'orage sur les villages.', 'son masque de feuilles'],
  ['Uktena', 'Uktena', 'serpent', 1, 'shaaloani', 1, 1, 'Des écailles d\'argent, et des voyageurs avalés d\'une seule bouchée.', 'trois écailles d\'argent'],
  ['Funa Yurei', 'Funa Yurei', 'esprit', 2, 'rubis shirogane mersud', 1, 1, 'Un noyé qui demande une louche pour remplir ta barque. N\'en donne qu\'une sans fond.', 'la louche'],
  ['Oni Yumemi', 'Oni Yumemi', 'oni', 2, 'rubis kugane shirogane', 1, 1, 'Il assomme ses proies et les dévore pendant qu\'elles rêvent.', 'son dard glacé'],
  ['Kamaitachi', 'Kamaitachi', 'loup', 2, 'kugane yanxia doma', 1, 1, 'Le vent passe, et la plaie s\'ouvre sans une goutte de sang.', 'une lame de faux'],
  ['Angada', 'Angada', 'singe', 2, 'yanxia doma nagxia', 1, 1, 'Fils d\'un grand chef vanara, déjà plus fort que son père. Il vit seul et tient à le rester.', 'son collier'],
  ['Gajasura', 'Gajasura', 'mammouth', 2, 'yanxia doma nagxia dalmasca', 1, 1, 'Chef des Matangas chassés de leurs terres, qui vivent désormais de pillage.', 'son arme'],
  ['Girimekhala', 'Girimekhala', 'mammouth', 2, 'steppe', 1, 1, 'Les anciens l\'appellent la montagne qui marche. Une balle de mousquet y a rebondi.', 'une défense'],
  ['Sum', 'Sum', 'grenouille', 2, 'steppe', 1, 1, 'Sa peau rouge sang ne se cache pas. C\'est un avertissement.', 'un lambeau de peau rouge'],
  ['Vochstein', 'Vochstein', 'rapace', 2, 'gyr', 1, 1, 'L\'étalon griffon d\'un célèbre élevage, relâché pour qu\'aucun soldat ne le monte.', 'une rémige dorée'],
  ['Aqrabuamelu', 'Aqrabuamelu', 'araignee', 2, 'gyr dalmasca werlyt bozja', 1, 1, 'Un scorpion de lave qui boit le céruleum. Chaque réservoir le rend plus brûlant.', 'son aiguillon'],
  ['Mirka', 'Mirka', 'singe', 2, 'coerthas', 1, 1, 'Une yétie cornue, chose rare. Si elle grandit, toutes les autres la suivront.', 'une corne'],
  ['Seigneur des wyvernes', 'Seigneur des wyvernes', 'dragon', 2, 'dravania', 1, 1, 'La plus vieille des wyvernes. Aucun canon n\'a encore su l\'atteindre.', 'une griffe'],
  ['Kurrea', 'Kurrea', 'grenouille', 2, 'mordhona', 1, 1, 'Elle volait le gibier des chasseurs. Elle a fini par préférer les chasseurs.', 'la peau'],
  ['Nahn', 'Nahn', 'crabe', 2, 'noscea mersud', 1, 1, 'Un crabe mangeur d\'hommes, ramené des profondeurs pour servir d\'arme.', 'la grande pince'],
  ['Girtab', 'Girtab', 'araignee', 2, 'sombre', 1, 1, 'Elle garde ses prises en vie dans sa toile, pour les manger fraîches.', 'une bobine de son fil'],
  ['Maahes', 'Maahes', 'tigre', 2, 'thanalan dalmasca', 1, 1, 'Échappé de l\'arène, il s\'est habitué au goût des caravaniers.', 'son collier d\'arène'],
  ['Sugriva', 'Sugriva', 'loup', 2, 'thavnair', 1, 1, 'Un chef de meute chassé par les siens, qui se venge sur tout ce qui passe.', 'sa fourrure'],
  ['Yilan', 'Yilan', 'grenouille', 2, 'thavnair nagxia', 1, 1, 'Sa lumière rapetisse les proies. Ensuite, il lui suffit d\'ouvrir la gueule.', 'un organe lumineux'],
  ['Minerva', 'Minerva', 'golem', 2, 'garlemald bozja', 1, 1, 'Une machine de guerre bâtie sur le modèle d\'un sasquatch. Elle n\'a pas froid.', 'le noyau magitek'],
  ['Trilleur de pluie', 'Trilleur de pluie', 'rapace', 2, 'kozama', 1, 1, 'Quand son chant s\'arrête, il est déjà trop tard pour s\'abriter.', 'une plume'],
  ['Rrax Yity\'a', 'Rrax Yity\'a', 'singe', 2, 'tural', 1, 1, 'Son nom veut dire « le cri du sang ». Il l\'a mérité.', 'une touffe de crinière'],
  ['Keheniheyamewi', 'Keheniheyamewi', 'plante', 2, 'shaaloani', 1, 1, '« La bouche qui souffle le poison ». On s\'y perd, puis on y entre.', 'une fiole de son souffle'],
  ['Reine des guêpes', 'Reine des guêpes', 'guepe', 2, 'urqopacha', 1, 1, 'Le bourdonnement s\'entend d\'une vallée à l\'autre.', 'son dard'],
  ['Okina', 'Okina', 'raie', 3, 'rubis shirogane mersud', 1, 1, 'Aux grandes marées, une ombre passe sous les jonques. Sa gueule est plus large que leur coque.', 'un fragment de nageoire'],
  ['Ôtake Maru', 'Ôtake Maru', 'oni', 3, 'kugane rubis shirogane', 1, 1, 'Un seigneur oni sorti du chaudron des enfers. Les moines refusent d\'en parler.', 'sa corne'],
  ['Gamma', 'Gamma', 'golem', 3, 'yanxia doma werlyt', 1, 1, 'Une arme impériale sans pilote, oubliée dans le noir. Elle, n\'a rien oublié.', 'son œil de verre'],
  ['Daidarabotchi', 'Daidarabotchi', 'golem', 3, 'yanxia doma', 1, 1, 'Une colline s\'est levée cette nuit. Les traces de pas sont devenues des étangs.', 'une poignée de sa terre'],
  ['Ô-tengu', 'Ô-tengu', 'rapace', 3, 'yanxia kugane doma', 1, 1, 'Il corrige les orgueilleux. Tu n\'es pas le premier chasseur qu\'on lui envoie.', 'son éventail'],
  ['Orghana', 'Orghana', 'golem', 3, 'steppe', 1, 1, 'La stèle d\'un héros xaela rejoue sa vengeance à travers la steppe, année après année.', 'un éclat de la stèle'],
  ['Mangeur d\'os', 'Mangeur d\'os', 'dragon', 3, 'gyr dalmasca', 1, 1, 'On le croyait éteint. La caravane est arrivée sans un seul chocobo.', 'un croc'],
  ['Udumbara', 'Udumbara', 'plante', 3, 'gyr nagxia', 1, 1, 'Patiente, silencieuse, sous tes pieds. Elle entend crier les plantes que l\'on piétine.', 'une graine'],
  ['Safat', 'Safat', 'dragon', 3, 'coerthas mordhona', 1, 1, 'Il vit au-dessus des nuages. Ses œufs éclosent en tombant.', 'une coquille d\'œuf'],
  ['Sênmurw', 'Sênmurw', 'rapace', 3, 'dravania coerthas', 1, 1, 'Le roi des griffons. Il emporte les bêtes par troupeaux.', 'une rémige'],
  ['Croabéros', 'Croabéros', 'grenouille', 3, 'noscea', 1, 1, 'Un gentilhomme s\'est penché pour ramasser une bague. On cherche encore le gentilhomme.', 'la bague'],
  ['Wulgaru', 'Wulgaru', 'plante', 3, 'sombre', 1, 1, 'Un arbre comme un autre, jusqu\'au matin où il manque les hommes attachés à son tronc.', 'une branche rouge'],
  ['Nunyunuwi', 'Nunyunuwi', 'golem', 3, 'thanalan', 1, 1, 'Gardien d\'un temple oublié, il dort parmi les rochers et se bat jusqu\'au bout.', 'la pierre de son front'],
  ['Sphatika', 'Sphatika', 'dragon', 3, 'thavnair nagxia', 1, 1, 'Des écailles de quartz et une langue comme un fouet.', 'une écaille de quartz'],
  ['Armstrong', 'Armstrong', 'golem', 3, 'garlemald bozja werlyt', 1, 1, 'L\'une des dernières machines de l\'Empire. Elle prend ses décisions toute seule.', 'le noyau magitek'],
  ['Kirlirger l\'abominable', 'Kirlirger l\'abominable', 'bandit', 3, 'urqopacha', 1, 1, 'Un chevalier géant sans honneur, qui n\'attaque que les nuits de brouillard.', 'son heaume'],
  ['Ihnuxokiy', 'Ihnuxokiy', 'guepe', 3, 'kozama', 1, 1, 'Les Hanuhanu l\'appellent le chevalier à l\'armure sanglante.', 'une plaque de sa carapace'],
  ['Neyozzoteel', 'Neyozzoteel', 'plante', 3, 'tural', 1, 1, 'Elle erre dans la jungle et devient folle à l\'odeur de l\'engrais.', 'son cœur ligneux'],
  ['Sansheya', 'Sansheya', 'esprit', 3, 'shaaloani', 1, 1, 'Une flamme bleue qui dort sous la terre, et que ses serviteurs réveillent en s\'y jetant.', 'une braise bleue']];
const CT_PALIER = { D: 0, C: 0, B: 1, A: 2, S: 3, SS: 3, SSS: 3 };
const CT_PRIMES = [['Rendu avant le dernier jour', 10, 2], ['Aucun dégât aux alentours', 10, 1], ['Preuve en parfait état', 15, 1], ['Discrétion totale', 15, 1], ['Aucun blessé', 10, 1]];   // condition, supplément en %, durée minimale
// Dessins : moitié droite d'une tête, le reste vient par symétrie (m) ; ou dessin entier (e). n : encre, p : papier, t : trait d'encre, q : trait de papier.
const CT_DESSINS = {
  plante: { m: { n: ['M0 20C22 18 38 34 38 52 38 72 22 82 0 82Z'], p: ['M0 48 5 57 10 47 15 56 20 45 25 53 32 41C31 60 18 70 0 70Z'], t: [['M10 22C14 10 24 4 34 8M24 28C34 18 44 18 48 26M34 66C44 68 48 78 46 88M22 78C28 84 30 92 26 98M6 80C8 88 8 94 4 98', 4.6]], q: [['M0 28V38M12 28 10 36', 1.8]] } },
  esprit: { e: { n: ['M50 3C60 20 84 34 84 60 84 84 70 97 50 97 30 97 16 84 16 60 16 44 27 38 28 22 38 28 42 36 42 43 50 34 54 20 50 3Z'], p: ['M31 58C38 54 45 58 46 66 38 69 31 66 31 58ZM69 58C62 54 55 58 54 66 62 69 69 66 69 58Z', 'M41 79C46 75 54 75 59 79 55 87 45 87 41 79Z'] } },
  golem: { m: { n: ['M0 6H15L22 15V33L15 41H0Z', 'M0 45H22L31 34 47 38 50 59 45 66 50 92 37 98 32 73 26 66 24 78H0Z', 'M0 81H21L25 98H9L6 87H0Z'], p: ['M5 20 17 18V26L7 28Z'], q: [['M0 52 8 59 4 69M35 45 41 56 37 63', 2]] } },
  tortue: { m: { n: ['M0 22C24 22 37 40 37 58 37 78 20 90 0 90Z', 'M0 2C9 2 11 12 8 21H0Z', 'M25 29C31 17 44 17 47 26 45 35 39 37 34 40Z', 'M34 73C43 76 47 86 42 93 34 93 28 88 25 81Z', 'M0 89H4L0 98Z'], p: ['M3 9 7 10 4 13Z'], q: [['M0 34H10L18 48 12 65H0M18 48H36M12 65 21 80M10 34 17 26', 2.4]] } },
  guepe: { m: { n: ['M0 17C8 17 13 24 10 31H0Z', 'M0 30C11 30 13 38 10 45H0Z', 'M0 45C13 48 15 62 11 74 8 85 4 90 0 98Z', 'M9 33C23 13 44 7 50 15 51 28 28 38 10 40Z', 'M9 42C24 41 41 52 41 60 35 67 18 54 9 46Z'], p: ['M4 21 9 22 7 27Z'], t: [['M3 18C6 10 10 6 15 4', 2.4]], q: [['M0 56H14M0 65H13M0 74H10', 3], ['M14 34 41 18M15 45 33 57', 1.6]] } },
  raie: { m: { n: ['M0 14 6 7 11 18C27 25 43 38 50 57 36 54 23 62 13 73 8 79 4 81 0 81Z'], p: ['M4 24 10 25 7 30Z'], t: [['M0 78V99', 4]], q: [['M5 40 11 42M5 47 11 49M5 54 11 56', 2], ['M19 35C27 39 34 45 39 50', 1.8]] } },
  grenouille: { m: { n: ['M0 30C6 30 10 28 14 22 18 11 33 11 35 24 35 30 33 34 30 37 42 47 47 61 40 74 50 80 51 92 44 95H28L22 88C14 92 6 92 0 92Z'], p: ['M18 25C21 18 29 18 31 25 28 30 21 30 18 25Z'], q: [['M0 57C12 57 23 53 31 44', 2.6], ['M31 62C33 70 30 78 24 84', 2.2], ['M3 40 5 42', 2]] } },
  mammouth: { m: { n: ['M0 8C14 6 24 12 27 23 40 18 51 28 50 46 48 60 38 64 29 58 28 66 23 72 17 74 12 77 11 84 9 98H0Z'], p: ['M11 41 21 37 18 44Z'], t: [['M20 71C21 90 36 97 44 82', 5]], q: [['M0 62H11M0 71H10M0 80H9M0 89H8', 1.8], ['M32 30C41 32 43 44 36 51', 2]] } },
  singe: { m: { n: ['M0 6C18 6 29 16 31 31 43 27 50 42 42 51 38 55 33 54 31 53 35 67 30 81 20 89 12 95 4 96 0 96Z'], p: ['M5 43C10 36 19 36 22 41 19 49 10 50 5 43Z', 'M0 65C10 64 17 68 17 74 14 81 7 83 0 83Z'], q: [['M0 53V60M2 57 5 60', 2], ['M34 37C40 36 42 42 37 46', 2]] } },
  oni: { m: { n: ['M0 22C9 20 16 21 20 25L29 2C38 13 38 28 31 37 41 45 41 65 32 77 24 90 12 97 0 97Z'], p: ['M7 48 27 39 23 52 11 55Z', 'M0 75 6 71 8 63 12 71 24 69C19 83 9 86 0 86Z'], q: [['M0 32V46M7 31 5 41', 2.2], ['M0 58 5 62', 2.2]] } },
  loup: { m: { n: ['M0 24 13 21 30 3 37 31 48 49 38 52 42 63 29 64 25 75 13 85 8 95 0 98Z'], p: ['M21 21 29 12 31 28Z', 'M9 47 27 39 24 48 14 52Z', 'M0 79H7L3 85 0 86Z'], q: [['M15 58 10 73', 2.4], ['M0 28V42M8 29 6 38', 2]] } },
  ours: { m: { n: ['M0 14C10 12 18 14 24 18 26 7 43 7 45 20 46 28 41 33 37 35 45 47 45 63 37 75 29 89 14 95 0 95Z'], p: ['M30 22C32 16 39 17 39 22 39 26 36 29 33 29ZM8 44 24 38C23 45 15 49 8 44Z', 'M0 60C7 59 11 62 9 66 7 70 3 71 0 71Z'], q: [['M0 54C13 54 19 62 18 71 17 81 8 85 0 85M0 71V77C4 81 9 80 11 76', 2.4], ['M30 48 20 66M36 50 27 69', 2]] } },
  tigre: { m: { n: ['M0 12C10 10 18 12 25 17 28 5 43 7 44 18 45 26 41 31 39 34 47 44 47 57 45 65L51 72 42 74 44 83 34 82C26 92 12 97 0 97Z'], p: ['M31 19C33 13 39 14 39 19 39 23 37 26 35 27ZM8 47C13 39 21 38 28 40 24 49 15 51 8 47Z', 'M0 61H9L5 68 0 70ZM7 79H12L9 88Z'], q: [['M0 17V31M9 17C11 23 9 28 5 32M19 19C20 25 17 30 12 33', 3], ['M46 48 32 51M46 59 31 58M43 70 30 65', 3], ['M0 70V75C4 81 12 80 15 74', 2.2]] } },
  sanglier: { m: { n: ['M0 3 4 12 8 2 12 13 17 6 19 16 34 4 39 24C45 34 45 46 39 56L31 66C31 82 22 94 0 94Z', 'M22 71C33 73 38 66 37 54 47 67 41 86 23 83Z'], p: ['M10 42 26 35 22 46Z', 'M5 77C10 74 12 83 7 85 4 86 3 79 5 77Z', 'M23 73C31 73 36 65 35 55 42 67 36 81 23 81Z'], q: [['M0 68C12 68 19 73 19 80 19 88 11 92 0 92', 2.4], ['M29 17 33 11 35 23', 2]] } },
  cerf: { m: { n: ['M0 42C6 41 10 43 13 46L31 41C29 52 20 56 14 56 13 69 9 81 6 91 4 96 2 97 0 97Z'], p: ['M5 60 12 57 10 63Z', 'M0 87H4L0 93Z'], t: [['M6 43C9 29 25 31 29 15M14 34C19 26 13 18 16 7M26 26C34 26 41 21 43 11M28 17 25 7', 4.2]], q: [['M0 50V72', 1.8]] } },
  rapace: { m: { n: ['M0 12C6 12 9 16 9 22L8 31C20 21 36 16 51 21 50 32 47 38 44 42L47 50 39 50 41 59 32 57 32 66 22 62C18 66 12 68 8 66L13 88 5 83 0 94Z'], p: ['M2 20 6 19 5 22Z', 'M0 23 2 23 0 29Z'], q: [['M12 41C24 32 34 29 45 29M12 50C21 43 29 41 38 42M13 58C18 53 23 51 29 51', 2.2], ['M0 42 4 46 0 50M0 54 4 58 0 62', 1.8]] } },
  crabe: { m: { n: ['M0 42C18 40 33 47 33 59 31 73 14 81 0 81Z', 'M40 36C29 31 27 14 38 5 36 13 38 18 42 20 44 13 48 9 50 12 55 25 50 36 40 36ZM4 30A5 5 0 1 0 14 30 5 5 0 1 0 4 30'], t: [['M8 42 9 32M31 53C40 49 42 42 41 33M31 64 44 61 49 74M29 71 40 75 43 88M22 77 31 85 29 96', 4.6]], q: [['M6 66C10 70 14 69 17 64M0 52C8 51 16 52 22 56', 2.2]] } },
  araignee: { m: { n: ['M0 50C16 49 21 62 19 75 17 87 8 94 0 94Z', 'M0 29C7 29 11 33 11 39 11 45 7 50 0 50Z'], p: ['M0 58 8 66 0 74ZM0 78 5 83 0 88Z', 'M3 35A2 2 0 1 0 7 35 2 2 0 1 0 3 35'], t: [['M8 36 26 22 30 2M10 41 35 35 48 16M10 47 34 54 49 76M9 52 28 68 32 96', 4.2], ['M4 29 6 22', 3]] } },
  dragon: { m: { n: ['M0 31C8 26 14 28 18 33 21 20 31 13 42 1 45 20 37 32 29 39L46 36 36 47 49 53 35 57 41 68 28 67C25 79 17 84 13 96L6 91 0 98Z'], p: ['M7 52 25 42 21 54Z', 'M3 77C6 74 9 78 7 81Z', 'M0 38 5 46 0 56Z'], t: [['M14 77C30 82 34 70 50 79', 3]], q: [['M0 86C5 88 9 86 12 82M12 62 18 70', 2]] } },
  bandit: { m: { n: ['M0 13 52 47C34 55 16 57 0 57Z', 'M0 60C6 60 12 60 18 59 19 74 11 82 0 82Z', 'M0 84C15 81 27 86 38 98H0Z'], p: ['M4 66 14 63 12 69Z'], q: [['M0 20V52M8 24 14 51M16 30 29 48', 1.8], ['M4 90 20 97', 2]] } },
  serpent: { e: { t: [['M18 86C44 101 90 94 82 77 74 62 24 76 24 57 24 41 66 49 63 28', 12]], n: ['M55 32C52 16 62 6 74 8 87 10 95 19 97 27L79 32C72 40 59 42 55 32Z', 'M8 80 20 81 19 91Z'], p: ['M72 17 79 18 74 22Z'], q: [['M18 86C44 101 90 94 82 77 74 62 24 76 24 57 24 41 66 49 63 28', 5, '1.6 5']] } },
  millepattes: { e: { t: [['M74 16C14 12 18 46 50 50 84 54 86 86 26 87', 25, '2 6.2'], ['M74 16C14 12 18 46 50 50 84 54 86 86 26 87', 13, '7 1.2'], ['M84 13C90 6 94 6 98 8M85 21C92 21 95 25 97 30M25 89C16 87 11 91 6 96M25 89C16 84 11 84 5 84', 2.6]], n: ['M72 8C84 6 92 13 90 19 88 27 78 28 71 25Z'], p: ['M82 13 86 15 82 17Z'] } },
  requin: { e: { n: ['M3 54C22 27 50 22 70 37L92 17C89 34 89 56 97 78L72 63C61 73 46 77 32 74L35 92C24 86 19 79 17 70 11 65 7 60 3 54Z', 'M37 31 55 6 61 33Z'], p: ['M18 44 26 43 22 48Z'], q: [['M9 57 14 62 18 57 23 63 28 58 32 62', 2.2], ['M40 41C37 48 37 54 40 61M47 39C44 47 44 55 47 63', 2]] } },
};
const ctSil = k => { const D = CT_DESSINS[k] || CT_DESSINS.loup, g = d => (d.n || []).map(x => `<path d="${x}" fill="currentColor"/>`).join('') + (d.t || []).map(([x, w, a]) => `<path d="${x}" fill="none" stroke="currentColor" stroke-width="${w}"${a ? ` stroke-dasharray="${a}"` : ' stroke-linecap="round" stroke-linejoin="round"'}/>`).join('')
    + (d.q || []).map(([x, w, a]) => `<path d="${x}" fill="none" style="stroke:var(--pap)" stroke-width="${w}"${a ? ` stroke-dasharray="${a}"` : ' stroke-linecap="round" stroke-linejoin="round"'}/>`).join('') + (d.p || []).map(x => `<path d="${x}" style="fill:var(--pap)"/>`).join('');
  return `<svg class="ct-sil" viewBox="-2 -1 104 102" aria-hidden="true">${D.m ? `<g transform="translate(49.7 0)">${g(D.m)}</g><g transform="translate(50.3 0) scale(-1 1)">${g(D.m)}</g>` : g(D.e)}</svg>`; };
const ctJour = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return isoDay(d); }, ctEcart = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const ctDate = iso => fmtIso(iso).replace(/^1 /, '1er ');
const ctGils = n => `${n.toLocaleString('fr-FR')} gils`, ctRond = n => { const p = n < 1e5 ? 500 : n < 1e6 ? 5000 : 5e4; return Math.round(n / p) * p; };
const ctRand = (k, s, lo, hi) => lo + Math.floor(seeded(s + '|contrat|' + k) * (hi - lo + 1));
const ctPoids = (k, s, L) => { let r = seeded(s + '|contrat|' + k) * L.reduce((a, x) => a + x[1], 0); for (const [v, p] of L) if ((r -= p) < 0) return v; return L[0][0]; };
// Réputation au matin d'un jour (ou maintenant), recalculée depuis les contrats terminés. Le rang d'une offre dépend de la réputation du jour où elle
// arrive : débloquer un rang ne change donc jamais une offre déjà affichée.
const ctPts = x => { const p = CT_RANGS[x.rang][1]; return x.res === 'ok' ? p + (x.bonus ? Math.round(p / 5) : 0) : -Math.floor(p / 2); };
const ctRep = avant => { let pts = 0, niv = 0; const faits = {}, L = ctItems().filter(([, x]) => x.st === 'fini' && (!avant || x.fin < avant)).sort((a, b) => a[1].fin === b[1].fin ? (a[0] < b[0] ? -1 : 1) : a[1].fin < b[1].fin ? -1 : 1);
  for (const [, x] of L) { pts = Math.max(CT_JALONS[niv][2], pts + ctPts(x)); if (x.res === 'ok') faits[x.rang] = (faits[x.rang] || 0) + 1;
    while (CT_JALONS[niv + 1] && pts >= CT_JALONS[niv + 1][2] && (faits[CT_JALONS[niv][1]] || 0) >= CT_JALONS[niv + 1][3]) niv++; }
  if (window.CONTRATS_SIM) { niv = window.CONTRATS_SIM; pts = Math.max(pts, CT_JALONS[niv][2]); }
  return { pts, niv, faits, top: CT_ORDRE.indexOf(CT_JALONS[niv][1]), titre: CT_JALONS[niv][0] }; };
// Partage : une part chacun au départ (Unegen et ses compagnons), au choix ensuite. Le reste de la division va à Unegen.
const ctTotal = x => x.st === 'fini' ? x.gain ?? x.gils : x.gils + (x.bonus && x.plus || 0);
const ctParts = (id, x) => [id, ...ctAvec(x).filter(o => o !== id)].map(o => [o, x.parts?.[o] ?? 1]);
const ctPartage = (id, x) => { const P = ctParts(id, x), t = ctTotal(x), n = P.reduce((a, [, p]) => a + p, 0) || 1, D = P.map(([o, p]) => [o, Math.floor(t * p / n), p]); D[0][1] += t - D.reduce((a, d) => a + d[1], 0); return D; };
const ctManque = x => x.sit === 'groupe' && !ctAvec(x).length;   // un contrat en groupe demande au moins un compagnon
// Le contrat d'une clé (« lundi-numéro »), proposé le jour « at ».
const ctTire = (k, at, top = ctRep(at).top) => { const rang = ctPoids(k, 'rang', CT_ORDRE.slice(0, top + 1).map((r, i) => [r, CT_CHANCES[top - i]])), [niv, , lo, hi, jour] = CT_RANGS[rang];
  const zone = ctPoids(k, 'zone', Object.entries(CT_ZONES).filter(([z]) => CT_CIBLES.some(c => c[3] === CT_PALIER[rang] && c[4].split(' ').includes(z))).map(([z, x]) => [z, x[2]])), L = CT_CIBLES.filter(c => c[3] === CT_PALIER[rang] && c[4].split(' ').includes(zone));
  const [un, des, sil, , , a, b, txt, preuve] = L[ctRand(k, 'cible', 0, L.length - 1)], nb = ctRand(k, 'nb', a, b), cible = nb > 1 ? des : un, duree = ctRand(k, 'duree', niv === 2 ? 3 : 1, 7), sit = CT_GROUPE.includes(rang) ? 'groupe' : ctPoids(k, 'sit', niv === 2 ? [['groupe', 6], ['choix', 3], ['solo', 1]] : niv ? [['groupe', 3], ['choix', 4], ['solo', 3]] : [['groupe', 1], ['choix', 4], ['solo', 5]]);
  const gils = ctRond((lo + seeded('gils|contrat|' + k) * (hi - lo) + jour * (duree - 1)) * (sit === 'groupe' ? 1.3 : 1)), P = CT_PRIMES.filter(p => duree >= p[2]), pr = seeded('bonus|contrat|' + k) < .55 ? P[ctRand(k, 'prime', 0, P.length - 1)] : null;
  return { num: String(ctRand(k, 'num', 1, 9999)).padStart(4, '0'), rang, niv, cible, sil, nb, txt, preuve, zone: CT_ZONES[zone][1], reg: CT_ZONES[zone][0], par: seeded('partout|contrat|' + k) < CT_PARTOUT[1] ? CT_PARTOUT[0] : CT_ZONES[zone][3][ctRand(k, 'par', 0, CT_ZONES[zone][3].length - 1)], sit, duree, gils, ...(pr ? { cond: pr[0], plus: ctRond(gils * pr[1] / 100) } : {}), at, lim: ctJour(at, ctRand(k, 'lim', 3, 6)) }; };
const ctLundi = iso => ctJour(iso, -((new Date(iso + 'T12:00').getDay() + 6) % 7));
const ctSemaine = lundi => Array.from({ length: ctPoids(lundi, 'nombre', [[0, 15], [1, 35], [2, 32], [3, 18]]) }, (_, i) => { const k = `${lundi}-${i + 1}`; return [k, ctTire(k, ctJour(lundi, ctRand(k, 'jour', 0, 6)))]; });
const ctItems = () => Object.entries(CONTRATS?.items || {}).filter(([, x]) => x?.st);
const ctOffres = () => { const j = isoDay(rpDay), l = ctLundi(j); return [...ctSemaine(ctJour(l, -7)), ...ctSemaine(l), ...(window.CONTRATS_TEST?.() || []).map(k => [k, ctTire(k, j)])].filter(([k, x]) => x.at <= j && j <= x.lim && !CONTRATS?.items?.[k]?.st).sort((a, b) => a[1].at < b[1].at ? 1 : -1); };
const ctFin = x => ctJour(x.d, x.duree - 1), ctN = x => ctEcart(x.d, isoDay(rpDay)) + 1;
const ctCours = () => ctItems().filter(([, x]) => x.st === 'cours').sort((a, b) => ctFin(a[1]) < ctFin(b[1]) ? -1 : 1), ctFinis = arch => ctItems().filter(([, x]) => x.st === 'fini' && !!x.arch === arch).sort((a, b) => a[1].fin < b[1].fin ? 1 : -1);
const ctAvec = x => Object.keys(x.av || {}).filter(c => x.av[c] && isChar(c)), ctMien = id => CONTRATS_DE.includes(id) && playerOf(id) === me;
const ctSave = (k, f) => { CONTRATS ||= { items: {} }; const v = { items: { [k]: f } }; deepMerge(CONTRATS, JSON.parse(JSON.stringify(v))); window.RP_SYNC?.contratSet?.(v); };
// Le contrat du jour, pour l'activité « Contrat de chasse » de la fiche : celui dont le terme est le plus proche.
function contratDuJour(id) { if (!CONTRATS_DE.includes(id)) return null; const j = isoDay(rpDay), L = ctItems().filter(([, x]) => (x.st === 'cours' || x.st === 'fini' && x.fin === j) && x.d <= j && j <= ctFin(x)).sort((a, b) => ctFin(a[1]) < ctFin(b[1]) ? -1 : 1);
  if (!L.length) return null; const [key, x] = L[0], n = L.length - 1;
  return { key, start: x.d, days: x.duree, rank: x.rang, monster: x.cible, place: x.zone + (n ? ` (et ${n} autre${n > 1 ? 's' : ''} contrat${n > 1 ? 's' : ''})` : ''), n: ctN(x), av: [...new Set(L.flatMap(([, y]) => ctAvec(y)))] }; }
// Au calendrier : du jour d'acceptation (ou de la date de début choisie) au terme prévu ; un contrat terminé s'arrête le jour où il l'a été.
const ctBout = x => x.st === 'fini' ? x.fin : ctFin(x), ctLe = iso => ctItems().filter(([, x]) => (x.st === 'cours' || x.st === 'fini') && x.d <= iso && iso <= ctBout(x)).sort((a, b) => a[1].d < b[1].d ? -1 : 1);
const ctBande = iso => { const L = ctLe(iso); return L.length ? `<i class="ct-bande${L.some(([, x]) => x.d === iso) ? ' deb' : ''}${L.some(([, x]) => ctBout(x) === iso) ? ' fin' : ''}"></i>` : ''; };
const ctCalHtml = (id, iso, nom) => ctLe(iso).map(([k, x]) => `<button type="button" class="ct-cal" data-ct-voir="${k}" data-ct-id="${id}">${icon('target')}<span><b>${nom ? `${esc(nameOf(id))}, contrat de chasse` : 'Contrat de chasse'}</b>${ctNbTxt(x)}${esc(x.cible)}, rang ${x.rang}, ${esc(x.zone)}<small>${x.st === 'fini' ? x.res === 'ok' ? 'Rempli' : 'Échoué' : `Jour ${ctEcart(x.d, iso) + 1}/${x.duree}`} · du ${ctDate(x.d)} au ${ctDate(ctBout(x))}${ctAvec(x).length ? ` · avec ${esc(andList(ctAvec(x).map(nameOf)))}` : ''}</small></span></button>`).join('');
// Les compagnons des contrats du jour sont notés avec l'activité, une seule fois par jour : Nono peut ensuite les changer sur la fiche.
const ctCompagnons = (id, neuf) => { const s = state[id], k = contratDuJour(id); if (!k || !s.checked.has(CONTRACT_ACT)) return; const j = isoDay(rpDay) + '|' + k.av.join(); if (neuf ? s.ctAvec === j : s.ctAvec) return; s.ctAvec = j; k.av.forEach(o => setWith(id, CONTRACT_ACT, o, true, true)); };
const ctNbTxt = x => x.nb > 1 ? `${x.nb} × ` : '';
const ctAffiche = (x, page = '') => `<article class="ct-af"><p class="ct-top"><span>N° ${x.num}</span>${page ? `<b class="ct-pg">${page}</b>` : ''}<span>${esc(CT_NIV[x.niv])}</span></p><h2>Contrat de chasse</h2>
  <div class="ct-fig"><span class="ct-kj" lang="ja" aria-hidden="true"><i style="font-style:normal">討</i><i style="font-style:normal">伐</i></span>${ctSil(x.sil)}<span class="ct-sceau${x.rang.length > 2 ? ' l3' : ''}"><small>Rang</small>${x.rang}</span>${x.st === 'cours' ? '<span class="ct-tamp">Accepté</span>' : x.st === 'fini' ? `<span class="ct-tamp">${x.res === 'ok' ? 'Rempli' : 'Échoué'}</span>` : ''}</div>
  <p class="ct-cible">${esc(x.cible)}</p><p class="ct-gils">${x.gils.toLocaleString('fr-FR')} <small>gils</small></p><p class="ct-txt">${esc(x.txt)}</p>
  <dl class="ct-dl"><dt>Nombre</dt><dd>${x.nb}</dd><dt>Lieu</dt><dd>${esc(x.reg)}, ${esc(x.zone)}</dd><dt>Situation</dt><dd>${CT_SIT[x.sit]}</dd><dt>Durée</dt><dd>${x.duree} jour${x.duree > 1 ? 's' : ''}</dd><dt>À rapporter</dt><dd>${esc(x.preuve)}</dd>${x.st === 'fini' ? '' : `<dt>Réputation</dt><dd>+ ${CT_RANGS[x.rang][1]} points</dd>`}${x.cond ? `<dt>Prime</dt><dd>${esc(x.cond)} : <span style="white-space:nowrap">+ ${ctGils(x.plus)}</span></dd>` : ''}${x.st && ctAvec(x).length ? `<dt>Avec</dt><dd>${esc(andList(ctAvec(x).map(nameOf)))}</dd><dt>Partage</dt><dd>${ctPartage(CONTRATS_DE[0], x).map(([o, g]) => `<span style="white-space:nowrap">${esc(nameOf(o))} : ${ctGils(g)}</span>`).join('<br>')}</dd>` : ''}</dl>
  <div class="ct-foot"><span>Autorité émettrice<b>${esc(x.par)}</b>${x.st ? `Accepté le ${ctDate(x.d)}` : `Répondre avant le ${ctDate(ctJour(x.lim, 1))}`}</span><svg viewBox="0 0 110 40" aria-hidden="true"><path d="M4 28C14 6 20 6 18 22S26 34 32 18 42 12 40 26 52 30 58 20 66 16 68 24 84 24 104 10M20 35C46 29 70 31 98 27" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div></article>`;
// Fenêtre : une affiche à la fois ; plusieurs offres se feuillettent, comme dans le jeu.
let ctBox = null; const ctVue = { id: null, L: [], i: 0 }, ctVus = (() => { try { return new Set(JSON.parse(localStorage.getItem('rp-contrats-vus') || '[]')); } catch { return new Set(); } })();
const ctVu = L => { L.forEach(k => ctVus.add(k)); try { localStorage.setItem('rp-contrats-vus', JSON.stringify([...ctVus].slice(-40))); } catch {} };
const ctGet = k => CONTRATS?.items?.[k]?.st ? CONTRATS.items[k] : ctOffres().find(([o]) => o === k)?.[1];
function ctPaint() { const k = ctVue.L[ctVue.i], x = k && ctGet(k); if (!x) return ctBox.close(); const n = ctVue.L.length, neuf = !x.st && ctMien(ctVue.id);
  ctBox.innerHTML = `<div class="ct-scroll" tabindex="0">${n > 1 ? '<button type="button" class="ct-nav ar" data-ct-nav="-1" aria-label="Contrat précédent"></button><button type="button" class="ct-nav av" data-ct-nav="1" aria-label="Contrat suivant"></button>' : ''}${ctAffiche(x, n > 1 ? `${ctVue.i + 1} / ${n}` : '')}</div><div class="ct-bar">${neuf ? `<button type="button" class="btn main" data-ct-ok="${k}">Accepter</button><button type="button" class="btn" data-ct-close>Plus tard</button><button type="button" class="btn" data-ct-non="${k}">Refuser</button>` : '<button type="button" class="btn solo" data-ct-close>Fermer</button>'}</div>`; if (neuf) ctVu([k]); }
const ctOuvre = (id, L, i = 0, pop = false) => { Object.assign(ctVue, { id, L, i, pop }); if (!ctBox) { ctBox = document.createElement('dialog'); ctBox.className = 'ct-win'; ctBox.setAttribute('aria-label', 'Contrat de chasse'); document.body.append(ctBox); ctBox.addEventListener('click', e => { if (e.target === ctBox || e.target.closest('[data-ct-close]')) ctBox.close(); }); }
  ctPaint(); if (!ctBox.open && ctBox.innerHTML) ctBox.showModal(); };
// Proposés à l'ouverture de la fiche, une seule fois par appareil ; « Plus tard » les laisse dans l'onglet, avec leur nombre.
const ctPropose = id => { if (!ctMien(id) || ctBox?.open || document.querySelector('dialog[open]')) return; const L = ctOffres().map(([k]) => k).filter(k => !ctVus.has(k)); if (L.length) ctOuvre(id, L, 0, true); };
const ctNews = () => { if (!C.some(c => ctMien(c.id))) return; for (const [k, x] of ctOffres()) { const key = 'contrat:' + k, n = { to: me, text: `Un contrat de chasse de rang ${x.rang} est proposé à ${nameOf(CONTRATS_DE[0])} : ${x.cible}.`, charId: CONTRATS_DE[0] };
  if (window.RP_SYNC?.newsOnce) RP_SYNC.newsOnce(key, n); else if (!NEWS.some(y => y.key === key)) NEWS.unshift({ ...n, key, read: false, at: Date.now() }); } };
const ctLigne = (id, k, x) => { const mien = ctMien(id), n = x.d ? ctN(x) : 0, late = x.st === 'cours' && n > x.duree, av = ctAvec(x), j = isoDay(rpDay);
  const quand = !x.st ? `Répondre avant le ${ctDate(ctJour(x.lim, 1))}` : x.st === 'fini' ? `${x.res === 'ok' ? 'Rempli' : 'Échoué'} le ${ctDate(x.fin)}${av.length ? ', avec ' + andList(av.map(nameOf)) : ''}` : x.st === 'refus' ? 'Refusé' : `Jusqu'au ${ctDate(ctFin(x))}`;
  return `<li class="ct-li"><button type="button" class="ct-open" data-ct-voir="${k}">${ctSil(x.sil)}<strong>${ctNbTxt(x)}${esc(x.cible)}</strong><span class="ct-rk" aria-label="Rang ${x.rang}">${x.rang}</span><small>${CT_NIV[x.niv]}, ${CT_SIT[x.sit].toLowerCase()} · ${x.duree} jour${x.duree > 1 ? 's' : ''} · ${esc(x.zone)}</small><small><span class="ct-g">${x.st === 'fini' ? x.res === 'ok' ? `${ctGils(ctTotal(x))} gagnés${av.length ? `, dont ${ctGils(ctPartage(id, x)[0][1])} pour ${esc(nameOf(id))}` : ''}` : 'Aucune récompense' : ctGils(x.gils)}</span> · ${esc(quand)}</small></button>
    ${x.st === 'cours' ? `<div class="ct-plus"><div class="ct-jauge${late ? ' late' : ''}"><i style="--p:${Math.min(100, Math.round(100 * n / x.duree))}%"></i>${late ? `Délai dépassé depuis le ${ctDate(ctFin(x))}` : n === x.duree ? `Dernier jour (${n}/${x.duree})` : `Jour ${n}/${x.duree}`}</div>
      ${mien ? `<div class="ct-av" role="group" aria-label="Compagnons de chasse"><span>Avec</span>${C.filter(c => c.id !== id).map(c => `<button type="button" data-ct-av="${k}:${c.id}" aria-pressed="${av.includes(c.id)}">${esc(c.name)}</button>`).join('')}</div>
      ${av.length ? `<div class="ct-parts" role="group" aria-label="Partage des gils"><p><span>Partage des gils</span>${ctParts(id, x).some(([, p]) => p !== 1) ? `<button type="button" class="link" data-ct-egal="${k}">Parts égales</button>` : ''}</p>${ctPartage(id, x).map(([o, g, p]) => `<div><b>${esc(nameOf(o))}</b><button type="button" data-ct-part="${k}:${o}:-1" aria-label="Une part de moins pour ${esc(nameOf(o))}"${p < 1 || ctParts(id, x).reduce((a, q) => a + q[1], 0) < 2 ? ' disabled' : ''}>−</button><span>${p} part${p > 1 ? 's' : ''}</span><button type="button" data-ct-part="${k}:${o}:1" aria-label="Une part de plus pour ${esc(nameOf(o))}"${p > 8 ? ' disabled' : ''}>+</button><em>${ctGils(g)}</em></div>`).join('')}</div>` : ''}
      <div class="ct-act"><label>Commencé le <input type="date" data-ct-d="${k}" value="${x.d}" min="${x.at}" max="${j}"></label></div>
      ${x.cond ? `<div class="ct-act"><label><input type="checkbox" data-ct-bonus="${k}"${x.bonus ? ' checked' : ''}> ${esc(x.cond)} : + ${ctGils(x.plus)}</label></div>` : ''}
      ${ctManque(x) ? '<p class="reserved">Ce contrat se fait en groupe : choisis au moins un compagnon pour le terminer.</p>' : ''}
      <div class="ct-act"><button type="button" class="btn" data-ct-fini="${k}:ok"${ctManque(x) ? ' disabled' : ''}>Contrat rempli</button><button type="button" class="link" data-ct-fini="${k}:echec">Chasse échouée</button></div>` : av.length ? `<p class="reserved">Avec ${esc(andList(av.map(nameOf)))}</p>` : ''}</div>`
    : mien && x.st === 'fini' ? `<div class="ct-plus"><div class="ct-act"><button type="button" class="link" data-ct-arch="${k}">${x.arch ? 'Sortir des archives' : 'Archiver'}</button>${x.arch ? '' : `<button type="button" class="link" data-ct-reprend="${k}">Remettre en cours</button>`}</div></div>`
    : mien && x.st === 'refus' ? `<div class="ct-plus"><div class="ct-act"><button type="button" class="link" data-ct-ok="${k}">Accepter finalement</button></div></div>` : ''}</li>`; };
const ctReputation = id => { const r = ctRep(), n = CT_JALONS[r.niv + 1], avant = CT_JALONS[r.niv], f = n && Math.min(n[3], r.faits[avant[1]] || 0), pc = n ? Math.min(100, Math.round(100 * (r.pts - avant[2]) / (n[2] - avant[2]))) : 100;
  return `<div class="ct-rep"><p class="ct-titre"><strong>${esc(r.titre)}</strong><span>${r.pts} points de réputation</span></p>
    <ol class="ct-rangs" aria-label="Rangs débloqués">${CT_ORDRE.map((x, i) => `<li class="${i <= r.top ? 'on' : i === r.top + 1 ? 'next' : ''}"><span class="sr-only">Rang </span>${x}<span class="sr-only">${i <= r.top ? ', débloqué' : ', verrouillé'}</span></li>`).join('')}</ol>
    ${n ? `<div class="ct-but"><p>Pour débloquer le <b>rang ${n[1]}</b></p><div class="ct-jauge"><i style="--p:${pc}%"></i><span>Réputation : ${Math.min(r.pts, n[2])} / ${n[2]} points</span></div><div class="ct-jauge"><i style="--p:${Math.round(100 * f / n[3])}%"></i><span>Contrats de rang ${avant[1]} remplis : ${f} / ${n[3]}</span></div></div>` : '<p class="reserved">Tous les rangs sont débloqués.</p>'}
    <details class="ct-arch"><summary>Tous les jalons</summary><ul class="ct-jal">${CT_JALONS.map((j, i) => `<li${i <= r.niv ? ' class="on"' : ''}><b>${i ? j[1] : 'D, C'}</b><span>${esc(j[0])}<small>${i ? `${j[2]} points et ${j[3]} contrats de rang ${CT_JALONS[i - 1][1]}` : 'Dès le départ'}</small></span></li>`).join('')}</ul>
      <p class="reserved">Points par contrat rempli : ${CT_ORDRE.map(x => `${x} ${CT_RANGS[x][1]}`).join(', ')}. Une prime obtenue en ajoute 20 %. Un échec en retire la moitié, sans jamais faire perdre un rang.</p></details>${window.CONTRATS_TEST_HTML?.() || ''}</div>`; };
function renderContrats(id) {
  const c = C.find(x => x.id === id), t = THEMES[c.theme]; root.className = t.cls;
  const mien = ctMien(id), O = mien ? ctOffres() : [], E = ctCours(), F = ctFinis(false), A = ctFinis(true), R = mien ? ctItems().filter(([, x]) => x.st === 'refus' && x.lim >= isoDay(rpDay)) : [], ok = [...F, ...A].filter(([, x]) => x.res === 'ok');
  const gains = {}; ok.forEach(([, x]) => ctPartage(id, x).forEach(([o, g]) => gains[o] = (gains[o] || 0) + g));
  const ul = L => `<ul class="ct-ul">${L.map(([k, x]) => ctLigne(id, k, x)).join('')}</ul>`, bloc = (nom, L, vide) => `<div class="ct-h"><h3>${nom}</h3><b>${L.length || ''}</b></div>${L.length ? ul(L) : `<p class="reserved">${vide}</p>`}`;
  document.getElementById('view').innerHTML = `${tabsHtml(id)}
    <header><p class="kicker">${t.glyph} ${c.groups.join(' · ')}</p><h1>${c.name}${c.surname ? `<small>${c.surname}</small>` : ''}</h1></header>
    <section class="ct"><h2>Contrats de chasse</h2><p class="ct-sum">${ok.length ? `${ok.length} contrat${ok.length > 1 ? 's' : ''} rempli${ok.length > 1 ? 's' : ''}, ${ctGils(gains[id] || 0)} pour ${esc(nameOf(id))}${Object.keys(gains).filter(o => o !== id && gains[o]).map(o => `, ${ctGils(gains[o])} pour ${esc(nameOf(o))}`).join('')}.` : 'Aucun contrat rempli pour l\'instant.'}</p>
      ${ctReputation(id)}
      ${mien ? bloc('En attente', O, 'Aucun contrat proposé en ce moment. Il en arrive entre 0 et 3 par semaine.') : ''}${bloc('En cours', E, 'Aucune chasse en cours.')}${bloc('Terminés', F, 'Rien à classer.')}
      ${R.length ? `<details class="ct-arch"><summary>Refusés (${R.length})</summary>${ul(R)}</details>` : ''}${A.length ? `<details class="ct-arch"${ctVue.arch ? ' open' : ''} data-ct-archives><summary>Archives (${A.length})</summary>${ul(A)}</details>` : ''}</section>`;
  bindTabs(id);
}
const ctRefresh = id => { if (current === id) renderChar(id); };
document.addEventListener('toggle', e => { if (e.target.matches?.('[data-ct-archives]')) ctVue.arch = e.target.open; }, true);
document.addEventListener('change', e => { const id = current, D = e.target.dataset || {}; if (!ctMien(id)) return;
  if (D.ctBonus) { ctSave(D.ctBonus, { bonus: e.target.checked }); ctRefresh(id); }
  if (D.ctD) { const x = ctGet(D.ctD), v = e.target.value; if (x && v >= x.at && v <= isoDay(rpDay)) ctSave(D.ctD, { d: v }); ctRefresh(id); } });
document.addEventListener('click', e => { const q = a => e.target.closest(`[data-ct-${a}]`), id = ctBox?.open ? ctVue.id : current; let b;
  if ((b = q('nav'))) { ctVue.i = (ctVue.i + +b.dataset.ctNav + ctVue.L.length) % ctVue.L.length; ctPaint(); ctBox.querySelector(`[data-ct-nav="${b.dataset.ctNav}"]`)?.focus(); return; }
  if ((b = q('voir'))) { const vu = b.dataset.ctId; if (vu) return ctOuvre(vu, [b.dataset.ctVoir]); const L = ctOffres().map(([k]) => k), i = L.indexOf(b.dataset.ctVoir); return ctOuvre(id, i < 0 ? [b.dataset.ctVoir] : L, Math.max(0, i)); }
  if ((b = q('onglet'))) { state[id].view = 'contrats'; renderChar(id); return window.scrollTo({ top: 0 }); }
  if (!ctMien(id)) return;
  const suite = k => { if (!ctBox?.open) return ctRefresh(id); ctVue.L = ctVue.pop ? ctVue.L.filter(y => y !== k) : []; ctVue.i = Math.min(ctVue.i, ctVue.L.length - 1); ctVue.L.length ? ctPaint() : ctBox.close(); ctRefresh(id); };
  if ((b = q('ok'))) { const k = b.dataset.ctOk, x = ctGet(k); if (!x || x.st && x.st !== 'refus') return; ctSave(k, { ...x, st: 'cours', d: isoDay(rpDay) }); state[id].contractOff = false; if (ctBox?.open && ctVue.L.length === 1) state[id].view = 'contrats'; return suite(k); }
  if ((b = q('non'))) { const k = b.dataset.ctNon, x = ctGet(k); if (x && !x.st) ctSave(k, { ...x, st: 'refus' }); return suite(k); }
  if ((b = q('av'))) { const [k, o] = b.dataset.ctAv.split(':'), x = ctGet(k), on = !x.av?.[o]; ctSave(k, { av: { [o]: on } }); if (x.d <= isoDay(rpDay) && isoDay(rpDay) <= ctFin(x) && state[id].checked.has(CONTRACT_ACT)) setWith(id, CONTRACT_ACT, o, on, true);
    if (on && playerOf(o) !== me) { const key = `contrat:${k}:${o}`, n = { to: playerOf(o), text: `${nameOf(id)} propose à ${nameOf(o)} une chasse de rang ${x.rang} : ${x.cible} (${x.zone}).`, charId: o }; if (window.RP_SYNC?.newsOnce) RP_SYNC.newsOnce(key, n); else if (!NEWS.some(y => y.key === key)) NEWS.unshift({ ...n, key, read: false, at: Date.now() }); } return ctRefresh(id); }
  if ((b = q('part'))) { const [k, o, d] = b.dataset.ctPart.split(':'), x = ctGet(k); ctSave(k, { parts: { [o]: Math.min(9, Math.max(0, (x.parts?.[o] ?? 1) + +d)) } }); ctRefresh(id); document.querySelector(`[data-ct-part="${b.dataset.ctPart}"]`)?.focus({ preventScroll: true }); return; }
  if ((b = q('egal'))) { const k = b.dataset.ctEgal; ctSave(k, { parts: Object.fromEntries(ctParts(id, ctGet(k)).map(([o]) => [o, 1])) }); return ctRefresh(id); }
  if ((b = q('fini'))) { const [k, res] = b.dataset.ctFini.split(':'), x = ctGet(k), avant = ctRep().niv; if (res === 'ok' && ctManque(x)) return; ctSave(k, { st: 'fini', res, fin: isoDay(rpDay), gain: res === 'ok' ? ctTotal(x) : 0 });
    const dire = (key, n) => { if (window.RP_SYNC?.newsOnce) RP_SYNC.newsOnce(key, n); else if (!NEWS.some(y => y.key === key)) NEWS.unshift({ ...n, key, read: false, at: Date.now() }); }, r = ctRep();
    if (res === 'ok') ctPartage(id, ctGet(k)).slice(1).forEach(([o, g]) => { if (g && playerOf(o) !== me) dire(`contrat-part:${k}:${o}`, { to: playerOf(o), text: `Contrat rempli : ${nameOf(o)} reçoit ${ctGils(g)} (${x.cible}).`, charId: o }); });
    if (r.niv > avant) dire(`contrat-rang:${CT_JALONS[r.niv][1]}`, { to: me, text: `${nameOf(id)} débloque les contrats de rang ${CT_JALONS[r.niv][1]} : ${r.titre}.`, charId: id });
    return ctRefresh(id); }
  if ((b = q('reprend'))) { ctSave(b.dataset.ctReprend, { st: 'cours', res: null, fin: null, gain: null }); return ctRefresh(id); }
  if ((b = q('arch'))) { const k = b.dataset.ctArch; ctSave(k, { arch: !ctGet(k).arch }); return ctRefresh(id); } });

// Pages du groupe : { id: affichage }. Tout autre identifiant est celui d'un personnage.
const PAGES = { home: renderHome, journal: renderJournal, profils: renderProfils, events: renderEvents, actualites: renderActus, enquetes: renderProjects, search: renderSearch };
function go(id, keep) { if (!keep) ykView.id = null; resetSpacer(); lastPage = null; current = id; renderNav(); if (id !== 'home') spOff(); PAGES[id] ? PAGES[id]() : renderChar(id); window.scrollTo({ top:0 }); if (CONTRATS_DE.includes(id)) ctPropose(id); }
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-wrap-open]'); if (!b) return;
  const id = b.dataset.wrapOpen; Object.assign(state[id], { view: 'history', wrap: true });
  b.disabled = true;
  if (window.RP_SYNC) { await RP_SYNC.loadYear(wrapYear()); Object.keys(travelCache).forEach(k => delete travelCache[k]); }
  go(id);
});
document.addEventListener('click', e => { if (e.target.closest('#signout')) window.RP_SYNC?.signOut(); });
document.addEventListener('click', e => {
  const sm = e.target.closest('.news-day summary'); if (sm) { newsDayOpen = !sm.parentElement.open; return; }
  if (e.target.closest('#news-read')) { myNews().forEach(n => n.read = true); go(current); return; }
  const b = e.target.closest('.news [data-go]'); if (b) myNews().filter(n => n.charId === b.dataset.go).forEach(n => n.read = true);
});
document.getElementById('nav-players').innerHTML = [['all', 'Tous'], ...PLAYERS.filter(p => C.some(c => c.player === p.id)).map(p => [p.id, p.name])]
  .map(([k, n]) => `<button type="button" id="f-${k}" data-f="${k}" aria-pressed="${k === 'all'}">${n}</button>`).join('');
document.getElementById('nav-groups').innerHTML = [['all', 'Tous'], ...GROUPS.filter(g => C.some(c => c.groups.includes(g))).map(g => [g, g])]
  .map(([k, n]) => `<button type="button" id="g-${k === 'all' ? 'all' : k.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase()}" data-g="${k}" aria-pressed="${k === 'all'}">${n}</button>`).join('');
document.getElementById('nav-groups').hidden = GROUP_DEFS.length < 2;
document.querySelectorAll('.nav-filter button').forEach(b => b.addEventListener('click', () => {
  const row = b.dataset.f ? '[data-f]' : '[data-g]';
  if (b.dataset.f) filter = b.dataset.f; else groupFilter = b.dataset.g;
  document.querySelectorAll('.nav-filter button' + row).forEach(x => x.setAttribute('aria-pressed', x === b));
  if (!PAGES[current] && !C.some(c => c.id === current && shown(c))) current = 'home';
  go(current);
}));
initPlaces();

// ---------- Persistance : ce que sync.js lit et enregistre dans Firestore ----------
// Journée d'un personnage (champs enregistrés ; le reste de state[id] ne sert qu'à l'affichage).
const ENTRY_KEYS = ['withFrom', 'mood', 'checked', 'specials', 'slots', 'places', 'region', 'zone', 'trip', 'done', 'doneAt', 'phys', 'physNote',
  'details', 'mental', 'stateNotes', 'nightStates', 'nightNote', 'nightNotes', 'faits', 'dayEvents', 'infos', 'contractOff', 'discordMsg', 'withActs', 'joinedOf', 'ctAvec'];
const freshEntry = () => ({ mood:'', checked:new Set(), specials:[], slots:{}, places:new Set(), done:false, phys:new Set(), mental:new Set(), stateNotes:{}, nightStates:new Set() });
// Firestore ne connaît ni les Set ni les Date : on les encode.
const enc = v => v instanceof Set ? { $set: [...v].map(enc) } : v instanceof Date ? { $date: v.toISOString() }
  : Array.isArray(v) ? v.map(enc)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, enc(x)]))
  : v === undefined ? null : v;
const dec = v => Array.isArray(v) ? v.map(dec)
  : v && typeof v === 'object' ? (Array.isArray(v.$set) ? new Set(v.$set.map(dec)) : typeof v.$date === 'string' ? new Date(v.$date)
    : typeof v.toDate === 'function' ? v.toDate() : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)])))
  : v;
const replaceObj = (target, src) => { Object.keys(target).forEach(k => delete target[k]); Object.assign(target, src || {}); };
const replaceArr = (target, src) => { target.length = 0; (src || []).forEach(x => target.push(x)); };
const owns = id => C.find(c => c.id === id)?.player === me && !isMirror(id);
// Activités et lieux privés : jamais copiés dans l'encart public « Aujourd'hui » des fiches.
const isPrivateAct = a => /^Sexe avec /i.test(a);

const entryOf = id => {
  const s = state[id], o = {};
  ENTRY_KEYS.forEach(k => { if (s[k] !== undefined) o[k] = s[k]; });
  o.rp = rpPlayed[id] || null;
  o.calmWith = calmBy[id]?.with || null;
  return enc(o);
};
const isEmptyVal = v => v === '' || v === false || v === null || v === undefined || (Array.isArray(v) && !v.length)
  || (v && typeof v === 'object' && (Array.isArray(v.$set) ? !v.$set.length : !Object.keys(v).length));
const meaningful = e => !!e && Object.values(e).some(v => !isEmptyVal(v));
const applyEntry = (id, e) => {
  const s = state[id];
  ENTRY_KEYS.forEach(k => delete s[k]);
  const d = dec(e || {}); delete d.rp; delete d.calmWith;
  Object.assign(s, freshEntry(), d);
  // Anciennes fiches : le moral était rangé avec l'état physique.
  MORAL.forEach(m => { if (s.phys?.has?.(m)) { s.phys.delete(m); s.mental.add(m); } });
};
const charDocOf = c => enc({ addedActs: c.addedActs || [], removedActs: [...(c.removedActs || [])],
  addedRegions: [...(c.added || [])], customPlaces: c.customPlaces || [], customCats: c.customCats || [], actCat: c.actCat || {}, catNames: c.catNames || {} });
const applyChar = (c, d) => {
  if (!d) return;
  (d.addedActs || []).forEach(a => { if (!allActs(c).includes(a)) (c.acts.quotidien ||= []).push(a); });
  c.addedActs = [...(d.addedActs || [])];
  c.removedActs = new Set(d.removedActs || []);
  (d.addedRegions || []).forEach(r => { if (REGIONS[r] && !c.regions.includes(r)) { c.regions = REGION_ORDER.filter(x => x === r || c.regions.includes(x)); (c.added ||= new Set()).add(r); } });
  c.customPlaces = [...(d.customPlaces || [])];
  c.customPlaces.forEach(p => { PLACE_REGION[p.name] ||= p.region; if (p.zone) ZONE_OF[p.name] ||= p.zone; if (!c.places.includes(p.name)) c.places.push(p.name); });
  c.customCats = [...(d.customCats || [])]; c.actCat = { ...(d.actCat || {}) }; c.catNames = { ...(d.catNames || {}) }; applyActLayout(c);
};
const globalOf = () => enc({ alerts, events: EVENTS, arcs: ARCS, arcSeq,
  milestones: MILESTONES, contracts: CONTRACTS });
const applyGlobal = g => {
  const d = dec(g || {});
  if ('alerts' in d) replaceObj(alerts, d.alerts);
  if ('events' in d) replaceArr(EVENTS, d.events);
  if ('arcs' in d) replaceObj(ARCS, d.arcs);
  if ('arcSeq' in d) arcSeq = Math.max(arcSeq, d.arcSeq || 1);
  if ('milestones' in d) replaceObj(MILESTONES, d.milestones);
  if ('contracts' in d) replaceObj(CONTRACTS, d.contracts);
};
const dayOf = () => enc({ calm: calmBy, weather: weatherOn, rp: rpPlayed });

// Heure de création d'une nouvelle venue de Firestore (horodatage serveur, ou texte ISO dans les tests).
const newsAt = n => n.createdAt?.toMillis?.() ?? (n.createdAt ? Date.parse(n.createdAt) : null);
const applyDay = g => {
  const d = dec(g || {});
  if ('rp' in d) replaceObj(rpPlayed, d.rp);
  if ('calm' in d) { const was = new Set(Object.keys(calmBy)); replaceObj(calmBy, d.calm); C.forEach(c => { if (calmBy[c.id] || was.has(c.id)) syncCalmState(c.id); }); }
  if ('weather' in d) replaceObj(weatherOn, d.weather);
};
// Encart public « Aujourd'hui » : humeur, activités publiques et lieu, seulement une fois la journée validée.
const todayOf = id => {
  const s = state[id]; if (!s.done) return null;
  const place = [...s.places].find(pl => !PRIVATE_PLACES[pl]) || (s.zone && zoneOf(s)?.label) || (s.region && REGIONS[s.region]?.label) || '';
  return { mood: s.mood || '', activities: [...s.checked].filter(a => !isPrivateAct(a)), place };
};
const dayNum = String(rpDay.getDate());
const curYm = `${rpDay.getFullYear()}-${String(rpDay.getMonth() + 1).padStart(2, '0')}`;
let typingDirty = false;
// Données reçues d'un autre joueur : réaffichage, sauf pendant une saisie de texte (repris quand on quitte le champ).
// Une case à cocher ou un bouton qui garde le focus (Firefox) ne bloque pas le réaffichage.
// Une liste déroulante ouverte (#lst) compte comme une saisie.
const isTyping = f => f && (f.id === 'lst' || document.getElementById('view').contains(f)
  && (f.tagName === 'TEXTAREA' || f.tagName === 'SELECT' || (f.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|range|color)$/.test(f.type))));
let pointerDown = false;
document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
document.addEventListener('pointerup', () => { pointerDown = false; if (typingDirty) setTimeout(rerender, 0); }, true);
const rerender = () => {
  if (isTyping(document.activeElement)) { typingDirty = true; return; }
  // Jamais entre l'appui et le relâchement : la fiche serait remplacée sous le pointeur et le clic tomberait à côté.
  if (pointerDown) { typingDirty = true; return; }
  typingDirty = false; renderNav(); current === 'home' ? renderHome() : PAGES[current] ? current === 'search' ? null : PAGES[current]() : renderChar(current);
};
document.addEventListener('focusout', () => setTimeout(() => { if (typingDirty && !pointerDown) rerender(); }, 0));

window.RP_APP = {
  ids: C.map(c => c.id),
  owned: () => C.filter(c => c.player === me && !c.mirror).map(c => c.id),   // les fiches recopiées de Journée RP ne s'écrivent pas d'ici
  setMe: m => { me = m; },
  isPlayer: p => PLAYERS.some(x => x.id === p),
  playerOf: id => C.find(c => c.id === id)?.player || null,
  iso: isoDay(rpDay), ym: curYm, day: dayNum,
  meaningful,
  hydrate: ({ global, day, chars, news }) => {
    applyGlobal(global); applyDay(day);
    C.forEach(c => applyChar(c, chars[c.id]));
    replaceArr(NEWS, (news || []).map(n => ({ to: n.to, text: n.text, charId: n.charId, key: n.key, read: !!n.read, at: newsAt(n) })));
  },
  // data : { '30': entrée, … } d'un document days/{id}/months/{AAAA-MM}
  applyMonth: (id, ym, data, withToday) => {
    const [y, m] = ym.split('-').map(Number);
    const h = HISTORY[id] ||= {};
    Object.entries(data || {}).forEach(([d, e]) => { const key = `${y}-${m}-${+d}`; h[key] = dec(e); });
    if (withToday && ym === curYm && data?.[dayNum]) applyEntry(id, data[dayNum]);
  },
  applyGlobal, applyDay,
  mirrors: () => C.filter(c => c.mirror).map(c => c.id),
  // Fiche recopiée + compléments de cette appli (forme enregistrée : ensembles en { $set: [...] }).
  mergeExtra: (id, e, x) => {
    if (!x || (!x.added?.length && !Object.keys(x.withActs || {}).length)) return e;
    const out = JSON.parse(JSON.stringify(e || {})), c = C.find(k => k.id === id), set = new Set(out.checked?.$set || []);
    (x.added || []).forEach(l => { set.add(l); if (!allActs(c).includes(l)) { out.specials ||= []; if (!out.specials.includes(l)) out.specials.push(l); } });
    out.checked = { $set: [...set] };
    if (x.slots) out.slots = { ...(out.slots || {}), ...x.slots };
    out.withActs = { ...(out.withActs || {}), ...(x.withActs || {}) };
    if (x.withFrom) out.withFrom = { ...(out.withFrom || {}), ...x.withFrom };
    if (x.joinedOf && Object.keys(x.joinedOf).length) out.joinedOf = { ...(out.joinedOf || {}), ...x.joinedOf };
    return out;
  },
  applyJoins: list => { Object.keys(JOINS).forEach(k => delete JOINS[k]); list.forEach(({ id, ...j }) => { JOINS[id] = j; }); applyJoins(); },
  applyCountdown: d => { COUNTDOWN = d && (d.off || d.end) ? d : null; },
  // Fiche de personnage : null si elle n'a jamais été remplie ; réaffichée seulement si elle est à l'écran.
  applyFiche: (id, d) => { if (!ficheApply(id, d)) return; if (current === id && state[id].view === 'fiche') rerender(); if (id === invView.id) invPaint(); window.RP_JEU?.refresh?.(id); },
  applyShot: (id, img) => { SHOTS[id] = img || null; },
  shotSig: id => SHOTS[id] ? '|capture:' + SHOTS[id].length + ':' + SHOTS[id].slice(-24) : '',
  applyInv: d => { INV = d || {}; invPaint(); Object.keys(MJ.state()).forEach(id => window.RP_JEU?.refresh?.(id)); },   // inventaires des personnages
  applyActus: d => { ACTU = d; },   // shared/actualites
  applyContrats: d => { CONTRATS = d; if (ctBox?.open) ctPaint(); },   // shared/contrats : contrats de chasse d'Unegen
  applyProjects: d => { Object.keys(PROJECTS).forEach(k => delete PROJECTS[k]); Object.assign(PROJECTS, d || {}); },
  applyEvents: d => { Object.keys(GROUP_EVENTS).forEach(k => delete GROUP_EVENTS[k]); Object.assign(GROUP_EVENTS, d || {}); },
  applyMj: d => { MJ.setRights(d); if (current === 'home') rerender(); },   // qui peut être MJ (players/{id}.mj)
  applyPartie: d => { MJ.apply(d); },   // fiches de jeu temporaires du MJ (dev/jeu-mj-part.js)
  applyNews: list => {
    list.forEach(n => {
      const x = NEWS.find(o => o.key === n.key);
      if (x) x.read = !!n.read; else NEWS.unshift({ to: n.to, text: n.text, charId: n.charId, key: n.key, read: !!n.read, at: newsAt(n) || Date.now() });
    });
  },
  snapshot: () => {
    const mine = C.filter(c => c.player === me);
    return {
      global: globalOf(), day: dayOf(),
      entries: Object.fromEntries(mine.map(c => [c.id, entryOf(c.id)])),
      chars: Object.fromEntries(mine.map(c => [c.id, charDocOf(c)])),
      today: Object.fromEntries(mine.map(c => [c.id, todayOf(c.id)])),
      news: NEWS.filter(newsReady).map(n => ({ to: n.to, text: n.text, charId: n.charId, key: n.key, read: !!n.read })),
    };
  },
  rerender,
  start: () => { if (!openFromLink()) go('home'); },
};

// ---------- Mise à jour de l'appli : un téléphone qui la garde ouverte des jours entiers charge quand même la dernière version ----------
// En revenant sur l'appli (et toutes les 10 min), on relit index.html : si app.js a changé, on recharge
// (au retour sur l'appli, sauf texte en cours de saisie) ou on propose « Mettre à jour » dans un bandeau.
(() => {
  const mine = () => document.querySelector('script[src*="app.js?v="]')?.getAttribute('src');
  let shown = false, last = 0;
  const typing = () => { const a = document.activeElement;
    return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes(a.type))) && !!a.value; };
  const reload = async () => { try { await window.RP_SYNC?.saveNow?.(); } catch {} location.reload(); };
  const check = async wake => {
    if (Date.now() - last < 60e3) return; last = Date.now();
    const cur = mine(); if (!cur) return;
    let html; try { html = await (await fetch('index.html?maj=' + Date.now(), { cache: 'no-store' })).text(); } catch { return; }
    const m = html.match(/src="(app\.js\?v=[^"]+)"/); if (!m || m[1] === cur) return;
    if (wake && !typing()) return reload();
    if (shown) return; shown = true;
    const bar = document.createElement('div'); bar.className = 'update-bar'; bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;z-index:9999;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 24px);display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;justify-content:center;padding:.55rem .9rem;border-radius:12px;background:#0b1517;color:#dff3f0;border:1px solid #8fe6de;box-shadow:0 6px 18px rgba(0,0,0,.45);font-size:.92rem;text-align:center';
    bar.innerHTML = '<span>Une nouvelle version de l’appli est disponible.</span><button type="button" style="font:inherit;font-weight:600;color:#0b1517;background:#8fe6de;border:0;border-radius:999px;padding:.35rem .8rem;cursor:pointer">Mettre à jour</button>';
    bar.querySelector('button').addEventListener('click', reload); document.body.appendChild(bar);
  };
  window.RP_UPDATE = { check: w => { last = 0; return check(w); } };   // pour les tests
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(true); });
  addEventListener('pageshow', e => { if (e.persisted) check(true); });
  setInterval(() => check(false), 10 * 60e3);
  setTimeout(() => check(false), 30e3);
})();

// ---------- Discord : un embed par journée validée, avec l'image du récap ----------
// L'adresse du webhook n'est pas dans le code public : elle est rangée dans Firestore (shared/discord),
// lisible par les joueurs et réglée par l'admin. Un seul salon commun pour tout le groupe.
// Un message par personnage et par jour ; revalider le même jour met à jour le message existant.
const APP_URL = 'https://nonomisu.github.io/chasse-aux-yokais/';
const TEXT_GLYPH = {};   // glyphes dessinés (SVG) : équivalent texte pour Discord
const glyphText = t => TEXT_GLYPH[Object.keys(THEMES).find(k => THEMES[k] === t)] || (String(t.glyph).startsWith('<') ? '◆' : t.glyph);
const discordState = {};   // id → 'sending' | 'sent' | 'error'
const SLOT_ORDER = ['aube', 'matin', 'midi', 'aprem', 'soir', 'nuit'];
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;

// Embed : le nom du personnage et la date en titre (lien vers la fiche), puis l'image du récap.
// Bande de couleur : celle du joueur (config PLAYERS).
const PLAYER_COLOR = Object.fromEntries(PLAYERS.map(p => [p.id, parseInt(p.color.slice(1), 16)]));
const embedFor = id => {
  const c = C.find(x => x.id === id), t = THEMES[c.theme];
  return {
    title: `${glyphText(t)} ${c.name}${c.surname ? ' ' + c.surname : ''} — ${today}`,
    url: `${APP_URL}?fiche=${id}&jour=${isoDay(rpDay)}`,
    color: PLAYER_COLOR[c.player],
    image: { url: 'attachment://recap.png' },
  };
};
// Libellé d'activité avec ses précisions (chasse, contrat, visite…), comme dans le résumé.
const dispLabelOf = (id, l) => {
  const s = state[id];
  if (l === CONTRACT_ACT && activeContract(id)) return l + contractText(activeContract(id));
  if (s.details?.[l] && (DETAIL_ACTS[l] || RANDOM_ACTS[l])) return `${l} : ${s.details[l]}`;
  return l;
};

const recapBlob = async (pixelRatio = 2) => {
  const card = document.querySelector('#view .recap'); if (!card) throw new Error('récap introuvable');
  const h2i = await loadH2I(); await document.fonts.ready;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#111';
  card.classList.add('capturing');
  try { return await h2i.toBlob(card, { pixelRatio, backgroundColor: bg, cacheBust: true }); }
  finally { card.classList.remove('capturing'); }
};

// Salon commun : shared/discord → webhook.
const hookFor = () => window.RP_DISCORD.webhook || null;
const anyHook = () => !!window.RP_DISCORD.webhook;
// Envoi (ou mise à jour, si le message existe déjà) du récap d'un personnage sur le salon commun.
const postRecap = async (c, blob, prev) => {
  const hook = hookFor();
  const payload = { username: `${c.name} · Chasse aux Yokais`, avatar_url: APP_URL + 'icon-512.png', embeds: [embedFor(c.id)],
    attachments: [{ id: 0, filename: 'recap.png' }] };
  const form = () => { const f = new FormData(); f.append('payload_json', JSON.stringify(payload)); f.append('files[0]', blob, 'recap.png'); return f; };
  let res = prev ? await fetch(`${hook}/messages/${prev}`, { method: 'PATCH', body: form() }) : null;
  // Nouveau message seulement s'il n'y en a pas encore, ou si l'ancien a été supprimé (404). Une autre erreur
  // (Discord surchargé, réseau coupé…) ne doit jamais créer un doublon : on réessaiera plus tard.
  if (res && !res.ok && res.status !== 404) throw new Error('Discord ' + res.status);
  if (!res || !res.ok) res = await fetch(`${hook}?wait=true`, { method: 'POST', body: form() });
  if (!res.ok) throw new Error('Discord ' + res.status);
  return (await res.json().catch(() => null))?.id || null;
};
const sendDiscord = async id => {
  if (window.RP_TEST_COPY) return;   // copie de test : rien n'est envoyé
  const hook = hookFor(C.find(x => x.id === id)?.player);
  if (!hook || !owns(id) || !state[id].done) return;
  discordState[id] = 'sending'; if (current === id) rerender();
  try {
    // Image pour le salon commun : vue publique, sans nuit chaude (même chez les joueurs du couple).
    publicView = true; if (current === id) rerender();
    await new Promise(r => setTimeout(r, 300));          // laisse le récap s'afficher
    const c = C.find(x => x.id === id);
    const blob = await recapBlob().finally(() => { publicView = false; });
    const msgId = await postRecap(c, blob, state[id].discordMsg);
    if (msgId) state[id].discordMsg = msgId;
    discordState[id] = 'sent';
    window.RP_SYNC?.save();
  } catch (e) { console.error(e); discordState[id] = 'error'; }
  if (current === id) rerender();
};

window.RP_DISCORD = {
  webhook: null,
  send: id => sendDiscord(id),
  status: id => !hookFor(C.find(x => x.id === id)?.player) ? '' : ({
    sending: ' · Envoi sur Discord…',
    sent: ' · Envoyé sur Discord',
    error: ' · Échec de l\'envoi sur Discord <button type="button" class="link" data-discord-retry="' + id + '">Réessayer</button>',
  })[discordState[id]] || (state[id].discordMsg ? ' · Envoyé sur Discord' : ''),
  // Réglage (admin uniquement) : le webhook du salon commun.
  settingsHtml: () => `<details class="discord-set"><summary>${icon('bell')}Discord ${anyHook() ? '· relié ✓' : '· à relier'}</summary>
    <p class="reserved">Adresse du webhook du salon commun (Paramètres du salon → Intégrations → Webhooks → Copier l'URL du webhook).</p>
    <label class="hook-row"><span>Salon des fiches${anyHook() ? ' ✓' : ''}</span>
    <div class="special-row"><input type="url" id="discord-hook-commun" placeholder="https://discord.com/api/webhooks/…" value="${anyHook() ? '••••••••' : ''}">
    <button type="button" class="btn" data-discord-save="commun">Enregistrer</button></div></label>
    <p class="reserved" id="discord-msg"></p></details>`,
};
document.addEventListener('click', async e => {
  const r = e.target.closest('[data-discord-retry]'); if (r) return sendDiscord(r.dataset.discordRetry);
  const sv = e.target.closest('[data-discord-save]'); if (!sv) return;
  const pl = sv.dataset.discordSave, v = document.getElementById('discord-hook-' + pl).value.trim(), msg = document.getElementById('discord-msg');
  if (!/^https:\/\/(canary\.|ptb\.)?discord(app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(v)) { msg.textContent = 'Cette adresse ne ressemble pas à un webhook Discord.'; return; }
  try {
    const t = await fetch(v); if (!t.ok) throw new Error();
    await window.RP_SYNC.setWebhook(v); window.RP_DISCORD.webhook = v;
    msg.textContent = 'Webhook enregistré : les prochaines fiches partiront sur ce salon.';
  } catch { msg.textContent = 'Discord ne reconnaît pas ce webhook. Vérifie l\'adresse copiée.'; }
});

// Lien direct depuis Discord : ?fiche=tamachag&jour=AAAA-MM-JJ
const openFromLink = () => {
  try {
    const q = new URLSearchParams(location.search), id = q.get('fiche'), jour = q.get('jour');
    // Notification d'un événement : ?evenements=AAAA-MM-JJ ouvre le calendrier des événements sur ce jour.
    // Notification d'un projet : ?projets ouvre la page des projets.
    if (q.has('projets')) { go('enquetes'); history.replaceState(null, '', location.pathname + location.hash); return true; }
    if (q.has('actualites')) { go('actualites'); history.replaceState(null, '', location.pathname + location.hash); return true; }
    if (q.has('contrats')) { state.unegen.view = 'contrats'; go('unegen'); history.replaceState(null, '', location.pathname + location.hash); return true; }
    if (q.has('evenements')) { openEventsOn(q.get('evenements')); history.replaceState(null, '', location.pathname + location.hash); return true; }
    if (!id || !C.some(c => c.id === id)) return false;
    if (jour && jour !== isoDay(rpDay)) {
      const [y, m, d] = jour.split('-').map(Number);
      Object.assign(state[id], { view: 'history', cal: { y, m: m - 1 }, calSel: new Date(y, m - 1, d) });
    }
    history.replaceState(null, '', location.pathname + location.hash);
    go(id); return true;
  } catch { return false; }
};

// Ouverture du wrap à l'heure dite, sans recharger la page (vérifié toutes les 30 secondes).
let wrapWasOpen = wrapOpenNow();
setInterval(() => { const r = wrapOpenNow(); if (r !== wrapWasOpen) { wrapWasOpen = r; if (current === 'home') rerender(); } }, 30000);

// ---------- Fiches recopiées de Journée RP ----------
// Validées dans Journée RP, elles n'ont pas de bouton « J'ai terminé » ici. Au lancement d'Iloh (et quand la recopie
// apporte une fiche nouvelle ou modifiée), l'appli affiche « Mise à jour des fiches » et envoie TOUTES les fiches
// recopiées du jour en un seul message Discord (une seule notification), en vue publique (sans nuit chaude).
// Un seul message par journée : une fiche nouvelle → nouveau message (et l'ancien est supprimé) ; une fiche seulement
// modifiée → le message est mis à jour sans nouvelle notification. Verrou et suivi : shared/recaps-AAAA-MM-JJ.
let mirrorBusy = false;
const mirrorDone = {};   // id → signature déjà envoyée (ou vérifiée) pour cette fiche
const updateScreen = (names, i) => {
  let o = document.getElementById('mirror-update');
  if (names == null) { o?.remove(); return; }
  if (!o) {
    o = document.createElement('div'); o.id = 'mirror-update'; o.setAttribute('role', 'status');
    o.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:2rem;text-align:center;background:radial-gradient(ellipse at 50% 20%,#1c2a42,#0b111c 70%);color:#ece3d6;font:400 1rem/1.5 "Spectral",Georgia,serif';
    document.body.appendChild(o);
  }
  o.innerHTML = `<div style="display:grid;gap:.9rem;justify-items:center;max-width:22rem">
    <img src="logo.png" alt="" width="96" height="96" style="width:6rem;height:6rem">
    <p style="margin:0;font:700 1.5rem/1.2 'Alegreya SC',Georgia,serif;letter-spacing:.05em">Mise à jour des fiches</p>
    <p style="margin:0;color:#a2988c;font-style:italic">${i < names.length ? `Fiche ${deName(esc(names[i]))} (${i + 1} / ${names.length})…` : 'Envoi sur Discord…'}</p></div>`;
};
// Fiches recopiées de Journée RP (et leurs compléments Iloh) : un message par fiche, envoyé une seule fois ;
// une fiche modifiée remplace l'image de SON message (les autres ne bougent pas).
const updateMirrors = async () => {
  if (window.RP_TEST_COPY) return;
  if (mirrorBusy || !hookFor() || !window.RP_SYNC || isTyping(document.activeElement) || document.getElementById('wrap-sending')) return;
  const todo = C.filter(x => x.mirror && state[x.id].done).map(c => ({ c, sig: RP_SYNC.entrySig(c.id) })).filter(x => mirrorDone[x.c.id] !== x.sig);
  if (!todo.length) return;
  mirrorBusy = true;
  const back = { current, views: Object.fromEntries(todo.map(x => [x.c.id, state[x.c.id].view])) };
  let batch = null, shown = false;
  try {
    // Chaque fiche est réservée avant envoi : deux appareils ne l'envoient jamais en double.
    const claimed = [];
    for (const x of todo) {
      const claim = await RP_SYNC.recapClaim(x.c.id, x.sig).catch(e => { console.error(e); return null; });
      if (claim === 'done') mirrorDone[x.c.id] = x.sig;
      else if (claim) { claimed.push({ ...x, prev: claim.msg }); batch ||= claim.batch; }
    }
    const names = claimed.map(x => x.c.name);
    publicView = true;
    for (let i = 0; i < claimed.length; i++) {
      const { c, sig, prev } = claimed[i];
      try {
        updateScreen(names, i); shown = true;
        state[c.id].view = 'day'; go(c.id); await pause(350);
        const blob = await recapBlob(2);
        const chk = await RP_SYNC.recapRecheck(c.id);
        if (chk.lost) continue;                                   // un autre appareil s'en occupe
        const msg = await postRecap(c, blob, chk.msg || prev);
        await RP_SYNC.recapSent(c.id, sig, msg); mirrorDone[c.id] = sig;
      } catch (e) { console.error(e); await RP_SYNC.recapFailed(c.id).catch(() => {}); }
    }
    // Ancien message groupé (version précédente de l'appli) : remplacé par les messages fiche par fiche.
    if (batch && claimed.length && claimed.every(x => mirrorDone[x.c.id] === x.sig)) {
      await fetch(`${hookFor()}/messages/${batch}`, { method: 'DELETE' }).catch(() => {});
      await RP_SYNC.recapBatchGone().catch(() => {});
    }
  } finally {
    publicView = false;
    Object.entries(back.views).forEach(([id, v]) => { state[id].view = v; });
    if (shown || document.getElementById('mirror-update')) { go(back.current); updateScreen(null); }
    mirrorBusy = false;
  }
};
let mirrorTimer = null;
window.RP_DISCORD.updateMirrors = updateMirrors;
window.RP_DISCORD.sendMirrors = () => { clearTimeout(mirrorTimer); mirrorTimer = setTimeout(updateMirrors, 1500); };
setInterval(() => window.RP_DISCORD.sendMirrors(), 120e3);   // reprise si un envoi a été remis (saisie en cours, échec)

// ---------- Notifications push (iPhone/iPad : appli ouverte depuis l'écran d'accueil, iOS 16.4 ou plus) ----------
// L'abonnement de l'appareil est rangé dans Firestore (pushSubs/{joueur}/subs) par sync.js. Le service du VPS
// envoie une notification pour chaque nouvelle destinée à ce joueur, et une de bienvenue à l'activation.
// Si les notifications étaient actives sur cet appareil et ont disparu sans qu'on les coupe (iOS le fait parfois),
// l'appli tente de les rétablir seule à l'ouverture ; si elle n'y arrive pas, un bandeau en haut de l'accueil le signale.
const pushView = { st: null, busy: false, msg: '' };
const PUSH_FLAG = 'rp-push-on';
const pushFlag = v => { try { if (v === undefined) return localStorage.getItem(PUSH_FLAG) === '1'; v ? localStorage.setItem(PUSH_FLAG, '1') : localStorage.removeItem(PUSH_FLAG); } catch { return false; } };
let pushHealAt = 0;
const refreshPush = async (heal) => {
  if (heal && window.RP_SYNC?.pushHeal && Date.now() - pushHealAt > 60e3) { pushHealAt = Date.now(); try { await RP_SYNC.pushHeal(); } catch {} }
  try { pushView.st = window.RP_SYNC?.pushState ? await RP_SYNC.pushState() : 'unsupported'; } catch { pushView.st = 'unsupported'; }
  if (pushView.st === 'on') pushFlag(true);
  if (current === 'home') go('home');
};
const pushLost = () => pushView.st === 'off' && pushFlag();
// Bandeau en haut de l'accueil quand les notifications se sont coupées toutes seules.
new MutationObserver(() => {
  const v = document.getElementById('view'); if (!v || current !== 'home' || !pushLost() || document.getElementById('push-lost')) return;
  const h = v.querySelector('header'); if (!h) return;
  h.insertAdjacentHTML('afterend', `<p class="push-lost" id="push-lost">${icon('bell')}<span>Les notifications se sont coupées sur cet appareil (cela arrive parfois tout seul sur iPhone).</span><button type="button" class="btn" id="push-on">Les réactiver</button></p>`);
}).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshPush(true); });
window.RP_PUSH = {
  refresh: refreshPush,
  html: () => {
    const st = pushView.st; if (!st || st === 'none') return '';
    const body = {
      unsupported: `<p class="reserved">Notifications : sur iPhone ou iPad, ouvre Chasse aux Yokais depuis son icône sur l'écran d'accueil (iOS 16.4 ou plus) pour pouvoir les activer.</p>`,
      denied: `<p class="reserved">Notifications refusées sur cet appareil. Pour les réactiver : Réglages › Notifications › Chasse aux Yokais.</p>`,
      off: `<button type="button" class="btn" id="push-on" ${pushView.busy ? 'disabled' : ''}>${icon('bell')}${pushView.busy ? 'Activation…' : 'Activer les notifications sur cet appareil'}</button>`,
      on: `<p class="reserved">${icon('bell')} Notifications activées sur cet appareil ✓ <button type="button" class="link ico-btn" id="push-off" title="Désactiver" aria-label="Désactiver les notifications">${icon('minus')}</button></p>`,
    }[st];
    return `<div class="push-set" style="margin-top:1rem">${body}${pushView.msg ? `<p class="reserved">${esc(pushView.msg)}</p>` : ''}</div>`;
  },
};
document.addEventListener('click', async e => {
  const on = e.target.closest('#push-on'), off = e.target.closest('#push-off'); if (!on && !off) return;
  pushView.busy = true; pushView.msg = '';
  try {
    // iOS n'accepte la demande d'autorisation que pendant le geste : on l'appelle tout de suite, sans rien afficher avant.
    if (on) { await RP_SYNC.enablePush(); pushView.msg = 'C\'est fait : une notification de bienvenue va arriver d\'ici quelques secondes.'; }
    else { await RP_SYNC.disablePush(); pushFlag(false); }
  } catch (err) { console.error(err); pushView.msg = 'Impossible d\'activer les notifications : ' + (err.message || err); }
  pushView.busy = false; refreshPush();
});

// ---------- Administration (admin seulement) : invitations des joueurs ----------
// Inviter = créer access/{adresse} = { player, role: 'joueur' } ; retirer l'accès = supprimer ce document.
// Les personnages restent décrits dans la configuration (en tête de l'appli) ; leurs fiches sont créées à la connexion de l'admin.
const adminView = { open: false, list: null, msg: '', confirm: null };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Une adresse invitée, avec son bouton de retrait (jamais pour l'admin).
const adminMail = (a, name) => `<span class="admin-mail">${esc(a.email)}${a.role === 'admin' ? ' <small>(admin)</small>'
  : adminView.confirm === a.email ? ` <button type="button" class="link small danger" data-revoke-ok="${esc(a.email)}">Confirmer le retrait</button> <button type="button" class="link small" data-revoke-cancel>Annuler</button>`
  : ` <button type="button" class="link small ico-btn" data-revoke="${esc(a.email)}" title="Retirer l'accès" aria-label="Retirer l'accès de ${esc(name)}">${icon('trash')}</button>`}</span>`;
window.RP_ADMIN_UI = {
  html: () => !isAdminMe() || !window.RP_SYNC ? '' : `<details class="admin-set"${adminView.open ? ' open' : ''}><summary>${icon('gear')}Administration · joueurs</summary>
    <p class="reserved">Saisis l'adresse Google d'un joueur pour l'inviter, puis envoie-lui le lien de l'appli. Retirer l'accès l'empêche de se connecter ; ses fiches restent. « MJ » : le joueur peut mener les fiches de jeu pendant un événement.</p>
    ${adminView.list === null ? '<p class="reserved">Chargement…</p>' : PLAYERS.map(p => {
      const mails = adminView.list.filter(a => a.player === p.id), n = C.filter(c => c.player === p.id).length;
      return `<div class="admin-row"><span class="admin-name"><i style="background:${p.color}"></i>${esc(p.name)} <small>${n} personnage${n > 1 ? 's' : ''}</small>
          <button type="button" class="btn admin-mj" data-admin-mj="${p.id}" aria-pressed="${MJ.allowed(p.id)}" aria-label="${esc(p.name)} peut être MJ">${MJ.allowed(p.id) ? '✓ MJ' : 'Nommer MJ'}</button></span>
        ${mails.map(a => adminMail(a, p.name)).join('')}
        ${mails.length ? '' : `<div class="special-row"><input type="email" id="invite-${p.id}" placeholder="Adresse Google de ${esc(p.name)}" autocomplete="off" autocapitalize="off" enterkeyhint="done">
          <button type="button" class="btn" data-invite="${p.id}">Inviter</button></div>`}</div>`;
    }).join('')}
    ${(old => old.length ? `<div class="admin-row admin-old"><span class="admin-name">Anciens joueurs</span>
        <p class="reserved">Retirés de l'appli, ils ne peuvent plus l'ouvrir. Retire aussi leur accès pour fermer celui à la base.</p>
        ${old.map(a => adminMail(a, a.player || a.email)).join('')}</div>` : '')((adminView.list || []).filter(a => !PLAYERS.some(p => p.id === a.player)))}
    <p class="reserved" id="admin-msg" aria-live="polite">${esc(adminView.msg)}</p></details>`,
  refresh: async () => {
    try { adminView.list = await window.RP_SYNC.listAccess(); }
    catch (e) { console.error(e); adminView.list = []; adminView.msg = 'Lecture des accès impossible : ' + (e.message || e); }
    if (current === 'home') rerender();
  },
};
const adminSay = t => { adminView.msg = t; adminView.open = true; if (current === 'home') rerender(); };
document.addEventListener('toggle', e => { if (e.target.classList?.contains('admin-set')) adminView.open = e.target.open; }, true);
document.addEventListener('click', async e => {
  const inv = e.target.closest('[data-invite]'), rv = e.target.closest('[data-revoke]'), ok = e.target.closest('[data-revoke-ok]');
  const gm = e.target.closest('[data-admin-mj]')?.dataset.adminMj;
  if (gm) { const on = !MJ.allowed(gm), who = PLAYERS.find(x => x.id === gm).name;
    try { await window.RP_SYNC.setMj(gm, on); adminSay(on ? `${who} peut maintenant être MJ.` : `${who} ne peut plus être MJ.`); }
    catch (err) { console.error(err); adminSay('Changement impossible : ' + (err.message || err)); }
    return; }
  if (e.target.closest('[data-revoke-cancel]')) { adminView.confirm = null; adminSay(''); return; }
  if (rv) { adminView.confirm = rv.dataset.revoke; adminSay(''); return; }
  if (ok) {
    const email = ok.dataset.revokeOk; adminView.confirm = null;
    try { await window.RP_SYNC.revoke(email); adminSay(`Accès retiré pour ${email}.`); window.RP_ADMIN_UI.refresh(); }
    catch (err) { console.error(err); adminSay('Retrait impossible : ' + (err.message || err)); }
    return;
  }
  if (!inv) return;
  const p = PLAYERS.find(x => x.id === inv.dataset.invite), field = document.getElementById('invite-' + p.id);
  const email = (field?.value || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return adminSay('Cette adresse ne ressemble pas à une adresse e-mail.');
  if (adminView.list?.some(a => a.email === email)) return adminSay('Cette adresse a déjà un accès.');
  try {
    await window.RP_SYNC.invite(email, p);
    adminSay(`Accès ouvert pour ${p.name} : envoie-lui le lien ${APP_URL}, à ouvrir avec ${email}.`);
    window.RP_ADMIN_UI.refresh();
  } catch (err) { console.error(err); adminSay('Invitation impossible : ' + (err.message || err)); }
});
document.addEventListener('keydown', e => { const f = e.target.closest?.('.admin-set input[type="email"]'); if (f && e.key === 'Enter') { e.preventDefault(); f.nextElementSibling?.click(); } });

// Copie de test (test/) : bandeau permanent ; l'admin y choisit le joueur dont il veut voir l'appli.
const testBanner = () => {
  if (!window.RP_TEST_COPY || !me || document.getElementById('view-as')) return;
  const b = document.createElement('div'); b.id = 'view-as'; b.setAttribute('role', 'status');
  b.innerHTML = `${icon('eye')}<span><b>Copie de test</b> : rien n'est enregistré ni envoyé.${window.RP_VIEW_AS ? ` Vue de <b>${esc(PLAYER_NAME[me])}</b>.` : ''}</span>
    ${window.RP_TEST_ADMIN ? `<span class="view-as-pick">Voir comme : ${PLAYERS.map(p => `<a href="?voir=${p.id}" ${p.id === me ? 'aria-current="true"' : ''}>${esc(p.name)}</a>`).join(' ')}</span>` : ''}`;
  document.body.prepend(b);
};
const testTimer = setInterval(() => { if (window.RP_TEST_COPY && me) { testBanner(); clearInterval(testTimer); } }, 300);
setTimeout(() => clearInterval(testTimer), 60000);

// ---------- Fiche de jeu du MJ : version temporaire des fiches de jeu, le temps d'un événement ----------
// Document shared/partie : une entrée par fiche ouverte, supprimée par « Fin d'utilisation ».
//   { [perso]: { gm: joueur MJ, at, ms: dernier geste (heure), max, pv, sh: bouclier, dest: points de destin,
//                eff: { id: { n: nom, k: 'bon' | 'mauvais', t: tours restants, at } }, inv: { id: { n: nom, q: quantité, u: consommés, at } },
//                used: { clé: nombre } (objets de l'inventaire du personnage utilisés pendant l'événement),
//                last: { k: 'degats' | 'soin' | 'bouclier' | 'autre', txt, at } } }
// Seul le MJ qui a ouvert la fiche la modifie ; le joueur du personnage la voit en direct. La fiche de départ (ficheJeu) n'est jamais touchée.
// L'inventaire, lui, est celui du personnage, en direct (invRows, invUse de l'appli) : un usage noté par le MJ y est décompté pour de bon.
// « inv » ne garde que les objets ajoutés par le MJ, le temps de l'événement (dans une appli sans inventaire : une copie de la fiche).
// Module autonome (classes mj-, styles dans dev/jeu-mj.css) pour être repris tel quel dans une autre appli de groupe.
const MJ = (() => {
  let P = {}, sig = '{}', late = false, down = false, confirmKey = null, confirmT = null;
  const ui = { open: false, pick: false, cur: null, draft: {}, kind: {}, base: {}, die: null };   // die : dernier dé lancé, sur cet appareil seulement
  const root = Object.assign(document.createElement('div'), { className: 'mj-root' });
  document.body.appendChild(root);

  const STALE = 12 * 3600e3;   // fiche sans geste depuis 12 h : un autre MJ peut la reprendre
  const PRESETS = [['Paralysie', 'mauvais'], ['Poison', 'mauvais'], ['Saignement', 'mauvais'], ['Peur', 'mauvais'], ['Boost de confiance', 'bon'], ['Inspiration', 'bon']];
  const STATS = [['con', 'Constitution', '#4f7fe0'], ['for', 'Force', '#e0794f'], ['dex', 'Dextérité', '#9bc46a'], ['agi', 'Agilité', '#e3a24f'], ['int', 'Intelligence', '#a08ee6'], ['eru', 'Magie', '#8cc8d0'], ['cha', 'Charisme', '#d98aab']];
  const h = v => esc(String(v ?? ''));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const int = (v, lo, hi) => { const n = parseInt(String(v ?? '').trim(), 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null; };
  const sheet = id => { try { return typeof ficheJeu === 'function' ? ficheJeu(id) : null; } catch { return null; } };
  const signed = v => typeof v === 'number' ? (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) : h(v ?? '—');
  const rows = o => Object.entries(o || {}).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
  const who = p => PLAYER_NAME[p] || 'un autre joueur';
  const RIGHTS = {};   // réglages de l'admin (players/{id}.mj), sinon la valeur par défaut de PLAYERS
  const allowed = p => RIGHTS[p] ?? !!PLAYERS.find(x => x.id === p)?.mj;
  const isGm = id => P[id]?.gm === me;
  const byName = (a, b) => nameOf(a).localeCompare(nameOf(b), 'fr');
  const asGm = () => Object.keys(P).filter(id => isChar(id) && isGm(id)).sort(byName);
  const asPlayer = () => Object.keys(P).filter(id => isChar(id) && !isGm(id) && playerOf(id) === me).sort(byName);
  const mine = () => [...asGm(), ...asPlayer()];

  // ---------- Écriture : champ par champ (null = supprimé), affichée tout de suite ----------
  const merge = (a, b) => { const o = { ...(a || {}) }; Object.entries(b).forEach(([k, v]) => { if (v === null) delete o[k]; else o[k] = v && typeof v === 'object' ? merge(o[k], v) : v; }); return o; };
  const stable = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(y => [y, x[y]])) : x);   // Firestore change l'ordre des clés
  const write = patch => { P = merge(P, patch); sig = stable(P); window.RP_SYNC?.partieSet?.(patch); render(); };
  const edit = (id, f, k, txt) => { if (!isGm(id)) return; const at = Date.now(); write({ [id]: { ...f, ms: at, last: { k, txt, at } } }); };

  // Valeurs de départ, lues dans la fiche de jeu du personnage (PDV, points de destin, inventaire).
  const live = typeof invRows === 'function' && typeof invUse === 'function';
  const seedOf = f => { const max = int(f?.pv, 1, 999), inv = {};
    if (!live) (f?.inv || []).filter(x => x?.n).forEach((x, i) => { inv['f' + i] = { n: String(x.n), q: int(x.q, 0, 999) ?? 1, at: i }; });
    return { ...(max ? { max, pv: max } : {}), dest: int(f?.destin, 0, 99) ?? 0, inv }; };
  const start = id => { const at = Date.now(), f = sheet(id); if (f === undefined) wait.add(id); watch(id);
    write({ [id]: { gm: me, at, ms: at, sh: 0, eff: {}, ...seedOf(f) } }); };
  // Fiches chargées à la demande (RP_SYNC.watchFiche) : à l'arrivée, on complète une fiche ouverte entre-temps, sans toucher à ce que le MJ a déjà réglé.
  const wait = new Set(), watched = new Set();
  const watch = id => { if (!watched.has(id) && window.RP_SYNC?.watchFiche) { watched.add(id); RP_SYNC.watchFiche(id); } };
  const refresh = id => {
    const f = sheet(id), s = P[id];
    if (wait.has(id) && f !== undefined) { wait.delete(id);
      if (f && isGm(id)) { const { max, pv, dest, inv } = seedOf(f); return write({ [id]: { ...(max && !s.max ? { max, pv } : {}), ...(s.dest ? {} : { dest }), inv } }); } }
    if (s) render(); else fillSlots();
  };
  const hit = (id, k, n) => {
    const s = P[id], pl = n > 1 ? 's' : '';
    if (k === 'degats') { const abs = Math.min(s.sh || 0, n), pv = Math.max(0, s.pv - (n - abs));   // le bouclier encaisse d'abord
      return edit(id, { sh: (s.sh || 0) - abs, pv }, k, `−${n} : ${abs ? `${abs} sur le bouclier, ` : ''}${s.pv - pv} PDV perdu${s.pv - pv > 1 ? 's' : ''}`); }
    if (k === 'soin') { const pv = Math.min(s.max, s.pv + n); return edit(id, { pv }, k, `+${pv - s.pv} PDV (soin)`); }
    edit(id, { sh: Math.min(999, (s.sh || 0) + n) }, k, `+${n} point${pl} de bouclier`);
  };

  // ---------- Dé de 0 à 999 : un appui lance, un autre relance ; le résultat prend la place du titre de la fenêtre ----------
  const DIE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path class="mj-d1" d="M16 8.5L23.6 21L8.4 21Z"/><path class="mj-d2" d="M16 8.5L23.6 21L28.3 8.9Z"/><path class="mj-d2" d="M8.4 21L16 8.5L3.7 8.9Z"/><path class="mj-d4" d="M23.6 21L8.4 21L16 30.2Z"/><path class="mj-d1" d="M16 8.5L16 1.8L28.3 8.9Z"/><path class="mj-d1" d="M16 8.5L16 1.8L3.7 8.9Z"/><path class="mj-d3" d="M23.6 21L28.3 8.9L28.3 23.1Z"/><path class="mj-d4" d="M23.6 21L28.3 23.1L16 30.2Z"/><path class="mj-d4" d="M8.4 21L16 30.2L3.7 23.1Z"/><path class="mj-d3" d="M8.4 21L3.7 23.1L3.7 8.9Z"/></svg>';   // dé de JDR à vingt faces (d20)
  const draw = () => { const a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= 4294967000); return a[0] % 1000; };   // les 1 000 résultats ont la même chance
  const roll = () => { ui.die = draw(); render(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.querySelector('.mj-die svg')?.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(200deg) scale(.8)' }, { transform: 'rotate(360deg) scale(1)' }], { duration: 450, easing: 'ease-out' });
    root.querySelector('.mj-res')?.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 0, transform: 'scale(.6)', offset: .5 }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' }); };

  // ---------- Affichage ----------
  const btn = (a, id, label, cls = '', extra = '') => `<button type="button" class="mj-b ${cls}" data-mj="${a}" data-c="${id}" ${extra}>${label}</button>`;
  const field = (id, k, ph, extra = '') => `<input class="mj-in" data-f="${id}:${k}" value="${h(ui.draft[id + ':' + k])}" placeholder="${ph}" aria-label="${ph}" autocomplete="off" ${extra}>`;
  const sure = (a, id, label, ask, cls = '') => { const on = confirmKey === a + ':' + id; return btn(a, id, on ? ask : label, `${cls}${on ? ' mj-ask' : ''}`); };

  const hpHtml = (id, s, gm) => {
    if (!s.max) return gm ? `<form class="mj-row" data-mj-form="max" data-c="${id}"><span>PDV du personnage</span>${field(id, 'max', 'PDV', 'inputmode="numeric" maxlength="3" size="4"')}<button class="mj-b mj-go">Valider</button></form>`
      : '<p class="mj-dim">Le MJ n\'a pas encore indiqué les PDV.</p>';
    const total = Math.max(s.max, s.pv + (s.sh || 0)), w = v => (v / total * 100).toFixed(2) + '%';
    return `<div class="mj-hp"><p class="mj-pv"><b class="${s.pv ? '' : 'mj-zero'}">${s.pv}</b><span>/ ${s.max} PDV</span>${s.sh ? `<em class="mj-shield">+ ${s.sh} bouclier</em>` : ''}</p>
      <div class="mj-bar" role="img" aria-label="${s.pv} PDV sur ${s.max}${s.sh ? `, ${s.sh} de bouclier` : ''}"><i class="mj-life${s.pv <= s.max / 3 ? ' mj-low' : ''}" style="width:${w(s.pv)}"></i>${s.sh ? `<i class="mj-sh" style="width:${w(s.sh)}"></i>` : ''}</div>
      ${s.last ? `<p class="mj-last mj-k-${h(s.last.k)}">${h(s.last.txt)}</p>` : ''}</div>
      ${gm ? `<div class="mj-hit"><div class="mj-amt">${btn('amt', id, '−', 'mj-sq', 'data-v="-1" aria-label="Moins"')}<input class="mj-in" data-f="${id}:n" value="${h(ui.draft[id + ':n'] ?? '1')}" inputmode="numeric" maxlength="3" aria-label="Nombre de points">${btn('amt', id, '+', 'mj-sq', 'data-v="1" aria-label="Plus"')}</div>
        ${btn('hit', id, 'Dégâts', 'mj-red', 'data-v="degats"')}${btn('hit', id, 'Soin', 'mj-green', 'data-v="soin"')}${btn('hit', id, 'Bouclier', 'mj-blue', 'data-v="bouclier"')}</div>
        ${s.sh ? btn('unshield', id, 'Retirer tout le bouclier', 'mj-link') : ''}` : ''}`;
  };
  const effHtml = (id, s, gm) => { const L = rows(s.eff), kind = ui.kind[id] || 'mauvais', free = PRESETS.filter(([n]) => !L.some(([, e]) => e.n === n));
    return `<section><h4>Effets</h4>${L.length ? `<ul class="mj-list">${L.map(([k, e]) => `<li class="mj-eff mj-${e.k === 'bon' ? 'bon' : 'mauvais'}"><span>${e.k === 'bon' ? '▲' : '▼'} ${h(e.n)}${e.t ? ` <small>${e.t} tour${e.t > 1 ? 's' : ''}</small>` : ''}</span>
        ${gm ? `${e.t ? btn('tour', id, '−1 tour', '', `data-k="${k}"`) : ''}${btn('uneff', id, '×', 'mj-sq', `data-k="${k}" aria-label="Retirer ${h(e.n)}"`)}` : ''}</li>`).join('')}</ul>` : '<p class="mj-dim">Aucun effet.</p>'}
      ${gm ? `<div class="mj-chips">${free.map(([n, k]) => btn('eff', id, '+ ' + n, 'mj-chip mj-' + k, `data-n="${h(n)}" data-v="${k}"`)).join('')}</div>
      <form class="mj-add" data-mj-form="eff" data-c="${id}">${field(id, 'eff', 'Autre effet', 'maxlength="60"')}${field(id, 'tours', 'Tours', 'inputmode="numeric" maxlength="2" size="4"')}
        ${btn('kind', id, kind === 'bon' ? '▲ Positif' : '▼ Négatif', 'mj-' + kind, 'title="Changer : positif ou négatif"')}<button class="mj-b mj-go">Ajouter</button></form>` : ''}</section>`; };
  // Nom et quantité ; une partie consommée (1 sur 2) : pas barré, une pastille creuse par exemplaire consommé.
  const left = o => { const u = o.u || 0, all = o.q + u; if (!o.q) return `<s>${h(o.n)}${u > 1 ? ' × ' + u : ''}</s> <small>${u ? 'consommé' : 'épuisé'}</small>`;
    return `${h(o.n)} <small>× ${o.q}</small>${u ? `<small class="mj-pips">${all <= 8 ? `<i aria-hidden="true">${'<b></b>'.repeat(o.q)}${'<u></u>'.repeat(u)}</i>` : ''}${u}/${all} consommé${u > 1 ? 's' : ''}</small>` : ''}`; };
  const invHtml = (id, s, gm) => { const own = live ? invRows(id) : [], L = rows(s.inv).filter(([k]) => !live || !/^f\d+$/.test(k));   // « f0 » : copies d'avant l'inventaire en direct
    // Tout consommé : ligne barrée, gardée après l'événement jusqu'au choix du joueur. « Annuler » : seulement un usage de cet événement.
    const mineHtml = own.map(([k, o]) => { const at = `data-k="${h(k)}"`;
      return `<li class="${o.q ? o.u ? 'mj-part' : '' : 'mj-out mj-used'}"><span>${left(o)}</span>${gm && o.u && s.used?.[k] ? btn('lback', id, 'Annuler', '', `${at} aria-label="Annuler un usage : ${h(o.n)}"`) : ''}${gm && o.q ? btn('luse', id, 'Utiliser', '', `${at} aria-label="Utiliser : ${h(o.n)}"`) : ''}</li>`; }).join('');
    return `<section><h4>Inventaire</h4>${mineHtml ? `<ul class="mj-list mj-own">${mineHtml}</ul>` : ''}${live && L.length ? '<h5>Ajoutés par le MJ, le temps de l\'événement</h5>' : ''}${mineHtml && !L.length ? '' : L.length ? `<ul class="mj-list">${L.map(([k, o]) => `<li class="${o.q ? '' : 'mj-out'}"><span>${left(o)}</span>
        ${gm ? `${btn('use', id, 'Consommer', '', `data-k="${k}" ${o.q ? '' : 'disabled'}`)}${btn('more', id, '+', 'mj-sq', `data-k="${k}" aria-label="Ajouter un exemplaire : ${h(o.n)}"`)}${btn('unobj', id, '×', 'mj-sq', `data-k="${k}" aria-label="Retirer ${h(o.n)}"`)}` : ''}</li>`).join('')}</ul>` : '<p class="mj-dim">Inventaire vide.</p>'}
      ${gm ? `<form class="mj-add" data-mj-form="inv" data-c="${id}">${field(id, 'inv', 'Nouvel objet', 'maxlength="60"')}${field(id, 'q', 'Quantité', 'inputmode="numeric" maxlength="3" size="4"')}<button class="mj-b mj-go">Ajouter</button></form>` : ''}</section>`; };
  const baseHtml = id => { const f = sheet(id); if (!f) return '';
    const line = (n, r, v, c) => `<li><span>${h(n)}${r ? ` <small${c ? ` class="${c}"` : ''}>${h(r)}</small>` : ''}</span><b>${signed(v)}</b></li>`, block = (t, L) => L.length ? `<h5>${t}</h5><ul class="mj-list mj-ro">${L.join('')}</ul>` : '';
    const html = block('Aptitudes', STATS.filter(([k]) => f.stats?.[k] != null).map(([k, n]) => line(n, '', f.stats[k])))
      + block('Compétences', (f.comps || []).map(x => line(x.n, x.r, x.v))) + block('Maîtrises d\'arme', (f.armes || []).map(x => line(x.n, x.r, x.v)))
      + block('Résistances (dés de défense)', (f.res || []).map(x => line(x.n, x.r, x.v, 'mj-niv'))) + block('Bonus de combat', (f.bonus || []).map(x => line(x.t, '', x.v))) + block('Malus', (f.malus || []).map(x => line(x.n || x.t, x.n ? x.t : '', x.v)));
    return html ? `<details class="mj-base" data-mj-base="${id}"${ui.base[id] ? ' open' : ''}><summary>Aptitudes et compétences</summary>${html}</details>` : ''; };
  const cardHtml = id => { const s = P[id], gm = isGm(id);
    return `<article class="mj-card${id === ui.cur ? ' mj-cur' : ''}" data-card="${id}"><header><h3>${h(nameOf(id))}</h3><small>${gm ? `Joué par ${h(who(playerOf(id)))}` : `MJ : ${h(who(s.gm))}`}</small></header>
      ${hpHtml(id, s, gm)}
      <p class="mj-row"><span>Points de destin</span>${gm ? btn('dest', id, '−', 'mj-sq', `data-v="-1" aria-label="Retirer un point de destin" ${s.dest ? '' : 'disabled'}`) : ''}<b>${s.dest || 0}</b>${gm ? btn('dest', id, '+', 'mj-sq', 'data-v="1" aria-label="Ajouter un point de destin"') : ''}</p>
      ${effHtml(id, s, gm)}${invHtml(id, s, gm)}${baseHtml(id)}
      ${gm ? sure('end', id, 'Fin d\'utilisation', 'Confirmer : la fiche temporaire disparaît', 'mj-end') : ''}</article>`; };
  const stateBtn = c => { const s = P[c.id];
    if (!s) return btn('start', c.id, `+ ${h(c.name)}`, 'mj-chip');
    if (isGm(c.id)) return `<span class="mj-chip mj-on">✓ ${h(c.name)}</span>`;
    return Date.now() - (s.ms || 0) > STALE ? sure('take', c.id, `${h(c.name)} · reprendre à ${h(who(s.gm))}`, 'Confirmer la reprise', 'mj-chip') : `<span class="mj-chip mj-off">${h(c.name)} · MJ : ${h(who(s.gm))}</span>`; };
  const pickHtml = () => `<section class="mj-pick"><p class="mj-dim">Choisis les personnages dont tu mènes la fiche. Leur joueur la verra en direct.</p>
    ${GROUP_DEFS.map(g => { const L = C.filter(c => c.groups[0] === g.id).sort((a, b) => byName(a.id, b.id)); return L.length ? `<h4>${h(g.id)}</h4><div class="mj-chips">${L.map(stateBtn).join('')}</div>` : ''; }).join('')}</section>`;

  const fillSlots = () => document.querySelectorAll('[data-mj-slot]').forEach(el => { const id = el.dataset.mjSlot; if (!isChar(id)) return;
    // Bouton « MJ » : ouvre la fiche temporaire, ou la montre si elle est en jeu ; menée par un autre MJ, il ouvre la liste (qui la mène, reprise).
    const s = P[id], see = s && (isGm(id) || playerOf(id) === me), tip = !s ? `Ouvrir la fiche de jeu de ${h(nameOf(id))} comme MJ` : see ? 'Voir la fiche en cours de jeu' : `Fiche en cours de jeu, menée par ${h(who(s.gm))}`;
    const html = !allowed(me) ? '' : btn(!s ? 'open' : see ? 'show' : 'panel', id, `${s ? '<i></i>' : ''}MJ`, `mj-open${s ? ' mj-live' : ''}`, `title="${tip}" aria-label="MJ : ${tip}"`);
    if (el.dataset.mjHtml !== html) { el.dataset.mjHtml = html; el.innerHTML = html; } });
  const place = () => { const r = document.querySelector('.nav')?.getBoundingClientRect(), phone = r && r.width > innerWidth * .9;
    root.style.setProperty('--mj-b', (phone ? r.height : 0) + 12 + 'px'); root.style.setProperty('--mj-l', (r && !phone ? r.right : 0) + 12 + 'px'); };

  function render() {
    fillSlots(); mine().forEach(watch);
    if (down) { late = true; return; }   // jamais entre l'appui et le relâchement : le clic tomberait à côté
    late = false;
    const L = mine(), gm = asGm(), lead = allowed(me) && (gm.length || ui.pick);
    if (!L.length && !ui.pick) { ui.open = false; ui.die = null; }
    if (!L.includes(ui.cur)) ui.cur = L[0] || null;
    const a = document.activeElement, key = root.contains(a) ? a.dataset.f : null, sel = key ? [a.selectionStart, a.selectionEnd] : null, top = root.querySelector('.mj-body')?.scrollTop || 0;
    place();
    if (!ui.open) root.innerHTML = L.length ? `<button type="button" class="mj-pill" data-mj="show"><i></i>En jeu : ${L.length > 2 ? `${L.length} fiches` : h(L.map(nameOf).join(', '))}</button>` : '';
    else root.innerHTML = `<div class="mj-win" role="dialog" aria-label="Fiches de jeu" style="--mj-n:${Math.max(1, Math.min(3, L.length))}">
      <div class="mj-top">${lead ? btn('die', '', DIE, 'mj-die', 'title="Lancer le dé (0 à 999)" aria-label="Lancer le dé, de 0 à 999"') : ''}${lead && ui.die !== null ? `<output class="mj-res" aria-label="Résultat du dé : ${ui.die}">${ui.die}</output>` : `<h2>${gm.length || !L.length ? 'Maître du jeu' : 'Ma fiche en jeu'}</h2>`}${lead ? btn('pick', '', ui.pick ? 'Fermer la liste' : '+ Personnage') : ''}${btn('hide', '', 'Réduire')}</div>
      ${L.length > 1 ? `<div class="mj-tabs">${L.map(id => btn('tab', id, `${h(nameOf(id))}${P[id].max ? ` <small>${P[id].pv}/${P[id].max}</small>` : ''}`, 'mj-chip', `aria-pressed="${id === ui.cur}"`)).join('')}</div>` : ''}
      <div class="mj-body">${ui.pick ? pickHtml() : ''}<div class="mj-cards">${L.map(cardHtml).join('')}</div>
      ${gm.length > 1 ? sure('endall', '', 'Fin d\'utilisation pour toutes mes fiches', `Confirmer : ${gm.length} fiches disparaissent`, 'mj-end') : ''}</div></div>`;
    const b = root.querySelector('.mj-body'); if (b) b.scrollTop = top;
    if (key) { const f = root.querySelector(`[data-f="${CSS.escape(key)}"]`); if (f) { f.focus({ preventScroll: true }); try { f.setSelectionRange(...sel); } catch {} } }
  }

  // ---------- Gestes ----------
  const askTwice = key => { if (confirmKey === key) { confirmKey = null; clearTimeout(confirmT); return true; }
    confirmKey = key; clearTimeout(confirmT); confirmT = setTimeout(() => { confirmKey = null; render(); }, 5000); render(); return false; };
  const act = async b => {
    const { mj: a, c: id, v, k, n } = b.dataset, s = P[id];
    if (['open', 'panel', 'pick', 'start', 'take', 'die'].includes(a) && !allowed(me)) return;
    if (a === 'open') { if (!P[id]) start(id); ui.open = true; ui.pick = false; ui.cur = id; return render(); }
    if (a === 'panel') { ui.open = ui.pick = true; return render(); }
    if (a === 'show') { ui.open = true; ui.pick = false; if (id) ui.cur = id; return render(); }
    if (a === 'die') return roll();
    if (a === 'hide') { ui.open = false; ui.pick = false; return render(); }
    if (a === 'pick') { ui.pick = !ui.pick; render(); const x = root.querySelector('.mj-body'); if (x && ui.pick) x.scrollTop = 0; return; }
    if (a === 'tab') { ui.cur = id; render(); return root.querySelector('.mj-cur')?.scrollIntoView({ block: 'nearest' }); }
    if (a === 'start') { if (!s) { start(id); ui.cur = id; render(); } return; }
    if (a === 'take') { if (s && askTwice('take:' + id)) { write({ [id]: { gm: me, ms: Date.now() } }); ui.cur = id; render(); } return; }
    if (a === 'endall') { if (askTwice('endall:')) write(Object.fromEntries(asGm().map(x => [x, null]))); return; }
    if (!s || !isGm(id)) return;
    if (a === 'end') { if (askTwice('end:' + id)) write({ [id]: null }); return; }
    if (a === 'amt') { ui.draft[id + ':n'] = String(Math.max(1, (int(ui.draft[id + ':n'], 1, 999) ?? 1) + +v)); return render(); }
    if (a === 'hit') { const x = int(ui.draft[id + ':n'] ?? '1', 1, 999); if (x) hit(id, v, x); return; }
    if (a === 'unshield') return edit(id, { sh: 0 }, 'bouclier', 'Bouclier retiré');
    if (a === 'dest') { const d = Math.min(99, Math.max(0, (s.dest || 0) + +v)); return edit(id, { dest: d }, 'autre', `Points de destin : ${d}`); }
    if (a === 'eff') return edit(id, { eff: { [uid()]: { n, k: v, at: Date.now() } } }, 'autre', `Effet ajouté : ${n}`);
    if (a === 'kind') { ui.kind[id] = ui.kind[id] === 'bon' ? 'mauvais' : 'bon'; return render(); }
    const e = s.eff?.[k], o = s.inv?.[k];
    if (a === 'uneff' && e) return edit(id, { eff: { [k]: null } }, 'autre', `Effet retiré : ${e.n}`);
    if (a === 'tour' && e) return e.t > 1 ? edit(id, { eff: { [k]: { t: e.t - 1 } } }, 'autre', `${e.n} : encore ${e.t - 1} tour${e.t > 2 ? 's' : ''}`) : edit(id, { eff: { [k]: null } }, 'autre', `Effet terminé : ${e.n}`);
    if (a === 'luse') { const x = live && invAll(id)[k]; if (x && await invUse(id, k, -1)) edit(id, { used: { [k]: (P[id]?.used?.[k] || 0) + 1 } }, 'autre', `Objet utilisé : ${x.n}`); return; }
    if (a === 'lback') { const x = live && invAll(id)[k]; if (x && s.used?.[k] && await invUse(id, k, 1)) edit(id, { used: { [k]: Math.max(0, (P[id]?.used?.[k] || 0) - 1) } }, 'autre', `Usage annulé : ${x.n}`); return; }
    if (a === 'use' && o?.q) return edit(id, { inv: { [k]: { q: o.q - 1, u: (o.u || 0) + 1 } } }, 'autre', `Objet consommé : ${o.n}`);
    if (a === 'more' && o) return edit(id, { inv: { [k]: { q: Math.min(999, o.q + 1) } } }, 'autre', `Objet ajouté : ${o.n}`);
    if (a === 'unobj' && o) return edit(id, { inv: { [k]: null } }, 'autre', `Objet retiré : ${o.n}`);
  };
  const submit = f => {
    const id = f.dataset.c, d = k => String(ui.draft[id + ':' + k] ?? '').trim(), clear = (...L) => L.forEach(k => { delete ui.draft[id + ':' + k]; });
    if (f.dataset.mjForm === 'max') { const m = int(d('max'), 1, 999); if (!m) return; clear('max'); return edit(id, { max: m, pv: m }, 'autre', `PDV de départ : ${m}`); }
    if (f.dataset.mjForm === 'eff') { const n = d('eff'); if (!n) return; const t = int(d('tours'), 1, 99); clear('eff', 'tours');
      return edit(id, { eff: { [uid()]: { n, k: ui.kind[id] || 'mauvais', at: Date.now(), ...(t ? { t } : {}) } } }, 'autre', `Effet ajouté : ${n}`); }
    const n = d('inv'); if (!n) return; const q = int(d('q'), 1, 999) ?? 1; clear('inv', 'q');
    edit(id, { inv: { [uid()]: { n, q, at: Date.now() } } }, 'autre', `Objet ajouté : ${n}${q > 1 ? ' × ' + q : ''}`);
  };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-mj]'); if (b && !b.disabled) act(b); });
  root.addEventListener('submit', e => { e.preventDefault(); submit(e.target); });
  root.addEventListener('input', e => { if (e.target.dataset.f) ui.draft[e.target.dataset.f] = e.target.value; });
  root.addEventListener('toggle', e => { const id = e.target.dataset.mjBase; if (id) ui.base[id] = e.target.open; }, true);
  root.addEventListener('pointerdown', () => { down = true; });
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if (!down) return; down = false; setTimeout(() => { if (late) render(); }, 0); }, true));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.open) { ui.open = ui.pick = false; render(); } });
  addEventListener('resize', place);
  new MutationObserver(fillSlots).observe(document.getElementById('view'), { childList: true, subtree: true });

  window.RP_JEU = { refresh };   // appelé par les fiches de personnage quand une fiche arrive, change ou s'affiche
  return { apply: d => { const j = stable(d || {}); if (j === sig) return; sig = j; P = d || {}; render(); }, state: () => P, allowed,
    setRights: d => { Object.keys(RIGHTS).forEach(k => delete RIGHTS[k]); Object.assign(RIGHTS, d); if (!allowed(me)) ui.pick = false; render(); } };
})();
