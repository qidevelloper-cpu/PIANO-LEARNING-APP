{
const $ = s => document.querySelector(s), D = Donnees, M = Musique;
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const VUES = ['jour', 'chants', 'cercle', 'metronome', 'parcours'];
const E = { vue: 'jour', filtre: 'tous', cherche: '', ouvert: null, demi: 0, instr: 'Ut', chrono: null, annuler: null, but: null, objectif: null, doigt: 0, ecouteDoigts: false, sem: null, page: '' };
// Série de questions lancée depuis un objectif : notes à lire ou oreille.
const Q = { type: '', i: 0, sur: 10, bons: 0, q: null, rep: null, touches: [] };
const C = { boucle: true, onglet: 'accords', ton: 0, base: 0, prog: 0, sept: false, pos: 0, i: 0, change: '0', son: true, jeu: 'tenu', actif: false, gamme: 'pentaM', doigts: 'notes', g4: false, ga: '', gk: 0, gi: {}, n: -1, ecoute: null, bon: 0, total: 0 };
const K = { mode: 'accueil', fam: null, file: [], i: 0, x: null, choix: [], verdict: null, sansNoms: false, bons: 0, a: 0, serie: false };
const A = Accords, X = { pc: 0, q: 'M', k: 0, basse: '', file: null, i: 0, x: null, touches: [], verdict: null, indice: false, bons: 0, retour: null, page: 'accueil', app: null };
const T = { racine: 0, q: '', liste: [], mode: '', ton: 0, mineur: false, pas: 0, repos: null };
const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const seg = (a, liste, cur, nom) => `<div class="seg" role="group" aria-label="${nom}">${liste.map(([v, t]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
const options = (liste, cur) => liste.map(([v, t]) => `<option value="${h(v)}"${String(v) === String(cur) ? ' selected' : ''}>${h(t)}</option>`).join('');
const dateCourte = s => D.dateDe(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
function quand(s) { const n = D.ecart(D.jour(), s); return n < 0 ? `à revoir depuis ${-n} jour${n < -1 ? 's' : ''}` : n === 0 ? "à revoir aujourd'hui" : n === 1 ? 'à revoir demain' : n < 14 ? `à revoir dans ${n} jours` : 'à revoir le ' + dateCourte(s); }

/* Lecture à voix haute : un bouton lit le texte marqué data-texte et surligne la phrase */
const LU = { cle: null, zone: null, i: -1 };
const ICONE_VOIX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/></svg>';
const bVoix = (cle, nom) => Voix.dispo ? `<button class="hp${LU.cle === cle ? ' on' : ''}" data-a="dire" data-v="${cle}" aria-label="Écouter : ${h(nom)}">${ICONE_VOIX}</button>` : '';
// Un texte et son bouton, côte à côte.
const avecVoix = (cle, nom, html) => `<div class="av"><div data-texte="${cle}">${html}</div>${bVoix(cle, nom)}</div>`;
// Coupe la zone en phrases. Chaque phrase garde ses morceaux de texte, pour les surligner ensemble.
function couperZone(z) {
  if (z.phrases) return z.phrases; z.phrases = [];
  const blocs = z.matches('p,li') ? [z] : [...z.querySelectorAll('p,li,h2,h3')].filter(e => !e.parentElement.closest('p,li') && !e.closest('.muet,button,label'));
  for (const bl of blocs.length ? blocs : [z]) {
    const w = document.createTreeWalker(bl, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.muet,button,label,svg') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }), noeuds = []; while (w.nextNode()) noeuds.push(w.currentNode);
    let bas = 0; const l = Voix.decouper(noeuds.map(n => n.data).join('')).map(t => { const p = { t, de: bas, a: bas + t.length, els: [] }; bas = p.a; return p; }); bas = 0;
    for (const n of noeuds) { const de = bas, t = n.data, f = document.createDocumentFragment(); bas += t.length;
      for (const p of l) { const x = Math.max(p.de, de), y = Math.min(p.a, bas); if (x >= y) continue; const sp = document.createElement('span'); sp.textContent = t.slice(x - de, y - de); p.els.push(sp); f.append(sp); }
      n.replaceWith(f); }
    z.phrases.push(...l.filter(p => /[\p{L}\d]/u.test(p.t)));
  }
  return z.phrases;
}
const zoneLue = () => LU.cle && document.querySelector(`[data-texte="${CSS.escape(LU.cle)}"]`);
function majLecteur() {
  const e = Voix.etat, b = $('#lecteur'), actif = e.joue || !!e.erreur; if (!actif) LU.cle = null;
  document.querySelectorAll('.hp').forEach(x => x.classList.toggle('on', x.dataset.v === LU.cle)); document.querySelectorAll('.lu-ici').forEach(x => x.classList.remove('lu-ici'));
  b.hidden = !actif; document.body.classList.toggle('lit', actif); if (!actif) { LU.i = -1; return; }
  if (e.erreur) { b.innerHTML = `<div class="l e" style="flex-wrap:nowrap"><p role="alert">${e.erreur}</p><button class="b v" data-a="vfin">Fermer</button></div>`; return; }
  const z = zoneLue(), p = z && couperZone(z)[e.i]; p?.els.forEach(x => x.classList.add('lu-ici')); if (p && LU.i !== e.i) p.els[0]?.scrollIntoView({ block: 'center' }); LU.i = e.i;
  const ic = (d, plein) => `<svg viewBox="0 0 24 24" aria-hidden="true"${plein ? ' class="plein"' : ''}><path d="${d}"/></svg>`;
  b.innerHTML = `<div class="l e"><b>Phrase ${e.i + 1} sur ${e.total}</b><button class="fin" data-a="vfin">Fermer</button></div><div class="pb"><i style="width:${100 * (e.i + 1) / e.total}%"></i></div><div class="cde"><button data-a="vpas" data-v="-1" aria-label="Phrase d'avant">${ic('M17 5v14L8 12zM5 5v14', 1)}</button><button class="p" data-a="vpause" aria-label="${e.pause ? 'Reprendre' : 'Pause'}">${e.pause ? ic('M8 5v14l11-7z', 1) : ic('M8 5v14M16 5v14')}</button><button data-a="vpas" data-v="1" aria-label="Phrase d'après">${ic('M7 5v14l9-7zM19 5v14', 1)}</button>${Voix.VITESSES.map(v => `<button class="vit" data-a="vdebit" data-v="${v}" aria-pressed="${e.vitesse === v}" aria-label="Vitesse ${String(v).replace('.', ',')}">${String(v).replace('.', ',')}×</button>`).join('')}</div>`;
}
Voix.suivre(majLecteur);
// Après chaque dessin : la lecture continue si le texte est encore là, sinon elle s'arrête.
function garderLecture() { if (!LU.cle) return; const z = zoneLue(); if (!z || couperZone(z).length !== Voix.etat.total) Voix.arreter(); else majLecteur(); }
// Lecture automatique d'une explication, après le son de l'accord.
function direSeul(cle) { if (!Voix.dispo || !D.reglages().voix) return; setTimeout(() => { if (!LU.cle && document.querySelector(`[data-texte="${CSS.escape(cle)}"]`)) ACTIONS.dire(cle); }, 2200); }
const caseVoix = () => Voix.dispo ? `<div class="carte"><label class="choix"><input type="checkbox" data-c="voix" id="r-voix"${D.reglages().voix ? ' checked' : ''}><span>Lire les corrections et les consignes tout seul</span></label><p class="petit doux">Pratique quand tes mains sont sur le piano. C'est la voix de ton téléphone.</p></div>` : '';

/* Séance du jour */
/* Texte enrichi : **gras**, listes « - », encadré « > À retenir ». Tout est échappé avant. */
function riche(s) {
  const gras = t => h(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return String(s || '').split(/\n{2,}/).map(bloc => {
    const l = bloc.split('\n');
    if (l.every(x => x.startsWith('- '))) return `<ul class="riche">${l.map(x => `<li>${gras(x.slice(2))}</li>`).join('')}</ul>`;
    if (l.every(x => x.startsWith('> '))) return `<p class="retenir">${gras(l.map(x => x.slice(2)).join(' '))}</p>`;
    return l.map(x => x.startsWith('- ') ? `<ul class="riche"><li>${gras(x.slice(2))}</li></ul>` : x.startsWith('> ') ? `<p class="retenir">${gras(x.slice(2))}</p>` : `<p>${gras(x)}</p>`).join('');
  }).join('');
}

/* Séance : blocs conseillés ou blocs choisis par l'élève */
function blocsSeance() {
  const r = D.reglages();
  return r.blocs.length ? r.blocs.map(b => ({ ...(Programme.blocs.find(x => x.id === b.id) || {}), ...b })) : Programme.blocs.map(b => ({ ...b, min: Math.round(b.part * r.duree / 60) }));
}
const minutes = b => b.min;
const garderBlocs = l => D.ecrire('reglages', { ...D.reglages(), blocs: l.map(({ id, t, min, note }) => ({ id, t, min, note: note || '' })) });
function vueMaSeance() {
  const l = blocsSeance(), perso = D.reglages().blocs.length, total = l.reduce((s, b) => s + b.min, 0);
  return `<h2>Ma séance</h2><div class="carte">${l.map((b, i) => `<div class="ligneb"><label class="champ" style="margin:0">Bloc ${i + 1}<input data-sb="t" data-i="${i}" id="sb-t-${i}" maxlength="40" value="${h(b.t)}"></label><label class="champ" style="margin:0">Min<input data-sb="min" data-i="${i}" id="sb-m-${i}" type="number" inputmode="numeric" min="1" max="240" value="${b.min}"></label><div class="l" style="gap:4px;align-self:end">${i ? `<button class="b c r" style="background:var(--clair)" data-a="sbmonter" data-v="${i}" aria-label="Monter ${h(b.t)}">↑</button>` : ''}<button class="b c r" style="background:var(--clair)" data-a="sboter" data-v="${i}" aria-label="Retirer ${h(b.t)}">×</button></div></div>`).join('')}
  <p style="margin-top:12px"><b>Total : ${total} min.</b></p><div class="l" style="margin-top:10px">${l.length < 9 ? '<button class="b" data-a="sbajout">Ajouter un bloc</button>' : ''}${perso ? '<button class="b c" style="background:var(--clair)" data-a="sbdefaut">Séance conseillée</button>' : ''}</div><p class="aide doux">Change un nom ou une durée : la séance du jour suit.</p></div>`;
}

/* Journal : activités notées à la main */
const dateLongue = s => D.dateDe(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
function carteActivite(a) {
  const c = a.chant && D.lire(a.chant);
  return `<button class="act" data-a="activite" data-v="${a.id}"><span><b>${h(a.type)}</b>${a.min ? `<span class="duree">${a.min} min</span>` : ''}</span><span class="petit">${h(dateLongue(a.date))}${c && !c.supprime ? ' · ' + h(c.titre) : ''}</span>${a.note ? `<span class="petit doux">${h(a.note)}</span>` : ''}</button>`;
}
function formActivite(id) {
  const a = id ? D.lire(id) : { date: D.jour(), type: 'Répétition', min: 30, note: '', chant: '' };
  ouvrirBoite(`<form id="factivite" data-v="${id || ''}"><h2 style="margin-top:0">${id ? 'Modifier l’activité' : 'Noter une activité'}</h2>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="champ">Date<input type="date" id="a-date" required value="${a.date}"></label><label class="champ">Minutes<input type="number" id="a-min" inputmode="numeric" min="0" max="600" value="${a.min}"></label></div>
  <label class="champ">Ce que j'ai fait<select id="a-type">${options(D.ACTIVITES.map(x => [x, x]), a.type)}</select></label>
  <label class="champ">Chant ou morceau<select id="a-chant">${options([['', 'Aucun'], ...D.chants().map(c => [c.id, c.titre])], a.chant)}</select></label>
  <label class="champ">Note<textarea id="a-note" rows="3" maxlength="500" placeholder="Joué au culte de 9 h, bien tenu le tempo">${h(a.note)}</textarea></label>
  <div class="l" style="margin-top:14px"><button class="b" type="submit">Enregistrer</button>${id ? '<button class="b c" type="button" style="border:2px solid var(--noir)" data-a="actoter">Supprimer</button>' : ''}<button class="b c" type="button" data-a="fermer">Annuler</button></div></form>`);
}

/* Cours tirés des livres (dépôt privé) */
const CO = { lecon: null, exo: null };
const LIEN_PRIVE = 'https://github.com/qidevelloper-cpu/PIANO-LEARNING/blob/main/prive/Mes-donnees-privees.txt';
const toutesLecons = () => D.cours().flatMap(l => l.lecons.map(x => ({ ...x, livre: l })));
// Suites à travailler pour chaque cours. Un cours absent d'ici n'a pas de suite d'accords.
const SUITES_COURS = { c1: ['base', 'quintes'], c2: ['base', 'louange', 'ballade'], c3: ['base', 'louange'], c5: ['parents', 'louange'], c6: ['gospel', 'jazz'], c7: ['augmente', 'passage', 'second'], c8: ['triton', 'chroma', 'bartok'], c9: ['jazz', 'six', 'long', 'mineur'], c10: ['blues', 'amen'], c11: ['tour', 'adoration'], c13: ['base'], ca: ['quintes'], a2: ['base', 'ballade'], p2: ['jazz', 'neuf'], g5: ['base'], g10: ['base', 'amen', 'louange'] };
const TONS_ETUDE = [0, 1, 11, 2, 10, 3, 9, 4, 8, 5, 7, 6]; // Les tons les plus joués au culte d'abord.
const prog = id => M.PROGRESSIONS.findIndex(p => p.id === id), cleX = (id, t) => `x-${id}-${t}`, tonsFaits = id => TONS_ETUDE.filter(t => D.essais()[cleX(id, t)]?.n).length;
function exercicesCours(lecon) {
  const l = SUITES_COURS[lecon]; if (!l) return '';
  return `<div class="carte" style="margin-top:12px;background:var(--citron)"><h2 style="margin:0;font-size:24px">Fais les exercices de ce cours</h2><p style="margin-top:4px;font-weight:650">Avec le cercle, la gamme et les accords</p>${l.map(id => { const p = M.PROGRESSIONS[prog(id)], n = tonsFaits(id); return `<div class="bt" style="margin-top:8px;padding:12px"><div class="l e" style="flex-wrap:nowrap"><div><b style="font-size:19px;font-weight:850">${p.n}</b><br><span>${p.u}, ${n} sur 12 tons</span></div><button class="b" data-a="xouvrir" data-v="${id}" aria-label="Jouer ${p.n}">Jouer</button></div><div style="display:flex;margin-top:9px">${jauge(Math.round(100 * n / 12), p.n)}</div></div>`; }).join('')}</div>`;
}
const enSuite = () => C.onglet === 'accords' || (C.onglet === 'cours' && !!CO.exo);
const BLEU = '#8FD3FF', FONCTIONS = { 0: '#D3FF3D', 3: '#FF9F45', 4: '#FF8CC3', 1: '#B983FF', 2: '#B983FF', 5: '#B983FF' };
// Degré écrit en chiffres romains : minuscules pour les accords mineurs.
function chiffreSuite(i) {
  const [d, q0, alt = 0] = progression().a[i], q = suiteDe(C.ton)[i].q, t = M.QUALITES[q].i, x = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][d];
  return (alt > 0 ? '♯' : alt < 0 ? '♭' : '') + (t.includes(3) ? x.toLowerCase() : x) + (t.includes(3) && t.includes(6) ? (q === 'm7b5' ? 'ø' : '°') : t.includes(4) && t.includes(8) ? '+' : t.length === 5 ? '9' : t.length === 4 && q0 !== undefined ? '7' : '');
}
const couleurSuite = i => { const [d, , alt] = progression().a[i]; return alt ? BLEU : FONCTIONS[d] || BLEU; };
const notesCommunes = (a, b) => a.notes.filter(n => b.notes.some(m => m.pc === n.pc)).map(n => n.nom);
function lien(a, b) { const l = notesCommunes(a, b); return a.nom === b.nom ? '' : l.length ? `De ${a.nom} à ${b.nom}, <b>${l.join(' et ')} ${l.length > 1 ? 'restent' : 'reste'} en place</b>.` : `De ${a.nom} à ${b.nom}, aucune note commune : va à la touche la plus proche.`; }
// Cercle coloré : roles et mineurs associent une case à [couleur, petit texte, couleur du texte, nom].
function cercleRoles(roles, mineurs, centre, sous, action) {
  const pt = (r, a) => [172 + r * Math.sin(a), 172 - r * Math.cos(a)].map(v => +v.toFixed(1)), part = (i, r1, r2) => { const a = (i - .5) * Math.PI / 6, b = (i + .5) * Math.PI / 6; return `M${pt(r1, a)}A${r1} ${r1} 0 0 1 ${pt(r1, b)}L${pt(r2, b)}A${r2} ${r2} 0 0 0 ${pt(r2, a)}Z`; };
  return `<svg class="cercle roles" viewBox="0 0 344 344" role="group" aria-label="Cercle des quintes : ${h(centre)}">${M.TONS.map(t => {
    const a = t.i * Math.PI / 6, [x, y] = pt(138, a), [u, v] = pt(88, a), r = roles[t.i], q = mineurs[t.i], enc = r?.[2] || '#141216';
    return `<g${r?.[4] !== undefined ? ` role="button" tabindex="0" data-a="${action}" data-v="${r[4]}" aria-label="${h(r[3] || t.nom)}, ${h(r[1])}"` : ''}><path d="${part(t.i, 168, 112)}" fill="${r ? r[0] : '#fff'}" stroke="#141216" stroke-width="2.500"/><text x="${x}" y="${r ? y - 5 : y}" font-size="${(r?.[3] || '').length > 4 ? 15 : 21}" font-weight="850" fill="${enc}">${h(r?.[3] || t.nom)}</text>${r ? `<text x="${x}" y="${y + 14}" font-size="${r[1].length > 7 ? 11 : 12.5}" font-weight="800" fill="${enc}">${h(r[1])}</text>` : ''}</g><path d="${part(t.i, 112, 62)}" fill="${q ? q[0] : '#EFE3FF'}" stroke="#141216" stroke-width="2.500"/><text x="${u}" y="${q ? v - 5 : v}" font-size="13" font-weight="700" fill="#141216">${M.degre(t, 5).nom}m</text>${q ? `<text x="${u}" y="${v + 10}" font-size="12.500" font-weight="800" fill="#141216">${h(q[1])}</text>` : ''}`; }).join('')}<circle cx="172" cy="172" r="60" fill="#141216"/><text x="172" y="162" font-size="27" font-weight="900" fill="#fff">${h(centre)}</text><text x="172" y="188" font-size="12.500" font-weight="650" fill="#D3FF3D">${h(sous)}</text></svg>`;
}
const gammeSuite = () => { const p = progression(); return p.id === 'blues' ? 'blues' : p.id === 'mineur' ? 'mineureH' : 'majeure'; };
const titreSuite = () => `${progression().n.replace(' mineur', '')} en ${M.TONS[C.ton].nom}${progression().id === 'mineur' ? ' mineur' : ''}`;
// Exercice d'un cours : la même suite, vue sur le cercle, dans la gamme ou avec ses accords.
function zoneExo() {
  const l = jeuSuite(C.ton), n = l.length, i = Math.min(C.i, n - 1), x = l[i], suiv = l[(i + 1) % n], ton = M.TONS[C.ton], place = a => a.notes[0].pc * 7 % 12, uniques = l.filter((y, k) => l.findIndex(z => z.a.nom === y.a.nom) === k), ici = Metro.etat.joue && C.actif;
  const puces = `<div class="pas-x${l.some(y => y.a.nom.length > 5) ? n === 4 ? ' large quatre-x' : ' large' : n > 4 ? ' long' : ''}">${l.map((y, k) => `<button data-a="xacc" data-v="${k}" aria-current="${k === i}" aria-label="${h(y.a.nom)}, ${chiffreSuite(k)}">${h(y.a.nom)}<small>${chiffreSuite(k)}</small></button>`).join('')}</div>`;
  // Tous les accords, dans l'ordre de la suite. Celui qui joue est encadré.
  const lignes = l.map((y, k) => `<div class="carte ligne-x${k === i ? ' ici' : ''}"><div><b${y.a.nom.length > 5 ? ' style="font-size:17px"' : ''}>${h(y.a.nom)}</b><i style="background:${couleurSuite(k)}">${chiffreSuite(k)}</i></div>${clavierNomme(M.position(y.a, y.k), couleurSuite(k), y.a.notes[0].pc, y.a.notes.length > 3 ? 8 : 7)}<button class="b r" data-a="xacc" data-v="${k}" aria-label="Écouter ${h(y.a.nom)}, accord ${k + 1}">♪</button></div>`).join('');
  if (CO.exo.vue === 'cercle') {
    const roles = {}; uniques.forEach(y => { const ks = l.map((z, k) => z.a.nom === y.a.nom ? k : -1).filter(k => k >= 0), actuel = y.a.nom === x.a.nom, c = couleurSuite(ks[0]); roles[place(y.a)] = [actuel ? '#141216' : c, `${ks.length > 3 ? '' : ks.map(k => k + 1).join(', ') + ' : '}${chiffreSuite(ks[0])}`, actuel ? c : '#141216', y.a.nom.length > 5 ? y.a.r?.nom || y.a.notes[0].nom : y.a.nom, ks[0]]; });
    const gauche = place(x.a) === (place(suiv.a) + 1) % 12, meme = x.a.nom === suiv.a.nom;
    return puces + `<div style="margin:12px 0">${cercleRoles(roles, {}, ton.nom, 'suis 1, 2, 3', 'xacc')}</div>${lignes}<div class="carte" style="margin-top:8px"><h3 style="font-size:22px">${h(x.a.nom)}, accord ${chiffreSuite(i)}</h3>${ici ? '' : avecVoix('x-txt', 'cette explication', `<p>${meme ? 'Le même accord continue.' : i === n - 1 ? 'Fin de la suite. Recommence sans arrêt.' : gauche ? `Il pousse vers <b>${h(suiv.a.nom)}</b>, son voisin de gauche sur le cercle.` : `Ensuite vient <b>${h(suiv.a.nom)}</b>.`} ${meme ? '' : lien(x.a, suiv.a)}</p>`)}</div>`;
  }
  if (CO.exo.vue === 'gamme') {
    const id = gammeSuite(), g = M.gamme(ton, id), forts = new Set(x.a.notes.map(m => m.pc)), dehors = x.a.notes.filter(m => !g.some(z => z.midi % 12 === m.pc)).map(m => m.nom), pe = M.gamme(ton, id === 'majeure' ? 'pentaM' : 'pentam');
    return puces + `<div class="carte" style="margin-top:12px"><div class="l e" style="flex-wrap:nowrap"><h3 style="font-size:20px">Gamme de ${ton.nom}, ${M.GAMMES[id].n.replace(/^./, c => c.toLowerCase())}</h3><button class="b" data-a="xgamme" data-v="${id}">Écouter</button></div>${clavierNomme(g, m => forts.has(m % 12) ? couleurSuite(i) : '#E4D2FF', ton.pc, 8, true)}${avecVoix('x-gam', 'cette explication', `<p><b>Sur ${h(x.a.nom)}, appuie-toi sur ${x.a.notes.map(m => h(m.nom)).join(', ')}.</b> Les autres notes de la gamme servent de passage.</p>${dehors.length ? `<p>${dehors.join(' et ')} ${dehors.length > 1 ? 'ne sont pas' : 'n’est pas'} dans la gamme : c’est la couleur de cet accord.</p>` : ''}`)}</div><div class="carte"><h3>À essayer sur cette suite</h3><p style="margin-top:4px">Pentatonique de ${ton.nom}${id === 'majeure' ? '' : ' mineure'} : <b>${pe.slice(0, 5).map(m => m.nom).join(', ')}</b>. Joue 3 notes par accord, main droite.</p><button class="b c" style="margin-top:10px" data-a="xgamme" data-v="${id === 'majeure' ? 'pentaM' : 'pentam'}">Écouter la pentatonique</button></div>`;
  }
  return `${seg('pos', [[0, 'Fondam.'], [1, '1er renv.'], [2, '2e renv.'], ['doux', 'Doux']], C.pos, 'Position')}<div style="height:8px"></div>${puces}${lignes}<div class="carte">${avecVoix('x-ast', 'l’astuce', `<p><b>Astuce.</b> ${uniques.slice(0, 4).map((y, k, t) => t[k + 1] ? lien(y.a, t[k + 1].a) : '').join(' ')}</p>`)}</div>`;
}
function vueExoCours() {
  const id = CO.exo.id, fait = !!D.essais()[cleX(id, C.ton)]?.n, joue = Metro.etat.joue && C.actif;
  return `<div class="l e"><button class="b c" data-a="xquitter">Retour au cours</button><b>${tonsFaits(id)} sur 12 tons</b></div><h1 style="font-size:30px;margin-top:16px;overflow-wrap:anywhere">${titreSuite()}</h1>
  <div style="display:flex;margin:12px 0">${jauge(Math.round(100 * tonsFaits(id) / 12), 'Tons réussis')}</div>${seg('xvue', [['cercle', 'Cercle'], ['gamme', 'Gamme'], ['accords', 'Accords']], CO.exo.vue, 'Voir')}<div id="jeu" style="margin-top:10px">${zoneExo()}</div>
  <div class="deux"><button class="b" data-a="jouer">${joue ? 'Arrêter le clic' : 'Jouer avec le clic'}</button><button class="b c" data-a="xencore">Pas encore</button></div>
  <label class="champ">Choisir le ton<select id="x-ton">${options(TONS_ETUDE.map(t => [t, M.TONS[t].nom + (D.essais()[cleX(id, t)]?.n ? ', réussi' : '')]), C.ton)}</select></label><div class="x-place"></div>${lecteurExo(fait)}`;
}
// Commandes toujours sous le pouce, même quand la page suit les accords.
const lecteurExo = fait => `<div class="x-lecteur"><div class="m-tete2"><p><b>${titreSuite()}</b><span id="x-dit">${texteBoucle()}</span></p><button data-a="bpm" data-v="-4" aria-label="Plus lent">−</button><p class="m-val"><b id="bpm2">${Metro.r.bpm}</b><span>vitesse</span></p><button data-a="bpm" data-v="4" aria-label="Plus vite">+</button></div><div class="m-bt"><button class="b v" id="g-tout" data-a="gtout">${texteLecture('tout')}</button><button data-a="xboucle" aria-pressed="${C.boucle}">En boucle</button><button data-a="xreussi" class="x-ok">${fait ? 'Encore réussi' : 'Réussi'}<small>ton suivant</small></button></div></div>`;
const texteBoucle = () => lecture?.tour ? `Tour ${lecture.tour}` : C.boucle ? 'La suite tourne en boucle' : 'La suite joue une fois';
const commandesSuite = joue => `<div class="deux"><button class="b" id="g-tout" data-a="gtout">${texteLecture('tout')}</button><button class="b v" data-a="jouer">${joue ? 'Arrêter le clic' : 'Jouer avec le clic'}</button></div><div class="tempo"><button class="b c" data-a="bpm" data-v="-4" aria-label="Plus lent">−</button><p><b id="bpm2">${Metro.r.bpm}</b> par minute</p><button class="b c" data-a="bpm" data-v="4" aria-label="Plus vite">+</button></div>`;
function vueCours() {
  const livres = D.cours(), ac = D.acquis();
  if (!livres.length) return `<div class="carte" style="margin-top:14px"><h3>Tes cours sont dans ton dépôt privé</h3><p style="margin:8px 0 12px">Ils viennent de tes livres. Ils ne sont pas dans la version publique de l'appli.</p><ol class="regle"><li>Télécharge <b>Mes-donnees-privees.txt</b> depuis ton dépôt privé.</li><li>Touche <b>Restaurer</b>, puis choisis le fichier.</li></ol><div class="l" style="margin-top:12px"><a class="b v" href="${LIEN_PRIVE}" target="_blank" rel="noopener noreferrer">Ouvrir le fichier</a><button class="b" data-a="importer">Restaurer</button></div></div>`;
  const L = toutesLecons(), x = L.find(y => y.id === CO.lecon);
  if (x && CO.exo) return vueExoCours();
  if (x) {
    const i = L.indexOf(x), fams = x.livre.id === 'cycle' && x.ch ? Cahier.F.filter(f => f.ch === x.ch) : [], lu = ac['lu-' + x.id];
    return `<button class="b c" style="margin-top:14px" data-a="coursliste">Tous les cours</button><article class="carte cours" style="margin-top:12px"><p class="petit doux">${h(x.livre.t)}${x.p ? `, page ${x.p}` : ''}</p><div class="l e" style="flex-wrap:nowrap;margin:4px 0 12px"><h2 style="margin:0;font-size:26px">${h(x.t)}</h2>${bVoix('cours-' + x.id, x.t)}</div>${Explications.COURS[x.id] ? `<div class="carte" style="background:#8FD3FF;margin-bottom:12px"><h3>Comme à 10 ans</h3><p>${h(Explications.COURS[x.id])}</p></div>` : ''}<div data-texte="cours-${x.id}">${riche(x.x)}</div>
    <label class="choix" style="margin-top:14px"><input type="checkbox" data-c="acquis" data-v="lu-${x.id}" id="lu-${x.id}"${lu ? ' checked' : ''}>J'ai lu et compris</label>
    </article>${Buts.pourCours(x.id)}${exercicesCours(x.id)}${fams.length ? `<div class="carte" style="margin-top:10px"><h3>Questions du cahier sur ce cours</h3><div class="l" style="margin-top:10px">${fams.map(f => `<button class="b c" data-a="coursexo" data-v="${f.id}">${h(f.t)}</button>`).join('')}</div></div>` : ''}
    <div class="l e" style="margin-top:12px">${i ? `<button class="b c" data-a="lecon" data-v="${L[i - 1].id}">Précédent</button>` : '<span></span>'}${i < L.length - 1 ? `<button class="b" data-a="lecon" data-v="${L[i + 1].id}">Suivant : ${h(L[i + 1].t)}</button>` : ''}</div>`;
  }
  const n = L.filter(y => ac['lu-' + y.id]).length, suite = L.find(y => !ac['lu-' + y.id]);
  return `<div class="carte" style="margin-top:14px"><div class="nombre">${n} <span style="font-size:20px;font-weight:650">sur ${L.length} cours lus</span></div><div class="barre"><i style="width:${100 * n / L.length}%"></i></div>${suite ? `<button class="b" style="width:100%;min-height:56px;margin-top:14px;font-size:17px" data-a="lecon" data-v="${suite.id}">Cours suivant : ${h(suite.t)}</button>` : '<p style="margin-top:10px"><b>Tous les cours sont lus.</b></p>'}</div>
  ${livres.map(l => `<h2>${h(l.t)}</h2><p class="petit doux" style="margin:-6px 0 6px">${h(l.a)}</p>${l.lecons.map(y => `<button class="chant lec" data-a="lecon" data-v="${y.id}"><span class="${ac['lu-' + y.id] ? 'lu' : 'pas'}" aria-hidden="true">${ac['lu-' + y.id] ? '✓' : ''}</span><span><b>${h(y.t)}</b>${y.p ? `<span class="petit doux">Page ${y.p}</span>` : ''}</span></button>`).join('')}`).join('')}
  <p class="petit" style="margin-top:16px">Cours réécrits pour toi d'après tes livres. Le livre reste la référence : chaque cours donne sa page.</p>`;
}
function contenuBloc(b) {
  const r = D.reglages(), s = Programme.semestres[r.semestre], sem = r.semestre === 0 ? Programme.semaines[r.semaine] : null;
  // Rend du HTML : le nom à travailler en gras, la consigne dessous.
  const ligne = (fort, doux) => `<b class="quoi">${h(fort)}</b>${doux ? `<span class="consigne">${h(doux)}</span>` : ''}`;
  if (b.id === 'theorie') { const L = toutesLecons(), x = L.find(y => !D.acquis()['lu-' + y.id]); return ligne(sem ? sem[0] : s.buts.filter(y => y[0] === 'Théorie').map(y => y[1]).join('. '), x ? `Cours : ${x.t}. Puis cahier et accords.` : '5 min de cahier, 5 min d’accords'); }
  if (b.id === 'chants') { const c = D.aRevoir()[0]; if (c) return ligne(c.titre, 'À revoir aujourd’hui');
    const o = D.chants().filter(x => x.type !== 'Classique' && x.type !== 'Exercice').map(x => [x, Methode.prochain(x.parties, D.jour())]).find(x => x[1] >= 0); return o ? ligne(o[0].titre, `Passage ${o[1] + 1} : ${Methode.MARCHES[o[0].parties[o[1]].e].toLowerCase()}`) : ligne(sem ? sem[1] : s.t); }
  if (b.id === 'style') { const g = Methode.gesteDuJour(D.gestes(), r.semestre); return g ? ligne(s.style, `D’abord 3 min de geste : ${g.t.toLowerCase()}`) : ligne(s.style); }
  if (b.id === 'classique') return ligne(s.classique);
  if (b.id === 'oreille') return ligne('Majeur, mineur ou septième ?', 'Écoute, puis réponds');
  return b.note ? ligne(b.note) : '';
}
function vueJour() {
  if (E.page === 'doigts') return Main.vue(); if (E.page !== 'seance') return Aide.vue();
  const j = D.jour(), a = D.auJournal(j), d = new Date(), lundi = D.plus(j, -((d.getDay() + 6) % 7)), revoir = D.aRevoir(j), col = ['--citron', '--clair', '--violet', '--orange', '--rose'];
  const total = D.totalMinutes(), B = blocsSeance(), duree = B.reduce((s, b) => s + b.min, 0);
  return `<button class="b c" style="margin-bottom:14px" data-a="apage" data-v="">Accueil</button><h1>${duree === 60 ? 'Ton heure' : duree === 120 ? 'Tes 2 heures' : `Tes ${duree} minutes`}<br>de piano <span class="main" style="color:var(--violet)">du jour</span></h1>${carteCulte()}
  <div style="margin-top:18px">${B.map((b, i) => { const ok = a.fait.includes(b.id), c = E.chrono?.id === b.id;
    return `<div class="bloc${ok ? ' ok' : ''}" style="background:var(${col[i % 5]})"><input type="checkbox" data-c="bloc" data-v="${b.id}" id="bloc-${b.id}"${ok ? ' checked' : ''} aria-label="${h(b.t)} terminé">
    <div><button data-a="aller" data-v="${b.id}" style="background:none;padding:0;text-align:start;min-height:46px"><h3>${h(b.t)}</h3><span class="desc">${contenuBloc(b)}</span></button></div>
    <button class="b" data-a="chrono" data-v="${b.id}" id="chrono-${b.id}" aria-label="${c ? 'Arrêter le minuteur' : 'Lancer ' + minutes(b) + ' minutes de ' + h(b.t)}">${c ? resteChrono() : minutes(b) + ' min'}</button></div>`; }).join('')}</div>
  <p class="main" style="font-size:23px;margin-top:16px;line-height:1.15">${B.every(b => a.fait.includes(b.id)) ? 'Séance finie. Bravo.' : 'Pas le temps ? <span style="color:var(--citron)">Un seul chant suffit.</span>'}</p>
  <button class="lienc" style="color:#fff;margin-top:14px" data-a="versregle"><b>Règle de la semaine :</b> ${regleSemaine()[0].toLowerCase()}. ${regleSemaine()[1]}</button>
  <h2>À revoir aujourd'hui</h2>${revoir.length ? revoir.slice(0, 5).map(carteChant).join('') : `<p>${D.chants().length ? 'Rien à revoir. Avance sur un nouveau chant.' : 'Ajoute tes premiers chants. L’appli te dira quand les revoir.'}</p><button class="b v" style="margin-top:12px" data-a="${D.chants().length ? 'vue' : 'nouveau'}" data-v="chants">${D.chants().length ? 'Voir ma liste' : 'Ajouter un chant'}</button>`}
  ${Trucs.carteJour()}
  <h2>Cette semaine</h2><div class="jours">${JOURS.map((n, i) => { const x = D.plus(lundi, i), m = D.minutesDu(x); return `<span class="${m ? 'fait' : ''}${x === j ? ' auj' : ''}" aria-label="${dateCourte(x)} : ${m} minutes"><small>${n}</small><b>${m || '–'}</b></span>`; }).join('')}</div>
  <p style="margin-top:10px">Total joué : <b>${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')}</b></p>
  <h2>Mon journal</h2><p class="doux-clair" style="margin:-4px 0 10px">Note ce que tu fais hors de l'appli : culte, répétition, cours…</p><button class="b v" data-a="activite">Noter une activité</button>${D.activites().slice(0, 6).map(carteActivite).join('')}${D.activites().length > 6 ? `<p class="petit" style="margin-top:8px">${D.activites().length - 6} autres dans ta sauvegarde.</p>` : ''}${SIGNATURE}`;
}
const resteChrono = () => { const s = Math.max(0, Math.round((E.chrono.fin - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
setInterval(() => {
  if (!E.chrono) return;
  if (Date.now() >= E.chrono.fin) { const { id } = E.chrono, b = blocsSeance().find(x => x.id === id); if (!b) { E.chrono = null; return; } E.chrono = null; D.noter(id, minutes(b), true); [72, 76, 79].forEach((n, i) => Metro.note(n, Metro.maintenant + .05 + i * .22, 1.4, .3)); dire(b.t + ' : terminé'); if (E.vue === 'jour') dessiner(); return; }
  const x = $('#chrono-' + E.chrono.id); if (x) x.textContent = resteChrono();
}, 500);

/* Répertoire */
function carteChant(c) {
  return `<div class="chant" style="color:var(--noir)"><input type="checkbox" data-c="su" data-v="${c.id}" id="su-${c.id}"${c.statut === 'Su' ? ' checked' : ''} aria-label="Je sais jouer ${h(c.titre)}">
  <button class="ouvrir" data-a="ouvrir" data-v="${c.id}"><b>${h(c.titre)}</b><span class="petit doux">${c.type}${c.ton ? ', ' + h(c.ton) + (c.mineur ? ' mineur' : '') : ''}, ${c.revoir ? quand(c.revoir) : c.statut.toLowerCase()}</span></button>
  ${c.lien ? `<a class="b r" href="${h(c.lien)}" target="_blank" rel="noopener noreferrer" aria-label="Voir la vidéo de ${h(c.titre)}"><svg class="i" aria-hidden="true" viewBox="0 0 22 22" style="fill:currentColor"><path d="M7 4l11 7-11 7z"/></svg></a>` : ''}</div>`;
}
const FILTRES = [['tous', 'Tous'], ['exo', 'Mes exercices'], ['revoir', 'À revoir'], ['À apprendre', 'À apprendre'], ['En cours', 'En cours'], ['Su', 'Sus']];
function listeChants() {
  const plat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), j = D.jour();
  const l = D.chants().filter(c => (E.filtre === 'tous' || (E.filtre === 'exo' ? c.type === 'Exercice' : E.filtre === 'revoir' ? c.revoir && c.revoir <= j : c.statut === E.filtre)) && plat(c.titre + ' ' + c.type).includes(plat(E.cherche)));
  return l.length ? l.map(carteChant).join('') : `<p style="margin-top:18px">${D.chants().length ? 'Rien dans cette liste.' : 'Ta liste est vide. Ajoute un chant, ou colle une liste entière d’un coup.'}</p>`;
}
function vueChants() {
  const t = D.chants(), n = t.filter(c => c.statut === 'Su').length;
  return `<h1>À apprendre</h1>${ongletsTravail()}<p style="margin:14px 0 16px">${t.length ? `<b>${n}</b> su${n > 1 ? 's' : ''} sur <b>${t.length}</b>. Coche quand tu sais jouer.` : 'Chants, morceaux et vidéos que tu choisis toi-même.'}</p>
  <div class="l"><button class="b" data-a="nouveau">Ajouter un chant</button><button class="b plus" data-a="nouvelexo">Ajouter un exercice</button><button class="b c plus" data-a="coller">Coller une liste</button></div><button class="b v large" data-a="pdfchoisir">Ajouter un chant depuis un PDF</button><p class="petit" style="margin-top:6px">L’appli lit les accords et les paroles du PDF.</p><button class="b large" style="background:var(--rose);color:var(--noir)" data-a="vajout">Ajouter une vidéo à découper</button>${Films.liste()}${t.length && D.videos().length ? '<h2>Mes chants et morceaux</h2>' : ''}
  <input id="cherche" type="search" placeholder="Chercher un titre" aria-label="Chercher un titre" value="${h(E.cherche)}" style="margin:14px 0 8px">
  <div class="filtres" role="group" aria-label="Filtrer">${FILTRES.map(([v, x]) => `<button data-a="filtre" data-v="${v}" aria-pressed="${E.filtre === v}">${x}</button>`).join('')}</div><div id="liste">${listeChants()}</div>`;
}
const FREQ = [[0, 'Automatique, conseillé'], [1, 'Tous les jours'], [3, 'Tous les 3 jours'], [7, 'Chaque semaine'], [14, 'Toutes les 2 semaines'], [30, 'Chaque mois'], [90, 'Tous les 3 mois']];
const TONS_LISTE = [['', 'Je ne sais pas'], ...M.TONS.map(t => t.nom).concat('Sol♭').sort((a, b) => M.hauteur(a).pc - M.hauteur(b).pc).map(x => [x, x])];
function formChant(id, base) {
  let c = id ? D.lire(id) : base || null, b = null;
  if (!c) { try { b = JSON.parse(localStorage.getItem('touche-brouillon')); } catch { /* pas de brouillon */ } c = b || { titre: '', type: 'Culte', ton: '', lien: '', notes: '', frequence: 0 }; }
  ouvrirBoite(`<form id="fchant" data-v="${id || ''}"><h2 style="margin-top:0">${id ? 'Modifier' : c.type === 'Exercice' ? 'Ajouter un exercice' : 'Ajouter à ma liste'}</h2>
  <label class="champ">Titre<input id="f-titre" required maxlength="120" value="${h(c.titre)}"></label>
  <label class="champ">Lien de la vidéo<input id="f-lien" type="url" inputmode="url" placeholder="https://" maxlength="500" value="${h(c.lien)}"></label>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="champ">Genre<select id="f-type">${options(D.TYPES.map(x => [x, x]), c.type)}</select></label><label class="champ">Ton<select id="f-ton">${options(TONS_LISTE, c.ton)}</select></label></div>
  <label class="choix" style="margin-top:8px"><input type="checkbox" id="f-mineur"${c.mineur ? ' checked' : ''}>Ton mineur</label>
  <label class="champ">À retravailler<select id="f-freq">${options(FREQ, c.frequence)}</select></label>
  <label class="champ">Paroles, accords ou notes<textarea id="f-notes" rows="6" maxlength="8000" placeholder="[Do]À toi la gloire, [Sol]ô Ressuscité">${h(c.notes)}</textarea></label><p class="aide doux">Colle une feuille avec les accords au-dessus des paroles, ou écris-les entre crochets.</p>
  <p id="f-err" role="alert" style="color:#B00020;font-weight:650"></p>
  <div class="l" style="margin-top:14px"><button class="b" type="submit">Enregistrer</button><button class="b c" type="button" data-a="fermer">Annuler</button></div></form>`);
}
function lignesColle(t) { return t.split('\n').map(x => x.replace(/^[\s\-•*\d.)]+(?=\S)/, m => /\d/.test(m) && !/[.)\-]/.test(m) ? m : '').trim()).filter(Boolean).slice(0, 200).map(x => { const m = /https?:\/\/\S+/.exec(x), l = m ? D.lien(m[0]) : ''; return { titre: (m ? x.replace(m[0], '') : x).replace(/[\s:;,|\-–]+$/, '').slice(0, 120) || (l ? new URL(l).hostname : ''), lien: l }; }).filter(x => x.titre); }
function boiteColler() {
  ouvrirBoite(`<form id="fcolle"><h2 style="margin-top:0">Coller une liste</h2><p>Un chant par ligne. Tu peux mettre le lien de la vidéo après le titre.</p>
  <textarea id="c-texte" rows="7" style="margin-top:12px" aria-label="Ta liste" placeholder="À toi la gloire https://…&#10;Menuet en sol"></textarea><div id="c-apercu"></div>
  <label class="champ">Genre<select id="c-type">${options(D.TYPES.map(x => [x, x]), 'Culte')}</select></label>
  <div class="l" style="margin-top:16px"><button class="b" type="submit">Ajouter les titres cochés</button><button class="b c" type="button" data-a="fermer">Annuler</button></div></form>`);
}
const accordsDe = t => [...t.matchAll(/\[([^\]]{1,14})\]/g)].map(m => m[1]);
function grille(c) {
  const dem = E.demi + AUTRES[E.instr][0], h0 = c.ton ? M.hauteur(c.ton) : null, but = h0 ? (h0.pc + dem + 120) % 12 : null, bem = but === null ? /♭|[A-Gi]b/.test(c.notes) : M.enBemols(but, c.mineur);
  return c.notes.split('\n').map(l => { if (!l.includes('[')) return h(l);
    return l.split(/(?=\[)/).map(p => { const m = /^\[([^\]]{1,14})\]([\s\S]*)$/.exec(p); return `<span class="m">${m ? `<button type="button" class="ac" data-a="voiraccord" data-v="${h(M.transposer(m[1], dem, bem))}">${h(M.transposer(m[1], dem, bem))}${Chant.petitDegre(Chant.degre(c, m[1]))}</button>` : '<b></b>'}${h(m ? m[2] : p) || ' '}</span>`; }).join(''); }).join('\n');
}
// Aide pour accompagner : ton trouvé d'après les accords, passage vers le nouveau ton, partie des autres instruments.
function aideTon(c, h0) {
  const p = !c.ton && M.tonProbable(accordsDe(c.notes))[0], but = h0 && (h0.pc + E.demi + 120) % 12, b = h0 && M.enBemols(but, c.mineur), sol = d => M.transposer('Do', d, b);
  return `${p ? `<div class="carte" style="background:var(--citron);margin-bottom:10px"><b>Ton probable : ${p.ton.nom} majeur</b><p class="petit">D'après les accords : ${h(p.degres.join(', '))}</p><button class="b" style="margin-top:8px" data-a="garderton" data-v="${p.ton.nom}">Garder ce ton</button></div>` : ''}
  ${h0 && E.demi % 12 ? `<p style="margin-bottom:10px"><b>Pour changer en plein chant :</b> joue ${sol(but + 7)}7 pendant une mesure, puis ${sol(but)}${c.mineur ? 'm' : ''}.</p>` : ''}
  <label class="champ" style="margin:0 0 10px">Accords pour<select id="d-instr">${options(Object.entries(AUTRES).map(([k, v]) => [k, v[1]]), E.instr)}</select></label>
  <button type="button" class="b v" style="margin-bottom:10px" data-a="travailler">M'entraîner sur ces accords</button><p class="petit doux" style="margin-bottom:8px">Touche un accord pour voir ses renversements.</p>`;
}
function boiteChant(id) {
  const c = D.lire(id); if (!c || c.supprime) return $('#boite').close();
  E.ouvert = id; const h0 = c.ton ? M.hauteur(c.ton) : null, ton = h0 ? M.transposer(c.ton, E.demi, M.enBemols((h0.pc + E.demi + 120) % 12, c.mineur)) + (c.mineur ? ' mineur' : '') : '', acc = /\[[^\]]+\]/.test(c.notes);
  ouvrirBoite(`<div class="l e" style="align-items:flex-start"><h2 style="margin:6px 0 0;font-size:26px;flex:1;overflow-wrap:anywhere">${h(c.titre)}</h2><button class="b c r" data-a="fermer" aria-label="Fermer"><svg class="i" aria-hidden="true" viewBox="0 0 22 22"><path d="M5 5l12 12M17 5L5 17"/></svg></button></div>
  <p class="doux">${c.type}${ton ? ', en ' + h(ton) : ''}. ${c.fois ? `Travaillé ${c.fois} fois` : 'Pas encore travaillé'}${c.revoir ? ', ' + quand(c.revoir) : ''}.</p>
  ${c.lien ? `<a class="b v" style="margin-top:14px" href="${h(c.lien)}" target="_blank" rel="noopener noreferrer">${c.lien.startsWith('https://accords.app/') ? 'Paroles et vidéo' : 'Voir la vidéo'}</a>${Films.estVideo(c.lien) ? ` <button class="b" style="background:var(--rose);color:var(--noir);margin-top:14px" data-a="vduchant" data-v="${id}">Découper cette vidéo</button>` : ''}` : ''}
  ${Films.du(id).length ? '<button class="b large" style="background:var(--rose);color:var(--noir)" data-a="ongletvideo">M’entraîner avec la vidéo</button>' : ''}<button class="b" style="width:100%;margin-top:14px;min-height:54px" data-a="atelier">${c.parties.length ? `Atelier : ${Methode.part(c.parties, p => p.e >= 5)} % prêt` : 'Apprendre passage par passage'}</button>
  <h2>Où en es-tu ?</h2>${seg('statut', D.STATUTS.map(x => [x, x]), c.statut, 'Où en es-tu')}
  <h2>Tu viens de le jouer ?</h2><div class="seg"><button data-a="avis" data-v="oublie" style="background:var(--rose)">Oublié</button><button data-a="avis" data-v="difficile" style="background:var(--orange)">Difficile</button><button data-a="avis" data-v="bien" style="background:var(--citron)">Bien</button></div>
  <p class="aide doux">Ta réponse fixe la prochaine révision.</p>
  <label class="champ">À retravailler<select id="d-freq">${options(FREQ, c.frequence)}</select></label>
  ${c.notes ? `<h2>Paroles et accords</h2>${acc ? `<div class="l" style="margin-bottom:10px"><button class="b r" data-a="demi" data-v="-1" aria-label="Un demi-ton plus bas">−</button><span style="min-width:120px;text-align:center;font-weight:700">${ton ? h(ton) : E.demi ? (E.demi > 0 ? '+' : '−') + Math.abs(E.demi) + ' demi-ton' + (Math.abs(E.demi) > 1 ? 's' : '') : 'Ton écrit'}</span><button class="b r" data-a="demi" data-v="1" aria-label="Un demi-ton plus haut">+</button></div>` : ''}${acc ? Chant.boutonsBoite(c) + aideTon(c, h0) : ''}<div class="grille">${grille(c)}</div><button class="b large" data-a="pdfchant" data-v="${id}">Créer le PDF de ce chant</button>` : ''}
  <div class="l" style="margin-top:20px"><button class="b" data-a="modifier">Modifier</button><button class="b c" style="border:2px solid var(--noir)" data-a="supprimer">Supprimer</button></div>`);
}

/* Atelier : un chant découpé en passages, puis une séance guidée */
const W = { sous: 'liste', sel: 0, etapes: null, i: 0, reste: 0, fin: 0, marche: false, bilan: false, conseil: '', geste: 'accord', main: 'D', bpm: 30, aide: '' };
const COULEUR = e => e >= 7 ? '#D3FF3D' : e >= 5 ? '#EAFFA0' : e >= 3 ? '#DCC2FF' : e >= 1 ? '#FFCB96' : '#fff';
const MAINS = { D: ['La main gauche se repose', 'Main droite'], G: ['Main gauche', 'La main droite se repose'], DG: ['Main gauche', 'Main droite'], T: ['Sans piano', 'Dans ta tête'] };
const tempoDe = c => c.tempo || 72;
function ruban(c, choix = true) {
  return `<div class="ruban" role="group" aria-label="Passages du chant">${c.parties.map((p, i) => `<${choix ? `button data-a="passage" data-v="${i}" aria-pressed="${i === W.sel}"` : 'span'} class="${p.d ? 'dur' : ''}" style="flex-grow:${Math.min(4, p.x)};background:${COULEUR(p.e)}" aria-label="Passage ${i + 1}, ${p.e} marches sur 7${p.d ? ', difficile' : ''}">${i + 1}</${choix ? 'button' : 'span'}>`).join('')}</div>`;
}
// Haut commun aux écrans d'un chant.
const teteChant = (c, ici) => `<button class="b c" data-a="sous" data-v="liste">Ma liste</button><h1 style="margin-top:14px;overflow-wrap:anywhere">${h(c.titre)}</h1><div class="c-onglets" role="group" aria-label="Écrans du chant">${[['atelier', 'Accords', 'ongletaccords'], ['films', 'Vidéo', 'ongletvideo'], ...(/\[[^\]]+\]/.test(c.notes) ? [['passages', 'Idées', 'idouvrir']] : []), ...(c.notes ? [['', 'Paroles', 'ouvrir']] : [])].map(([k, n, a]) => `<button data-a="${a}" data-v="${a === 'ouvrir' ? E.ouvert : ''}" aria-pressed="${k === ici}">${n}</button>`).join('')}</div>`;
function vueAtelier() {
  const c = D.lire(E.ouvert); if (!c || c.supprime) { W.sous = 'liste'; return vueChants(); }
  const tete = teteChant(c, 'atelier');
  if (!c.parties.length) { const l = Methode.decouper(c.notes), lignes = l.reduce((s, p) => s + p.x, 0);
    return tete + `<p style="margin:12px 0 16px">Coupe ce chant en petits passages. Tu apprends chacun, puis tu les relies.</p>
    ${l.length ? `<div class="carte" style="background:var(--citron)"><h3>${lignes > l.length ? `${l.length} passage${l.length > 1 ? 's' : ''} au lieu de ${lignes}` : `${l.length} passage${l.length > 1 ? 's' : ''} trouvé${l.length > 1 ? 's' : ''}`}</h3><p style="margin:6px 0 14px">${lignes > l.length ? 'Des lignes ont les mêmes accords. Tu ne les apprends qu’une fois.' : 'Un passage par ligne d’accords.'}</p><button class="b" data-a="couper">Couper d'après mes accords</button></div>` : ''}
    <form id="fmesures" class="carte" style="margin-top:10px"><label class="champ" style="margin-top:0">Nombre de mesures du morceau<input id="w-mes" type="number" inputmode="numeric" min="1" max="160" required placeholder="32"></label><button class="b" style="margin-top:12px" type="submit">Couper toutes les 4 mesures</button></form>${Chant.cartes(c)}`; }
  W.sel = Math.min(W.sel, c.parties.length - 1); const p = c.parties[W.sel], conseil = Methode.prochain(c.parties, D.jour()), su = Methode.part(c.parties, x => x.e >= 5), tout = c.parties.every(x => x.e >= 5);
  return tete + `<p style="margin:8px 0 14px"><b>${su} %</b> du chant est prêt à deux mains.</p>${ruban(c)}
  <div class="carte" style="margin-top:14px"><h3 style="overflow-wrap:anywhere">${W.sel + 1}. ${h(p.n)}</h3>${p.x > 1 ? `<p class="petit doux">Revient ${p.x} fois dans le chant.</p>` : ''}
  ${accordsPassage(c, p)}<ol class="marches">${Methode.MARCHES.map((m, i) => `<li class="${i < p.e ? 'ok' : i === p.e ? 'la' : ''}">${m}</li>`).join('')}</ol>
  ${p.v === D.jour() ? '<p class="aide" style="font-weight:650">Déjà travaillé aujourd’hui. Il avancera encore cette nuit.</p>' : ''}
  <button class="b" style="width:100%;min-height:56px;font-size:18px;margin-top:12px" data-a="guider">${p.e > 6 ? 'Garder en forme' : 'Travailler ce passage'}, ${Math.max(1, Math.round(Methode.seance(p.e, c.tempo).reduce((s, x) => s + x.s, 0) / 60))} min</button>
  <label class="choix" style="margin-top:8px"><input type="checkbox" data-c="dur" id="w-dur"${p.d ? ' checked' : ''}>Passage difficile</label>${p.e ? '<button class="b c" style="background:var(--clair)" data-a="reculer">Reculer d’une marche</button>' : ''}</div>
  ${conseil >= 0 && conseil !== W.sel ? `<button class="b v" style="margin-top:10px" data-a="passage" data-v="${conseil}">Conseil : passage ${conseil + 1} d'abord</button>` : ''}
  ${Chant.cartes(c)}
  <h2 class="plus">Le chant entier</h2><div class="carte plus"><label class="champ" style="margin-top:0">Tempo du chant<input id="w-tempo" type="number" inputmode="numeric" min="20" max="300" placeholder="72" value="${c.tempo || ''}"></label><p class="aide doux">Cherche-le en tapant le rythme dans l'onglet Rythme.</p>
  <div class="l" style="margin-top:12px"><button class="b" data-a="hasard">Partir au hasard</button><button class="b" style="background:var(--clair);color:var(--noir)" data-a="filer">Jouer sans arrêt</button></div>
  ${W.conseil ? `<p role="status" style="margin-top:12px;font-weight:700">${h(W.conseil)}</p>` : ''}${W.aide === 'filer' ? `<div style="margin-top:12px"><p>Joue tout. Une faute ? Continue. Combien d'arrêts ?</p>${seg('arrets', [[0, '0'], [1, '1'], [2, '2'], [3, '3 et +']], null, 'Nombre d’arrêts')}</div>` : ''}
  <p class="aide doux">${c.filage ? `Dernière fois, ${dateCourte(c.filage.d)} : ${c.filage.a === 0 ? 'aucun arrêt' : c.filage.a > 2 ? '3 arrêts ou plus' : c.filage.a + ' arrêt' + (c.filage.a > 1 ? 's' : '')}.` : tout ? 'Tous les passages sont prêts. Joue-le en entier.' : 'But : aucun arrêt, même avec des fautes.'}</p></div>
  <button class="b c plus" style="margin-top:14px" data-a="recouper">Refaire le découpage</button>`;
}
const etapeW = () => W.etapes[W.i], resteW = () => W.marche ? Math.max(0, Math.ceil((W.fin - Date.now()) / 1000)) : W.reste;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const accordsPassage = (c, p) => { const l = Methode.accordsDuPassage(c.notes, p); return l.length ? `<div class="suite" style="margin-top:12px" aria-label="Accords du passage">${l.map(a => { const x = M.transposer(a, 0, false); return `<button data-a="voiraccord" data-v="${h(x)}">${h(x)}${Chant.petitDegre(Chant.degre(c, a))}</button>`; }).join('')}</div>` : ''; };
function vueGuide() {
  const c = D.lire(E.ouvert), p = c?.parties?.[W.sel]; if (!p) { quitterGuide(); return vueAtelier(); }
  if (W.bilan) return `<h1>Comment c'était ?</h1><p style="margin:10px 0 18px;overflow-wrap:anywhere">Passage ${W.sel + 1}, ${h(p.n)}</p>
    <div class="bilan"><button data-a="bilan" data-v="facile" style="background:var(--citron)"><b>Facile et détendu</b><span>Je passe à la marche suivante</span></button><button data-a="bilan" data-v="tendu" style="background:var(--orange)"><b>Juste, mais tendu</b><span>Je refais cette marche demain</span></button><button data-a="bilan" data-v="rate" style="background:var(--rose)"><b>Pas encore</b><span>Je le marque difficile</span></button></div>`;
  const x = etapeW(), m = MAINS[x.m];
  return `<div class="l e"><p style="font-weight:700">Étape ${W.i + 1} sur ${W.etapes.length}</p><button class="b c" data-a="quitterguide">Quitter</button></div>
  <div class="mains" aria-label="${m.join(', ')}"><span class="${x.m.includes('G') ? 'on' : ''}">${m[0]}</span><span class="${x.m.includes('D') || x.m === 'T' ? 'on' : ''}">${m[1]}</span></div>
  <h1 style="margin-top:20px">${h(x.t)}</h1><div style="font-size:19px;margin-top:10px">${avecVoix('pas-' + W.i, 'la consigne', `<p>${h(x.d)}</p>`)}</div>${Methode.accordsDuPassage(c.notes, p).length ? `<p style="font-size:26px;font-weight:850;margin-top:12px">${Methode.accordsDuPassage(c.notes, p).map(a => h(M.transposer(a, 0, false)) + Chant.petitDegre(Chant.degre(c, a))).join('&ensp;')}</p>` : ''}
  <div class="bpm" id="w-temps" style="margin:22px 0 16px">${mmss(resteW())}</div>
  <div class="l"><button class="b" style="flex:1;min-height:60px;font-size:18px" data-a="wpause">${W.marche ? 'Pause' : W.reste < x.s ? 'Reprendre' : 'Commencer'}</button><button class="b c" style="flex:1;min-height:60px" data-a="wsuite">Étape suivante</button></div>
  ${x.bpm ? `<button class="b v" style="width:100%;margin-top:10px" data-a="wmetro">${Metro.etat.joue ? 'Couper le métronome' : `Métronome à ${x.bpm}`}</button>` : ''}
  <p class="main" style="font-size:23px;line-height:1.15;margin-top:22px">Épaules basses. Poignet souple. Tu respires ?</p><p class="aide doux">Douleur, fourmis ou main engourdie : arrête. Si cela revient, vois un professionnel de santé.</p>`;
}
function posStep(i) { direSeul('pas-' + i); W.i = i; W.reste = etapeW().s; if (Metro.etat.joue) Metro.arreter(); if (W.marche) W.fin = Date.now() + W.reste * 1000; }
function etapeSuivante() { if (W.i + 1 < W.etapes.length) posStep(W.i + 1); else { W.marche = false; W.bilan = true; if (Metro.etat.joue) Metro.arreter(); } dessiner(true); }
setInterval(() => { if (E.vue !== 'chants' || W.sous !== 'guide' || !W.marche) return; const r = resteW(), x = $('#w-temps'); if (x) x.textContent = mmss(r); if (r <= 0) { [76, 83].forEach((n, i) => Metro.note(n, Metro.maintenant + .05 + i * .2, 1.2, .3)); etapeSuivante(); } }, 250);
// Écran allumé pendant la séance guidée, si le téléphone l'accepte.
let veille = null; async function eveil(oui) { try { if (oui) veille = await navigator.wakeLock.request('screen'); else { await veille?.release(); veille = null; } } catch { /* non accepté */ } }

/* Culte */
function vueCulte() {
  const k = D.culte(), j = D.jour(), n = k.date ? D.ecart(j, k.date) : null, r = n === null ? null : Methode.routine(n), tous = D.chants();
  return `<label class="champ" style="margin-top:16px">Date du prochain culte<input type="date" id="c-date" value="${k.date}"></label>
  ${r ? `<div class="carte" style="background:var(--citron);margin-top:14px"><div class="nombre">${n < 0 ? 'Culte passé' : n === 0 ? "C'est aujourd'hui" : n === 1 ? 'Demain' : `Dans ${n} jours`}</div><h3 style="margin-top:12px">${r.t}</h3><ul class="regle">${r.l.map(x => `<li>${x}</li>`).join('')}</ul></div>` : '<p style="margin-top:14px">Choisis la date. L’appli te dit quoi faire chaque jour, jusqu’au culte.</p>'}
  <h2>Les chants</h2>${k.ids.map(id => { const c = D.lire(id), pret = c.parties.length ? Methode.part(c.parties, x => x.e >= 5) : c.statut === 'Su' ? 100 : 0, i = c.parties.length ? Methode.prochain(c.parties, j) : -1;
    return `<div class="carte" style="margin-top:8px"><div class="l e" style="flex-wrap:nowrap"><button data-a="atelier" data-v="${id}" class="lienc"><b>${h(c.titre)}</b></button><button class="b r" style="background:var(--clair);color:var(--noir);flex:none" data-a="culteoter" data-v="${id}" aria-label="Retirer ${h(c.titre)}">×</button></div>
    ${c.parties.length ? ruban(c, false) : ''}<p class="petit" style="margin-top:8px">${pret} % prêt.${pret < 100 && i >= 0 ? ` À faire : ${h(c.parties[i].n)}.` : ''}</p>${r ? `<div class="l" style="margin-top:8px">${r.tempos.map(t => `<button class="b" data-a="allure" data-v="${Methode.allure(tempoDe(c), t)}" aria-label="Métronome à ${Methode.allure(tempoDe(c), t)}">${t === 1 ? 'Tempo' : t > .9 ? 'Presque' : t > .6 ? 'Moyen' : 'Lent'} ${Methode.allure(tempoDe(c), t)}</button>`).join('')}</div>${c.tempo ? '' : '<p class="aide doux">Écris le tempo de ce chant dans son atelier. Ici, 72 par défaut.</p>'}` : ''}</div>`; }).join('') || '<p>Aucun chant choisi.</p>'}
  ${tous.some(c => !k.ids.includes(c.id)) ? `<label class="champ">Ajouter un chant<select id="c-ajout">${options([['', 'Choisir dans ma liste'], ...tous.filter(c => !k.ids.includes(c.id)).map(c => [c.id, c.titre])], '')}</select></label>` : tous.length ? '' : '<button class="b" style="margin-top:12px" data-a="nouveau">Ajouter un chant</button>'}`;
}
function carteCulte() {
  const k = D.culte(); if (!k.date) return ''; const n = D.ecart(D.jour(), k.date); if (n > 14 || n < -2) return ''; const r = Methode.routine(n);
  return `<button class="carte" style="width:100%;text-align:start;background:var(--violet);margin-top:18px" data-a="versculte"><b style="font-size:18px">${n < 0 ? 'Après le culte' : n === 0 ? 'Culte aujourd’hui' : n === 1 ? 'Culte demain' : `Culte dans ${n} jours`}, ${k.ids.length} chant${k.ids.length > 1 ? 's' : ''}</b><br>${r.t}. ${r.l[0]}</button>`;
}

/* Gestes */
const leGeste = () => Methode.GESTES.find(g => g.id === W.geste) || Methode.GESTES[0];
function reprendreGeste() { const b = D.gestes()[Methode.cleGeste(W.geste, W.main)]?.b || 0; W.bpm = b ? Math.min(160, b + 6) : 30; W.aide = ''; }
function vueGestes() {
  const ex = D.gestes(), g = leGeste(), sem = D.reglages().semestre, b = m => ex[Methode.cleGeste(g.id, m)]?.b || 0, touches = new Map(); g.mo[W.main].flat().forEach(([m, d]) => touches.has(m) || touches.set(m, { midi: m, nom: String(d), doigt: d }));
  const groupe = l => l.map(x => `<button class="${Methode.acquisGeste(x, ex) ? 'su' : x.id === g.id ? 'ici' : ''}" data-a="geste" data-v="${x.id}">${x.t}</button>`).join('');
  return `<p style="margin:16px 0 14px">Teste un geste. S'il passe, il est acquis : inutile de le répéter chaque jour.</p>
  <div class="carte"><h2 style="margin:0;font-size:25px">${g.t}</h2><p style="margin:6px 0 12px"><b>Sert à :</b> ${g.sert.replace(/^./, c => c.toLowerCase())}</p>${seg('gmain', [['G', 'Main gauche'], ['D', 'Main droite']], W.main, 'Main')}
  ${clavier([...touches.values()], '#D3FF3D', W.main === 'D' ? 60 : 36, W.main === 'D' ? 79 : 60)}<p class="petit doux" style="margin-top:4px">Le chiffre est le doigt. Pouce = 1. ${W.main === 'D' ? 'Départ : do du milieu.' : 'À gauche du do du milieu.'}</p>
  <p style="margin-top:10px">Ordre des doigts : <b>${g.mo[W.main].map(f => f.map(x => x[1]).join('+')).join(' · ')}</b></p><div style="margin-top:8px">${avecVoix('geste-' + g.id, 'le geste', `<p>${g.fais}</p>`)}</div>
  <div class="l" style="margin-top:14px"><button class="b c r" style="background:var(--clair)" data-a="gbpm" data-v="-4" aria-label="Plus lent">−</button><b style="font-size:26px;min-width:56px;text-align:center" id="g-bpm">${W.bpm}</b><button class="b c r" style="background:var(--clair)" data-a="gbpm" data-v="4" aria-label="Plus vite">+</button><button class="b" data-a="gecoute">Écouter</button><button class="b v" data-a="gmetro">${Metro.etat.joue ? 'Arrêter' : 'Métronome'}</button></div>
  <p style="margin-top:14px"><b>Test.</b> Joue-le 4 fois, pause, encore 4 fois. ${g.sous} frappes par clic. Joue doucement.</p>
  <div class="seg" style="margin-top:10px"><button data-a="gavis" data-v="rate" style="background:var(--rose)">Raté</button><button data-a="gavis" data-v="tendu" style="background:var(--orange)">Tendu</button><button data-a="gavis" data-v="facile" style="background:var(--citron)">Facile</button></div>
  ${W.aide ? `<p role="status" style="margin-top:12px;font-weight:650">${h(W.aide)}</p>` : ''}<p class="petit" style="margin-top:12px">But : ${g.but} détendu, à chaque main. Gauche ${b('G') || 'pas testée'}, droite ${b('D') || 'pas testée'}.</p></div>
  <h2>Tous les gestes</h2>${[0, 1, 2, 3].map(s => { const l = Methode.GESTES.filter(x => x.s === s); return `<p class="petit" style="margin:12px 0 6px;font-weight:650">Semestre ${s + 1}${s > sem ? ', pour plus tard' : ''}</p><div class="gestes">${groupe(l)}</div>`; }).join('')}
  <p class="aide">Change de main dès que ça fatigue. Une douleur ? Arrête tout de suite.</p>`;
}
function ecouterGeste() { const g = leGeste(), pas = 60 / W.bpm / g.sous, mo = g.mo[W.main]; Metro.audio(); const t = Metro.maintenant + .06; for (let r = 0; r < 2; r++) mo.forEach((f, i) => f.forEach(([m]) => Metro.note(m, t + (r * mo.length + i) * pas, g.id === 'court' ? .14 : Math.max(.3, pas * 1.1), i ? .18 : .26))); }

/* Méthode */
const regleSemaine = () => { const r = D.reglages(); return Methode.REGLES[(r.semestre * 26 + r.semaine) % Methode.REGLES.length]; };
function vueMethode() {
  return `<p style="margin:16px 0 6px">12 règles pour que ton heure compte. Une règle par semaine suffit.</p>${Methode.REGLES.map((r, i) => `<details style="--c:#fff"${r === regleSemaine() ? ' open' : ''}><summary>${i + 1}. ${r[0]}</summary><div>${avecVoix('regle-' + i, r[0], `<p>${r[1]}</p><p style="margin-top:8px"><b>Au culte.</b> ${r[2]}</p>`)}<p class="petit doux" style="margin-top:8px">Livre, page ${r[3]}</p></div></details>`).join('')}
  <h2>Bien s'asseoir</h2><div class="carte">${avecVoix('assis', 'bien s’asseoir', `<ul class="regle" style="margin-top:0"><li>Assieds-toi sur la moitié avant du banc, dos droit.</li><li>Coudes à la hauteur des touches, ou un peu plus bas.</li><li>Main ronde pour les touches blanches, doigts plus allongés pour les noires.</li><li>Test : lève la main, laisse-la tomber sur une touche. Tu sens son poids ? Tu es détendu.</li></ul>`)}</div>
  <p class="petit" style="margin-top:16px">D'après « Fondamentaux de la pratique du piano », Chuan C. Chang, 3e édition, traduction de Jean-Sébastien Lasne. Conseils réécrits et adaptés au culte.</p>`;
}
const SOUS = [['liste', 'Ma liste'], ['culte', 'Culte'], ['gestes', 'Gestes'], ['methode', 'Méthode']];
function vueTravail() {
  if (W.sous === 'video') return Films.vue(); if (W.sous === 'films') return Films.vueDuChant(); if (W.sous === 'idees') return Trucs.vue(); if (W.sous === 'passages') return Morceau.vue(); if (Chant.vues[W.sous]) return Chant.vues[W.sous](); if (W.sous === 'guide') return vueGuide(); if (W.sous === 'atelier') return vueAtelier(); if (W.sous === 'liste') return vueChants();
  return `<h1>${{ culte: 'Le prochain culte', gestes: 'Gestes', methode: 'Bien travailler' }[W.sous]}</h1>${ongletsTravail()}${{ culte: vueCulte, gestes: vueGestes, methode: vueMethode }[W.sous]()}`;
}
const ongletsTravail = () => `<div class="onglets quatre" style="margin-top:14px" role="group" aria-label="Travail">${SOUS.map(([v, t]) => `<button data-a="sous" data-v="${v}" aria-pressed="${W.sous === v}">${t}</button>`).join('')}</div>`;
const ouvrirAtelier = id => { E.ouvert = id; W.sous = 'atelier'; W.conseil = W.aide = ''; const c = D.lire(id), i = Methode.prochain(c.parties, D.jour()); W.sel = Math.max(0, i); $('#boite').close(); aller('chants'); };
const ecrireCulte = n => { D.ecrire('culte', { ...D.culte(), ...n }); dessiner(); };
const quitterGuide = () => { W.marche = false; W.etapes = null; W.bilan = false; W.sous = 'atelier'; eveil(false); if (Metro.etat.joue) Metro.arreter(); };

/* Cercle des quintes */
const progression = () => M.PROGRESSIONS[C.prog], tonPour = m => (C.base + Math.floor(m / progression().a.length) * (C.change === 'quinte' ? 1 : C.change === 'demi' ? 7 : 0)) % 12;
const suiteDe = t => M.suite(M.TONS[t], progression(), C.sept);
// Suite longue avec peu d'accords, comme le blues : une bande de mesures, puis une carte par accord.
const enBande = l => l.length > 8;
// Un accord par mesure, avec sa position. cle désigne sa carte ; une position choisie sur la carte passe avant tout.
function jeuSuite(t) {
  const l = suiteDe(t), bande = enBande(l); let avant = null;
  return l.map((a, i) => {
    const cle = 'p' + (bande ? l.findIndex(b => b.nom === a.nom) : i), choisi = C.gi[cle]; let k = choisi ?? (C.pos === 'doux' ? 0 : C.pos); k = Math.min(k, a.notes.length - 1); let p = M.position(a, k);
    if (choisi === undefined && C.pos === 'doux' && avant) ({ k, p } = M.plusProche(a, avant)); avant = p; return { a, k, p, cle };
  });
}
function zoneSuite() {
  const l = jeuSuite(C.ton), bande = enBande(l), joue = Metro.etat.joue && C.actif, i = Math.min(C.i, l.length - 1), cartes = l.filter((x, k) => l.findIndex(y => y.cle === x.cle) === k), ouvert = C.ga[0] === 'p' ? cartes.findIndex(x => x.cle === C.ga) : -1;
  const cases = cartes.map(x => carteAccord(x.a, x.cle, joue && l[i].cle === x.cle)); if (ouvert >= 0) cases.splice(Math.min(ouvert - ouvert % 2 + 2, cases.length), 0, detailAccord(cartes[ouvert].a, C.ga));
  const suiv = l[(i + 1) % l.length], note = lien(l[i].a, suiv.a);
  return `${bande ? `<div class="bande" role="group" aria-label="Mesures">${l.map((x, k) => `<button data-a="xacc" data-v="${k}" data-mes="${k}" class="${joue && k === i ? 'joue' : ''}" style="background:${couleurSuite(k)}" aria-label="Mesure ${k + 1}, ${h(x.a.nom)}, ${chiffreSuite(k)}">${h(x.a.nom)}<small>${chiffreSuite(k)}</small></button>`).join('')}</div><p style="font-weight:650;margin:12px 0 8px">${cartes.length} accords à savoir pour toute la suite</p>` : ''}<div class="gca">${cases.join('')}</div>${C.pos === 'doux' && note ? `<div class="carte" style="margin-top:8px"><p><b>Doux.</b> ${note} Tes doigts bougent peu.</p></div>` : ''}`;
}
function clavier(notes, couleur = '#D3FF3D', de = 53, fin = 79) {
  const act = new Map(notes.map(n => [n.midi, n])), noire = m => [1, 3, 6, 8, 10].includes(m % 12); let x = 0, w = '', b = '';
  const NOMS = { 0: 'Do', 2: 'Ré', 4: 'Mi', 5: 'Fa', 7: 'Sol', 9: 'La', 11: 'Si', 1: 'Do♯', 3: 'Mi♭', 6: 'Fa♯', 8: 'La♭', 10: 'Si♭' };
  for (let m = de; m <= fin; m++) { const n = act.get(m), f = n ? n.fort ? '#FF9F45' : couleur : noire(m) ? '#141216' : '#fff';
    if (noire(m)) b += `<rect data-midi="${m}" x="${x - 7}" y="0" width="14" height="74" rx="2" fill="${f}" stroke="#141216" stroke-width="1.500"/>${n?.doigt ? `<text x="${x}" y="62" style="font-size:12.5px">${n.doigt}</text>` : ''}`;
    else { w += `<rect data-midi="${m}" x="${x + .5}" y="0" width="22" height="122" rx="3" fill="${f}" stroke="#141216"/>${n ? `<text x="${x + 11.5}" y="112" style="font-size:${n.doigt ? 13 : n.nom.length > 3 ? 8 : 10.5}px">${h(n.doigt || n.nom)}</text>` : ''}`; x += 23; } }
  return `<svg class="clavier" viewBox="0 0 ${x} 123" role="img" aria-label="Clavier : ${h(notes.map(n => n.doigt ? 'doigt ' + n.doigt : n.nom).join(', ') || NOMS[0])}">${w}${b}</svg>`;
}
function dessinCercle() {
  const ac = D.acquis(), R = [168, 112, 62], pt = (r, a) => `${(172 + r * Math.sin(a)).toFixed(1)} ${(172 - r * Math.cos(a)).toFixed(1)}`;
  const part = (i, r1, r2) => { const a = (i - .5) * Math.PI / 6, b = (i + .5) * Math.PI / 6; return `M${pt(r1, a)}A${r1} ${r1} 0 0 1 ${pt(r1, b)}L${pt(r2, b)}A${r2} ${r2} 0 0 0 ${pt(r2, a)}Z`; };
  return `<svg class="cercle" viewBox="0 0 344 344" role="group" aria-label="Cercle des quintes">${M.TONS.map(t => {
    const sel = t.i === C.ton, pres = [1, 11].includes((t.i - C.ton + 12) % 12), a = t.i * Math.PI / 6, [x, y] = pt(138, a).split(' '), [u, v] = pt(88, a).split(' '), n = [0, 1, 2, 3, 4].filter(k => ac[`ton${t.i}-${k}`]).length;
    return `<g role="button" tabindex="0" data-a="ton" data-v="${t.i}" aria-pressed="${sel}" aria-label="${t.nom} majeur, ${n} sur 5 acquis"><path d="${part(t.i, R[0], R[1])}" fill="${sel ? '#141216' : pres ? '#D3FF3D' : '#fff'}" stroke="#141216" stroke-width="2.500"/><path d="${part(t.i, R[1], R[2])}" fill="${sel ? '#141216' : pres ? '#EAFFA0' : '#DCC2FF'}" stroke="#141216" stroke-width="2.500"/>
    <text x="${x}" y="${y}" font-size="21" font-weight="850" fill="${sel ? '#D3FF3D' : '#141216'}">${t.nom}</text><text x="${u}" y="${v}" font-size="13" font-weight="650" fill="${sel ? '#fff' : '#141216'}">${M.degre(t, 5).nom}m</text>${n ? `<text x="${x}" y="${+y + 17}" font-size="11" font-weight="700" fill="${sel ? '#fff' : '#141216'}">${n}/5</text>` : ''}</g>`; }).join('')}
    <circle cx="172" cy="172" r="60" fill="#141216"/><text x="172" y="160" font-size="29" font-weight="900" fill="#fff">${M.TONS[C.ton].nom}</text><text x="172" y="187" font-size="12.500" font-weight="600" fill="#D3FF3D">${M.TONS[C.ton].armure}</text></svg>`;
}
const AUTRES = { Ut: [0, 'Piano, voix, guitare'], Sib: [2, 'Trompette, clarinette, sax ténor (si♭)'], Mib: [9, 'Sax alto (mi♭)'], Fa: [7, 'Cor (fa)'] };
const DOIGTS = [['1‑3‑5', '5‑3‑1'], ['1‑2‑5', '5‑3‑1'], ['1‑3‑5', '5‑2‑1']];
function zoneJeu() {
  if (enSuite()) return CO.exo && C.onglet === 'cours' ? zoneExo() : zoneSuite();
  if (C.onglet === 'gammes') { const g = M.gamme(M.TONS[C.ton], C.gamme); const mains = ['D', 'G'].map(m => Methode.doigts(M.TONS[C.ton].pc, C.gamme, m)), d = C.doigts === 'notes' ? null : mains[C.doigts === 'D' ? 0 : 1];
    return clavier(g.map((n, i) => ({ ...n, fort: i === C.n, doigt: d?.[i] }))) + `${mains[0] ? `<div style="margin-top:10px">${seg('doigts', [['notes', 'Notes'], ['G', 'Doigts gauche'], ['D', 'Doigts droite']], C.doigts, 'Afficher')}</div>` : ''}<p style="margin-top:8px"><b>${M.TONS[C.ton].nom}</b> : ${h(g.map(n => n.nom).join(', '))}</p>${mains[0] ? `<p class="petit">En montant. Droite ${mains[0].join('‑')}. Gauche ${mains[1].join('‑')}. En descendant, lis à l'envers. Le dernier doigt change si tu t'arrêtes là : prends le plus proche.</p>` : ''}`; }
  return '';
}
// Tous les accords de la gamme choisie : une carte et son clavier par accord, le détail s'ouvre sous la rangée.
const accordsVus = () => { const t = M.TONS[C.ton]; return { a: M.accordsGamme(t, C.gamme, C.g4), b: M.accompagner(t, C.gamme, C.g4) }; };
const accordVu = cle => cle[0] === 'p' ? suiteDe(C.ton)[+cle.slice(1)] : accordsVus()[cle[0]][+cle.slice(1)];
// Position d'une carte : la sienne si elle a été choisie, sinon celle de tous. Un accord de 3 notes n'a pas de 3e renversement.
const posVue = (cle, a = accordVu(cle)) => cle[0] === 'p' ? jeuSuite(C.ton)[+cle.slice(1)].k : Math.min(C.gi[cle] ?? C.gk, a.notes.length - 1);
const sonnerAccord = (a, k, p = M.position(a, k)) => { Metro.audio(); if (p.length < a.notes.length) Metro.note(36 + a.notes[0].pc, 0, 1.8, .24); p.forEach(n => Metro.note(n.midi, 0, 1.6, .17)); };
const POSITIONS = ['Fondamentale', '1er renversement', '2e renversement', '3e renversement'], COURTES = ['Fondam.', '1er renv.', '2e renv.', '3e renv.'], MINI = ['Fond.', '1er', '2e', '3e'];
// Accord de 5 notes : la main gauche garde la basse, la main droite a 4 positions.
const nomPosition = (a, k) => a.notes.length < 5 ? POSITIONS[k] : k ? `Main droite, position ${k}` : 'Accord complet';
const miniPosition = (a, k) => a.notes.length === 5 ? k ? 'D' + k : '5' : k || (a.notes.length < 4 && innerWidth >= 360) ? MINI[k] : 'F.';
const COULEURS = [['majeur', '#D3FF3D'], ['mineur', '#B983FF'], ['autre', '#FF9F45']];
const famille = a => { const i = M.QUALITES[a.q].i; return i.includes(7) && i.includes(4) ? 0 : i.includes(7) && i.includes(3) ? 1 : 2; };
// Clavier de l'accord, à partir de sa note la plus grave. Le nom est écrit sous chaque touche, le point marque la fondamentale.
// couleur : une couleur, ou une fonction de la touche. haut : le nom des touches noires passe au-dessus (gammes).
function clavierNomme(notes, couleur, racine, mini = 7, haut = false) {
  // Deux notes à un demi-ton : leurs noms se toucheraient, la touche noire porte alors le sien au-dessus.
  if (notes.some(n => notes.some(m => m.midi === n.midi + 1))) haut = true;
  const teinte = typeof couleur === 'function' ? couleur : () => couleur, tete = haut ? 15 : 0;
  const noire = m => [1, 3, 6, 8, 10].includes(m % 12), act = new Map(notes.map(n => [n.midi, n.nom])), fin = Math.max(...act.keys()), bas = Math.min(...act.keys());
  let blanches = '', noires = '', noms = '', points = '', x = 0;
  for (let m = noire(bas) ? bas - 1 : bas; x < mini * 23 || m <= fin || noire(m - 1); m++) {
    const f = act.has(m) ? teinte(m) : noire(m) ? '#141216' : '#fff', cx = noire(m) ? x : x + 11.5;
    if (act.has(m)) noms += `<text x="${cx}" y="${haut && noire(m) ? -3 : 87}">${h(act.get(m))}</text>`;
    if (act.has(m) && m % 12 === racine) points += `<circle cx="${cx}" cy="${noire(m) ? 35 : 60}" r="4"/>`;
    if (noire(m)) noires += `<rect x="${x - 7}" y="1" width="14" height="43" rx="2" fill="${f}" stroke="#141216" stroke-width="1.5"/>`;
    else { blanches += `<rect x="${x + .5}" y="1" width="22" height="70" rx="3" fill="${f}" stroke="#141216"/>`; x += 23; }
  }
  return `<svg class="cn" viewBox="0 ${-tete} ${x} ${91 + tete}" aria-hidden="true">${blanches}${noires}${points}${noms}</svg>`;
}
const teinteCle = (a, cle) => cle[0] === 'p' ? couleurSuite(+cle.slice(1)) : COULEURS[famille(a)][1];
const dessinAccord = (a, k, cle) => clavierNomme(M.position(a, k), teinteCle(a, cle), a.notes[0].pc, a.notes.length > 3 ? 8 : 7);
const nomsPosition = (a, k) => M.position(a, k).map(n => h(n.nom)).join(', ');
function carteAccord(a, cle, joue = false) {
  const k = posVue(cle, a), chiffre = cle[0] === 'p' ? chiffreSuite(+cle.slice(1)) : a.chiffre, taille = a.nom.length > 8 ? 15 : a.nom.length > 6 ? 17 : 20;
  return `<div class="ca${cle === C.ga ? ' ouvert' : ''}${joue ? ' joue' : ''}" data-cle="${cle}"><button class="cb" data-a="gaccord" data-v="${cle}" aria-expanded="${cle === C.ga}" aria-label="${h(a.nom)}, ${a.qualite}, degré ${chiffre}, ${nomPosition(a, k).toLowerCase()} : ${nomsPosition(a, k)}"><span><b style="font-size:${taille}px">${h(a.nom)}</b><i style="background:${teinteCle(a, cle)}">${chiffre}</i></span>${dessinAccord(a, k, cle)}</button>
    <div class="pt${a.notes.length === 5 ? ' cinq-p' : ''}" role="group" aria-label="Position de ${h(a.nom)}">${a.notes.map((_, i) => `<button data-a="gpos" data-v="${cle}-${i}" aria-pressed="${i === k}" aria-label="${h(a.nom)}, ${nomPosition(a, i).toLowerCase()}">${miniPosition(a, i)}</button>`).join('')}</div></div>`;
}
function detailAccord(a, cle) {
  const n = a.notes.length;
  return `<div class="cd" role="region" aria-label="Détail de ${h(a.nom)}"><p><b class="gros">${h(a.nom)}</b><small class="dg">${cle[0] === 'p' ? chiffreSuite(+cle.slice(1)) : a.chiffre || ''}</small> ${a.qualite}, ses ${n} positions</p>
    ${a.notes.map((_, k) => `<div class="tr" data-cle="${cle}-${k}"><div><b>${nomPosition(a, k)}</b><p>${nomsPosition(a, k)}</p><button data-a="gson" data-v="${cle}-${k}" aria-label="Écouter ${h(a.nom)}, ${nomPosition(a, k).toLowerCase()}">Écouter</button></div>${dessinAccord(a, k, cle)}</div>`).join('')}
    <div class="l" style="margin-top:12px"><button class="b" id="g-suite" data-a="gsuite" data-v="${cle}">${texteLecture('suite', n)}</button><button class="b c" style="background:var(--clair)" data-a="gdico" data-v="${cle}">Fiche complète</button></div></div>`;
}
// Deux cartes par rangée : le détail suit la rangée de l'accord ouvert, donc aucune carte ne change de place.
function grilleAccords(liste, p, fin = '') {
  const cases = liste.map((a, i) => carteAccord(a, p + i)), n = C.ga[0] === p ? +C.ga.slice(1) : -1; if (fin) cases.push(fin);
  if (n >= 0 && liste[n]) cases.splice(Math.min(n - n % 2 + 2, cases.length), 0, detailAccord(liste[n], C.ga));
  return `<div class="gca">${cases.join('')}</div>`;
}
// Lecture à la suite : null quand rien ne joue, sinon { quoi: 'tout' ou 'suite', t: minuterie }.
let lecture = null;
const texteLecture = (quoi, n) => lecture?.quoi === quoi ? 'Arrêter' : quoi === 'tout' ? enSuite() ? 'Écouter la suite' : `Écouter les ${n} accords` : `Écouter les ${n} à la suite`;
const eteindre = () => document.querySelectorAll('.joue').forEach(e => e.classList.remove('joue'));
function majLecture() {
  const t = $('#g-tout'), s = $('#g-suite'); if (t) t.textContent = texteLecture('tout', enSuite() ? 0 : accordsVus().a.length);
  if (s) s.textContent = texteLecture('suite', accordVu(s.dataset.v).notes.length);
}
function finLecture() { if (lecture) { clearTimeout(lecture.t); if (lecture.tour !== undefined) eveil(false); } lecture = null; eteindre(); majLecture(); const d = $('#x-dit'); if (d) d.textContent = texteBoucle(); }
// La page descend avec l'accord qui joue, puis remonte au début de la suite.
const suivreAccord = () => { if (CO.exo && CO.exo.vue !== 'gamme') $('#jeu .ligne-x.ici')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
// pas : liste de [accord, position, carte à allumer]. Une carte absente (écran quitté) arrête tout.
function lire(quoi, pas) {
  const memes = lecture?.quoi === quoi; finLecture(); if (memes) return;
  if (LU.cle) Voix.arreter(); if (Metro.etat.joue && C.actif) { Metro.arreter(); dessiner(); }
  const exo = !!pas[0]?.[4], boucle = () => exo && C.boucle; let tour = 1; if (exo) eveil(true);
  const jouer = i => {
    if (i >= pas.length && boucle()) { i = 0; tour++; }
    eteindre(); const x = pas[i], e = x && (x[4] ? $('#jeu') : $(`[data-cle="${x[2]}"]`)); if (!e) return finLecture();
    sonnerAccord(x[0], x[1], x[3]); if (x[4]) { C.i = i; e.innerHTML = zoneJeu(); suivreAccord(); } else { e.classList.add('joue'); $(`[data-mes="${i}"]`)?.classList.add('joue'); e.scrollIntoView({ block: 'nearest' }); } // Dans un exercice, chaque accord dure 4 temps, à la vitesse choisie.
    lecture = { quoi, tour: boucle() && tour, t: setTimeout(() => jouer(i + 1), exo ? 240000 / Metro.r.bpm : 1300) }; const d = $('#x-dit'); if (d) d.textContent = texteBoucle();
  };
  jouer(0); majLecture();
}
function vueAccordsGamme() {
  const { a, b } = accordsVus(), t = M.TONS[C.ton].nom, vus = [...new Set([...a, ...b].map(famille))].sort();
  return `<h2>Les accords de cette gamme</h2><p style="margin:-4px 0 10px"><b>${t}, ${M.GAMMES[C.gamme].n.replace(/^./, c => c.toLowerCase())}.</b> Touche un accord pour l'entendre.</p>
  ${seg('g4', [[0, '3 notes'], [1, '4 notes']], C.g4 ? 1 : 0, 'Nombre de notes')}<p class="lg">${vus.map(f => `<span><i style="background:${COULEURS[f][1]}"></i>${COULEURS[f][0]}</span>`).join('')}</p>
  ${a.length ? `${seg('gk', COURTES.slice(0, C.g4 ? 4 : 3).map((t, i) => [i, t]), Object.keys(C.gi).length ? -1 : C.gk, 'Position de tous les accords')}<p class="racine">Le point montre la fondamentale.</p>` : ''}
  ${a.length ? grilleAccords(a, 'a', a.length > 1 ? `<button class="ecoute${a.length % 2 ? '' : ' large'}" id="g-tout" data-a="gtout">${texteLecture('tout', a.length)}</button>` : '') : '<p class="carte">Aucun accord de 4 notes ne tient dans cette gamme.</p>'}
  ${b.length ? `<h3 style="margin-top:20px">Accords pour l'accompagner</h3><p style="margin:4px 0 10px">Main gauche ou autre musicien : ces accords vont sous la gamme.</p>${grilleAccords(b, 'b')}` : ''}`;
}
function vueCercle() {
  const joue = Metro.etat.joue && C.actif, tete = `<h1>Cercle des quintes</h1><div style="margin-top:16px">${seg('onglet', [['cours', 'Cours'], ['cahier', 'Cahier'], ['dico', 'Accords'], ['accords', 'Suites'], ['gammes', 'Gammes'], ['ton', 'Ton'], ['oreille', 'Oreille']], C.onglet, 'Travail').replace('class="seg"', 'class="onglets"')}</div>`;
  // Exercice en cours : l'écran entier, sans les onglets.
  if (C.onglet === 'cours') return CO.exo ? vueCours() : tete + vueCours();
  if (C.onglet === 'cahier') return K.mode === 'exo' ? vueExo() : tete + vueCahier();
  if (C.onglet === 'dico') return X.file ? vueDefi() : X.page === 'apprendre' && X.app ? vueApprendre() : tete + vueDico();
  if (C.onglet === 'ton') return T.mode ? vueTon() : tete + vueTon();
  if (C.onglet === 'oreille') return tete + `<div class="carte" style="margin-top:14px"><h3>Quel accord entends-tu ?</h3><p class="doux" style="margin:4px 0 14px">Joue d'abord dans ta tête, puis réponds.</p><button class="b v" data-a="ecouter">${C.ecoute && !C.ecoute.rep ? 'Réécouter' : 'Écouter un accord'}</button>
    ${C.ecoute ? `<div style="margin-top:14px">${seg('repondre', [['M', 'Majeur'], ['m', 'Mineur'], ['7', 'Septième']], C.ecoute.rep, 'Réponse')}</div>` : ''}${C.ecoute?.rep ? `<p role="status" style="margin-top:12px"><b>${C.ecoute.rep === C.ecoute.acc.q ? 'Juste' : 'Pas encore'}</b> : c'était ${h(C.ecoute.acc.nom)}, ${C.ecoute.acc.qualite}. Joue-le sur ton piano.</p>${clavier(M.position(C.ecoute.acc, 0))}` : ''}</div><p style="margin-top:14px;font-weight:650">${C.bon} juste${C.bon > 1 ? 's' : ''} sur ${C.total}. But : 8 sur 10.</p>`;
  const ac = D.acquis(), nb = Object.keys(ac).filter(k => k.startsWith('ton')).length, l3 = suiteDe(C.ton).some(a => a.notes.length > 3);
  return tete + dessinCercle() + (C.onglet === 'accords' ? `<h2 style="margin:16px 0 -4px;font-size:26px">Suite en ${M.TONS[C.ton].nom}</h2><label class="champ">Progression<select id="s-prog">${options(M.PROGRESSIONS.map((p, i) => [i, p.n + ' : ' + p.u]), C.prog)}</select></label><div style="margin:10px 0">${seg('pos', l3 ? [[0, 'Fond.'], [1, '1er'], [2, '2e'], [3, '3e'], ['doux', 'Doux']] : [[0, 'Fondam.'], [1, '1er renv.'], [2, '2e renv.'], ['doux', 'Doux']], Object.keys(C.gi).length ? -1 : C.pos, 'Position de tous les accords')}</div>` : `<label class="champ">Gamme<select id="s-gamme">${options(Object.entries(M.GAMMES).map(([k, g]) => [k, g.n]), C.gamme)}</select></label><div style="height:12px"></div>`)
  + `<div id="jeu">${zoneJeu()}</div>${C.onglet === 'accords' ? commandesSuite(joue) : `<div class="l" style="margin-top:14px"><button class="b" style="flex:1;min-height:56px;font-size:18px" data-a="jouer">${joue ? 'Arrêter' : 'Jouer avec le métronome'}</button><button class="b c r" data-a="bpm" data-v="-4" aria-label="Plus lent">−</button><b style="min-width:44px;text-align:center;font-size:20px" id="bpm2">${Metro.r.bpm}</b><button class="b c r" data-a="bpm" data-v="4" aria-label="Plus vite">+</button></div>`}
  <div class="carte" style="margin-top:14px">${C.onglet === 'accords' ? `<label class="champ" style="margin-top:0">Après chaque tour<select id="s-change">${options([['0', 'Rester dans le ton'], ['quinte', 'Passer à la quinte suivante'], ['demi', 'Monter d’un demi-ton']], C.change)}</select></label><label class="champ">Façon de jouer<select id="s-jeu">${options([['tenu', 'Accord tenu, cantique'], ['noires', 'Accord sur chaque temps, gospel'], ['reggae', 'Accord à contretemps, reggae']], C.jeu)}</select></label><label class="choix" style="margin-top:8px"><input type="checkbox" data-c="sept" id="x-sept"${C.sept ? ' checked' : ''}>Accords de septième</label>` : ''}<label class="choix"><input type="checkbox" data-c="son" id="x-son"${C.son ? ' checked' : ''}>Entendre le piano modèle</label></div>
  ${C.onglet === 'gammes' ? vueAccordsGamme() : ''}<h2>${M.TONS[C.ton].nom} : ce que je sais</h2><div class="carte">${['Position fondamentale', '1er renversement', '2e renversement', 'Gamme majeure', 'Pentatonique'].map((t, k) => `<label class="choix"><input type="checkbox" data-c="acquis" data-v="ton${C.ton}-${k}" id="ton${C.ton}-${k}"${ac[`ton${C.ton}-${k}`] ? ' checked' : ''}>${t}</label>`).join('')}</div><p style="margin-top:10px;font-weight:650">${nb} acquis sur 60 dans les 12 tons</p>`;
}
Metro.sur('mesure', ({ t, mesure, duree }) => {
  if (!C.actif) return;
  const bat = 60 / Metro.r.bpm, T = Metro.r.temps;
  if (C.onglet === 'gammes') { const g = M.gamme(M.TONS[C.ton], C.gamme), s = [...g, ...g.slice(1, -1).reverse()]; if (C.son) for (let b = 0; b < T; b++) Metro.note(s[(mesure * T + b) % s.length].midi, t + b * bat, bat * 1.1); return; }
  if (!C.son || !enSuite()) return;
  const V = jeuSuite(tonPour(mesure)), v = V[mesure % V.length], basse = 36 + v.a.notes[0].pc + (v.a.notes[0].pc < 5 ? 12 : 0), acc = (x, d, vol) => v.p.forEach(n => Metro.note(n.midi, x, d, vol));
  Metro.note(basse, t, Math.min(duree, 3), .26);
  if (C.jeu === 'tenu') acc(t, Math.min(duree * 1.02, 4), .15); else for (let b = 0; b < T; b++) acc(t + (b + (C.jeu === 'reggae' ? .5 : 0)) * bat, C.jeu === 'reggae' ? .16 : bat * .9, .15);
});
Metro.sur('temps', e => {
  E.depuis = E.depuis || Date.now(); if (Date.now() - E.depuis > 6e5) { E.depuis = Date.now(); dire('10 minutes de métronome. Coupe-le et garde le rythme seul.'); }
  if (C.actif && !e.decompte && E.vue === 'cercle') {
    if (C.onglet === 'gammes') { const L = 2 * M.gamme(M.TONS[C.ton], C.gamme).length - 2, k = (e.mesure * Metro.r.temps + e.temps) % L; C.n = Math.min(k, L - k); $('#jeu').innerHTML = zoneJeu(); }
    else if (e.temps === 0 && enSuite()) { const t = tonPour(e.mesure), autre = t !== C.ton; C.ton = t; C.i = e.mesure % progression().a.length; if (autre) dessiner(); else $('#jeu').innerHTML = zoneJeu(); if (C.onglet === 'cours') suivreAccord(); }
  }
  if (E.vue === 'metronome') document.querySelectorAll('.temps button').forEach((b, i) => b.classList.toggle('bat', i === e.temps && !e.muet));
  const info = $('#info'); if (info) info.textContent = e.decompte ? 'Prépare-toi : ' + (e.temps + 1) : e.muet ? 'Silence : garde le rythme' : 'Mesure ' + (e.mesure + 1);
});

/* Cahier : 211 exercices sur le cercle */
// Série : révisions dues, deux nouveautés de familles différentes, puis des variantes si la série est courte.
function faireSerie() {
  const ex = D.exos(), j = D.jour(), sem = D.reglages().semestre, dus = Object.keys(ex).filter(k => ex[k].r <= j && Cahier.PAR[k]).sort((a, b) => ex[a].r.localeCompare(ex[b].r)).slice(0, 6).map(k => [k, true]);
  const neufs = [], reste = Cahier.TOUS.filter(e => !ex[e.cle]), ouverts = reste.filter(e => e.f.s <= sem), pool = (ouverts.length ? ouverts : reste).slice().sort((a, b) => a.f.s - b.f.s);
  for (const e of pool) if (neufs.length < 2 && !neufs.some(n => n.f === e.f)) neufs.push(e);
  if (neufs.length < 2) neufs.push(...pool.filter(e => !neufs.includes(e)).slice(0, 2 - neufs.length));
  const s = [...dus, ...neufs.map(e => [e.cle, false])], vus = Object.keys(ex).filter(k => Cahier.PAR[k] && !s.some(x => x[0] === k)).sort((a, b) => ex[a].n - ex[b].n);
  while (s.length < 6 && vus.length) s.push([vus.shift(), true]);
  for (const e of pool) { if (s.length >= 4) break; if (!s.some(x => x[0] === e.cle)) s.push([e.cle, false]); }
  // Alterner les familles demande plus d'effort, et la mémoire tient mieux.
  return s.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
function lancer(file, serie) { Object.assign(K, { mode: 'exo', file, i: 0, bons: 0, serie }); poser(); dessiner(true); }
function poser() { const [cle, varie, repris] = K.file[K.i]; K.x = Cahier.poser(cle, varie); K.choix = []; K.verdict = null; K.repris = !!repris; K.fam = K.x.f.id; }
const etatExo = e => { const x = D.exos()[e.cle]; return !x ? '' : x.n >= 2 ? 'su' : 'moyen'; };
function vueCahier() {
  const ex = D.exos(), n = Cahier.TOUS.filter(e => ex[e.cle]).length, su = Cahier.TOUS.filter(e => etatExo(e) === 'su').length, dus = Object.entries(ex).filter(([k, v]) => Cahier.PAR[k] && v.r <= D.jour()).length;
  if (K.mode === 'famille') { const f = Cahier.F.find(x => x.id === K.fam), l = Cahier.TOUS.filter(e => e.f === f); return `<button class="b c" style="margin-top:14px" data-a="kretour">Tous les chapitres</button><div class="carte" style="margin-top:12px"><h2 style="margin:0;font-size:25px">${f.t}</h2><div data-texte="fam">${avecVoix('fam-l', 'la leçon', `<p>${(([a, ...b]) => `<b>${a}</b>${b.length ? ' ' + b.join(' ') : ''}`)(f.lecon.split(/(?<=\.) /))}</p>`)}<div class="aupiano">${avecVoix('fam-g', 'au piano', `<p><b>Au piano.</b> ${f.geste}</p>`)}</div></div>${Voix.dispo ? '<button class="b v" style="margin-top:10px" data-a="dire" data-v="fam">Écouter tout le chapitre</button>' : ''}${SUITES_COURS['c' + f.ch] ? '<button class="b" style="margin-top:10px" data-a="xchapitre" data-v="c' + f.ch + '">S’exercer avec le cercle</button>' : ''}${toutesLecons().some(x => x.livre.id === 'cycle' && x.ch === f.ch) ? `<button class="b c" style="background:var(--clair);margin-top:10px" data-a="lecon" data-v="${toutesLecons().find(x => x.livre.id === 'cycle' && x.ch === f.ch).id}">Lire le cours du chapitre ${f.ch}</button>` : ''}<p class="petit doux" style="margin-top:10px">Tome ${f.tome}, chapitre ${f.ch}</p><div class="nums">${l.map(e => `<button class="${etatExo(e)}" data-a="exo" data-v="${e.cle}" aria-label="Exercice ${e.num}${etatExo(e) === 'su' ? ', su' : ''}">${e.num.replace('maj', '').replace('nat', '').replace('harm', '').replace('mel', '')}</button>`).join('')}</div><button class="b" style="margin-top:14px" data-a="variante">Un autre ton, au hasard</button></div>`; }
  return `<div class="carte" style="margin-top:14px"><div class="nombre">${n} <span style="font-size:20px;font-weight:650">sur 211 exercices</span></div><div class="barre"><i style="width:${n / 2.11}%"></i></div><p style="margin:10px 0 14px">${su} bien sus. ${dus ? `<b>${dus}</b> à revoir aujourd'hui.` : 'Rien en retard.'}</p><button class="b" style="width:100%;min-height:56px;font-size:18px" data-a="serie">Lancer la série du jour</button><button class="b c" style="width:100%;background:var(--clair);margin-top:8px" data-a="onglet" data-v="dico">Puis : les accords</button></div>
  ${[1, 2, 3].map(t => `<h2>Tome ${t} : ${['premiers pas', 'plus loin', 'mineur et plus'][t - 1]}</h2>${Cahier.F.filter(f => f.tome === t).map(f => { const l = Cahier.TOUS.filter(e => e.f === f), k = l.filter(e => ex[e.cle]).length; return `<button class="chant" style="width:100%;grid-template-columns:minmax(0,1fr) auto;text-align:start" data-a="famille" data-v="${f.id}"><span><b>${f.t}</b><span class="petit doux">Chapitre ${f.ch}, semestre ${f.s + 1}</span></span><span style="font-weight:800">${k}/${l.length}</span></button>`; }).join('')}`).join('')}
  <p class="petit" style="margin-top:16px">Numéros et données d'après les cahiers « Outils visuels pour les musiciens » de Philip Jackson. Garde tes livres : chaque correction donne la page.</p>`;
}
const DOUBLES = { 5: 'Do♭', 6: 'Sol♭', 7: 'Do♯' };
function cercleExo(x) {
  const fini = K.verdict !== null, pt = (i, r) => [172 + r * Math.sin(i * Math.PI / 6), 172 - r * Math.cos(i * Math.PI / 6)].map(v => +v.toFixed(1)), voir = i => fini || (x.montrer ? x.montrer.includes(i) : !K.sansNoms || i === 0 || i === x.base);
  const trace = fini ? (x.ordre ? [...(x.base === undefined || x.rep.includes(x.base) ? [] : [x.base]), ...x.rep] : [...x.rep].sort((a, b) => a - b)) : K.choix;
  const ligne = trace.length > 1 ? `<path d="M${trace.map(i => pt(i, 108).join(' ')).join('L')}${fini && !x.ordre && trace.length > 2 ? 'Z' : ''}" fill="${fini && !x.ordre ? '#EAFFA0' : 'none'}" stroke="#141216" stroke-width="3" stroke-linejoin="round"/>` : '';
  return `<svg class="cercle" viewBox="0 0 344 344" role="group" aria-label="Cercle à compléter"><circle cx="172" cy="172" r="136" fill="#DCC2FF" stroke="#141216" stroke-width="3"/>${ligne}${Cahier.NOMS.map((n, i) => {
    const [a, b] = pt(i, 136), ch = K.choix.includes(i), bon = x.rep.includes(i), c = fini ? bon ? '#D3FF3D' : ch ? '#FF8CC3' : '#fff' : ch ? '#141216' : i === x.base ? '#FF9F45' : '#fff', e = !fini && ch ? '#fff' : '#141216', o = (fini ? x.rep : K.choix).map((v, k) => v === i ? k + 1 : 0).filter(Boolean), num = (x.ordre || x.premier) && o.length ? o.join(' ') : '', [u, v] = pt(i, 101);
    return `<g role="button" tabindex="0" data-a="point" data-v="${i}" aria-pressed="${ch}" aria-label="${voir(i) ? n : 'Place ' + (i + 1)}"><circle cx="${a}" cy="${b}" r="27" fill="${c}" stroke="#141216" stroke-width="2.500"/>${voir(i) ? `<text x="${a}" y="${DOUBLES[i] ? b - 6 : b}" font-size="16" font-weight="850" fill="${e}">${n}</text>${DOUBLES[i] ? `<text x="${a}" y="${b + 11}" font-size="11.500" font-weight="650" fill="${e}">${DOUBLES[i]}</text>` : ''}` : ''}${num && (x.ordre || o[0] === 1) ? `<circle cx="${u}" cy="${v}" r="${num.length > 1 ? 14 : 11}" fill="#141216"/><text class="n" x="${u}" y="${v}" fill="#fff">${num}</text>` : ''}</g>`; }).join('')}</svg>`;
}
function vueExo() {
  const x = K.x, f = x.f, fini = K.verdict !== null, j = x.joue, notes = j.accords ? j.accords[Math.min(K.a, j.accords.length - 1)] : j.melodie, reste = x.rep.length - K.choix.length;
  return `<div class="l e"><button class="b c" data-a="kretour">Quitter</button><b>${K.serie ? `${K.i + 1} sur ${K.file.length}` : 'Exercice ' + x.num}</b></div>
  <h1 style="font-size:28px;margin-top:18px">${f.t}</h1><div style="margin-top:10px;font-size:18px;line-height:1.4">${avecVoix('exo-q' + K.i, 'la question', `<p>${h(x.q)}</p>`)}</div>${cercleExo(x)}
  ${fini ? `<div class="carte" style="margin-top:14px" id="suite">${avecVoix('exo-' + K.i, 'la correction', `<h2 style="margin:0" role="status">${K.verdict ? 'Juste' : 'Pas encore'}</h2><p style="margin-top:8px">${h(x.exp)}</p>${K.verdict ? '' : `<p style="margin-top:8px"><b>À retenir.</b> ${f.lecon}</p>`}<p style="margin-top:12px"><b>Au piano.</b> ${f.geste}</p>`)}
    ${jaugeBut()}${j.accords && j.accords.length > 1 ? `<div class="suite" style="margin-top:10px">${j.accords.map((a, i) => `<button style="${i === K.a ? '' : 'background:var(--clair)'}" data-a="kaccord" data-v="${i}" aria-current="${i === K.a}">${i + 1}</button>`).join('')}</div>` : ''}${clavier(notes)}<p class="petit" style="margin-top:6px">${h(notes.map(n => n.nom).join(', '))}</p>
    <div class="l" style="margin-top:14px"><button class="b c" style="background:var(--clair)" data-a="kecoute">Écouter</button><button class="b pl" data-a="suivant">Joué, ${K.i + 1 < K.file.length ? 'suivant' : 'terminer'}</button></div><p class="petit doux" style="margin-top:12px">${x.varie ? 'Variante de l’exercice' : 'Exercice'} ${x.num}, tome ${f.tome}. PDF : page ${x.page}, réponse page ${x.reponse}.</p></div>`
    : `<div class="l" style="margin-top:14px"><button class="b" style="flex:1;min-height:56px;font-size:18px" data-a="valider"${reste ? ' disabled' : ''}>${reste ? `Encore ${reste}` : 'Valider'}</button><button class="b c" style="min-height:56px" data-a="effacer">Effacer</button></div>${x.montrer ? '' : `<label class="choix" style="margin-top:8px"><input type="checkbox" id="k-noms"${K.sansNoms ? ' checked' : ''}>Cacher les noms, plus difficile</label>`}`}`;
}
function jouerExo() { Metro.audio(); const t = Metro.maintenant + .05, j = K.x.joue; if (j.accords) j.accords.forEach((a, i) => a.forEach(n => Metro.note(n.midi, t + i * 1.1, 1.3, .15))); else j.melodie.forEach((n, i) => Metro.note(n.midi, t + i * .38, .7, .26)); }

/* Accords : dictionnaire et entraînement sur tous les renversements */
// Clavier à toucher : etat associe une touche à [couleur, texte].
function clavierJeu(de, a, etat, action = 'touche') {
  const noire = m => [1, 3, 6, 8, 10].includes(m % 12), NOMS = ['Do', 'Do dièse', 'Ré', 'Mi bémol', 'Mi', 'Fa', 'Fa dièse', 'Sol', 'La bémol', 'La', 'Si bémol', 'Si']; let x = 0, w = '', b = '';
  for (let m = de; m <= a; m++) { const e = etat.get(m), att = `role="button" tabindex="0" data-a="${action}" data-v="${m}" aria-label="${NOMS[m % 12]} ${Math.floor(m / 12) - 1}"${e ? ' aria-pressed="true"' : ''}`, t = e?.[1] || '';
    if (noire(m)) b += `<g ${att}><rect x="${x - 8}" y="0" width="16" height="92" rx="2.500" fill="${e ? e[0] : '#141216'}" stroke="#141216" stroke-width="1.500"/>${t ? `<text x="${x}" y="80">${t}</text>` : ''}</g>`;
    else { w += `<g ${att}><rect x="${x + .5}" y="0" width="23" height="150" rx="3" fill="${e ? e[0] : '#fff'}" stroke="#141216"/>${t ? `<text x="${x + 12}" y="138">${t}</text>` : ''}</g>`; x += 24; } }
  return `<svg class="clavier" viewBox="0 0 ${x} 151" role="group" aria-label="Clavier">${w}${b}</svg>`;
}
// Son de l'accord à apprendre : ensemble, puis note par note.
function sonnerApp(court) { const { pc, q } = deux(X.app.l[X.app.i]), p = A.position(A.faire(pc, q), 0); Metro.audio(); const t = Metro.maintenant + .05; p.forEach((n, i) => { Metro.note(n.midi, t, 1.4, .17); if (!court) Metro.note(n.midi, t + 1.5 + i * .5, 1.1, .22); }); }
const accordX = () => A.faire(X.pc, X.q);
function sonner(arpege) { const acc = accordX(), p = A.position(acc, X.k); Metro.audio(); const t = Metro.maintenant + .03; const bas = X.basse !== '' ? +X.basse : A.cinq(X.q) && X.k ? X.pc : null; if (bas !== null) Metro.note(36 + bas, t, 2.2, .26); p.forEach((n, i) => Metro.note(n.midi, t + (arpege ? i * .32 : 0), 1.8, .17)); }
const astuceHaut = (pc, q, k) => { const t = k ? A.haut(pc, q) : null; return t ? `<p><b>Astuce.</b> À droite, c'est ${h(t.nom)}. Avec ${A.faire(pc, q).r.nom} à gauche, tu entends ${h(A.faire(pc, q).nom)}.</p>` : ''; };
const FAMILLES = { Base: '#D3FF3D', 'Suspendus et ajoutés': '#FF9F45', 'Sixtes et septièmes': '#FF8CC3', 'Altérés': '#8FD3FF', 'Enrichis, 5 notes': '#fff' };
// Un mot simple pour retenir le son de chaque genre.
const HUMEUR = { M: 'joyeux', m: 'doux', d: 'tendu', aug: 'étrange', 5: 'solide', sus: 'attend', sus2: 'ouvert', add2: 'moderne', add4: 'serré', m2: 'riche', m4: 'flottant', 7: 'pousse', m7: 'chaud', maj7: 'rêveur', 6: 'vieux gospel', m6: 'jazz', '7sus': 'retient', mM7: 'mystère', m7b5: 'fragile', d7: 'suspense', '7b5': 'piquant', '7s5': 'brûlant', maj7b5: 'flou', maj75: 'lointain', ms5: 'monte', 9: 'gospel', m9: 'velours', maj9: 'large', 69: 'final jazz', m69: 'final sombre', m46: 'dense', '7b9': 'drame' };
const NOM_COURT = { M: 'Majeur', m: 'Mineur', d: 'Diminué', aug: 'Aug.' }, nomCourt = q => NOM_COURT[q] || M.QUALITES[q].s.trim();
// Rôle de chaque note dans l'accord, d'après sa distance à la fondamentale.
const ROLES = [[1, 'Fondamentale', '#D3FF3D'], [3, 'Seconde', BLEU], [5, 'Tierce', '#FF9F45'], [6, 'Quarte', BLEU], [9, 'Quinte', '#B983FF'], [10, 'Sixte', '#FF8CC3'], [12, 'Septième', '#FF8CC3'], [99, 'Neuvième', BLEU]];
const roleDe = (q, i) => { const d = M.QUALITES[q].i[i]; return q === 'd7' && d === 9 ? ROLES[6] : ROLES.find(r => d < r[0]); };
const roleNote = (acc, q) => { const m = new Map(acc.notes.map((n, i) => [n.pc, roleDe(q, i)[2]])); return midi => m.get(midi % 12); };
const grilleNotes = () => `<div class="notes douze" role="group" aria-label="Fondamentale">${Array.from({ length: 12 }, (_, i) => { const n = A.racine(i, X.q).nom; return `<button data-a="dnote" data-v="${i}" aria-pressed="${X.pc === i}" class="${/[♯♭]/.test(n) ? 'alt' : ''}">${n}</button>`; }).join('')}</div>`;
const retourAccords = () => `<button class="b c" style="margin-top:14px" data-a="dpage" data-v="${X.page === 'fiche' ? 'galerie' : 'accueil'}">${X.page === 'fiche' ? 'Tous les accords' : 'Mes accords'}</button>`;
// Les 5 accords du jour : ce qui est à revoir, puis du nouveau. La liste ne change pas pendant la journée.
const DEPART = '0-M 5-M 7-M 9-m 2-m 2-M 4-m 9-M 11-m 4-M 10-M 7-m'.split(' ');
function accordsDuJour() {
  const d = D.lire('accjour'), j = D.jour(); if (d?.date === j && d.l.length) return d;
  const ex = D.exos('dico'), dus = [...new Set(Object.keys(ex).filter(k => ex[k].r <= j && k.endsWith('-0')).sort((a, b) => ex[a].r.localeCompare(ex[b].r)).map(k => k.slice(0, -2)))].slice(0, 3), sem = D.reglages().semestre, neufs = [...DEPART, ...A.TOUTES.filter(k => k.endsWith('-0') && A.G[A.deCle(k).q].s <= sem).map(k => k.slice(0, -2))].filter((k, i, l) => l.indexOf(k) === i && !ex[k + '-0']);
  const l = [...dus, ...neufs, ...Object.keys(ex).filter(k => k.endsWith('-0')).map(k => k.slice(0, -2))].filter((k, i, t) => t.indexOf(k) === i).slice(0, 5); return { date: j, l, fait: [] };
}
const deux = k => { const [pc, ...q] = k.split('-'); return { pc: +pc, q: q.join('-') }; };
function vueAccueilAccords() {
  const ex = D.exos('dico'), j = D.jour(), dus = Object.values(ex).filter(x => x.r <= j).length, d = accordsDuJour(), reste = d.l.filter(k => !d.fait.includes(k)).length;
  return `<div class="jour-acc"><div class="l e"><h2>Les 5 accords du jour</h2><b>${reste ? `${d.l.length - reste} sur ${d.l.length}` : 'Fini'}</b></div><div class="cinq">${d.l.map(k => { const { pc, q } = deux(k), a = A.faire(pc, q), ok = d.fait.includes(k); return `<button data-a="dvoir" data-v="${k}" style="background:${q === 'm' ? '#B983FF' : FAMILLES[A.G[q].g]}" aria-label="${h(a.nom)}${ok ? ', appris' : ''}">${h(a.nom)}${ok ? '<small>✓</small>' : ''}</button>`; }).join('')}</div><button class="b v large" style="margin-top:0" data-a="apprendre">${reste ? reste < d.l.length ? 'Continuer' : 'Commencer' : 'Les refaire'}</button></div>
  <button class="b c large" data-a="defi">${dus ? `Réviser : ${dus} position${dus > 1 ? 's' : ''} à revoir` : "Lancer la série d'accords"}</button>
  <h2>Mon avancement</h2>${A.GROUPES.map(G => { const l = A.TOUTES.filter(k => A.G[A.deCle(k).q].g === G), n = l.filter(k => ex[k]?.n >= 2).length, v = l.filter(k => ex[k]?.j).length; return `<div class="fam" style="background:${FAMILLES[G]}"><div class="l e" style="flex-wrap:nowrap"><div><b>${G}</b><br><span>${A.GENRES.filter(q => A.G[q].g === G).slice(0, 4).map(q => h(A.faire(0, q).nom)).join(', ')}</span></div><button class="b" data-a="dgalerie" data-v="${A.GROUPES.indexOf(G)}" aria-label="Ouvrir : ${G}">Ouvrir</button></div><div class="j">${jauge(Math.round(100 * v / l.length), G)}<b>${n} sue${n > 1 ? 's' : ''}</b></div></div>`; }).join('')}
  <p class="petit" style="margin-top:12px">La jauge compte les positions réussies une fois. Une position est sue après 2 réussites de suite. Il y en a ${A.TOUTES.length} en tout : avance à ton rythme.</p>`;
}
function vueGalerie() {
  return `${retourAccords()}<h2 style="font-size:26px;margin:16px 0 2px">Les accords de ${A.racine(X.pc, 'M').nom}</h2><p>Touche un accord pour l'entendre et le voir.</p>${grilleNotes()}${A.GROUPES.map((G, i) => `<h2 id="fam-${i}" style="scroll-margin:70px">${G}</h2><div class="gca">${A.GENRES.filter(q => A.G[q].g === G).map(q => { const a = A.faire(X.pc, q), n = a.notes.length; return `<button class="tu" style="background:${FAMILLES[G]}" data-a="dgenre" data-v="${q}" aria-label="${h(a.nom)}, ${a.qualite}, ${HUMEUR[q]}"><span><b>${h(nomCourt(q))}</b><small>${HUMEUR[q]}</small></span><span class="kb">${clavierNomme(A.position(a, 0), FAMILLES[G] === '#fff' ? '#B983FF' : FAMILLES[G], a.notes[0].pc, n > 3 ? 8 : 7)}</span></button>`; }).join('')}</div>`).join('')}
  <p class="petit" style="margin-top:16px">Accords d'après « 300 accords de piano » de Benoît Tournan et « Les 180 principaux accords de piano » de PlayPopSongs, vérifiés touche par touche. Attention : Δ veut dire « majeur » dans ce guide, mais « majeur 7 » en jazz. L'appli lit Δ comme majeur 7.</p>`;
}
// Clavier zoomé sur l'accord, une couleur par rôle. Les touches jouent leur note.
function clavierRoles(acc, q, k, action = 'note') {
  const p = A.position(acc, k), t = roleNote(acc, q), noire = m => [1, 3, 6, 8, 10].includes(m % 12), de = noire(p[0].midi) ? p[0].midi - 1 : p[0].midi; let a = de, b = 0; while (b < 8 || a <= p.at(-1).midi || noire(a)) { if (!noire(a)) b++; a++; } if (noire(a - 1)) a--;
  return clavierJeu(de, a - 1, new Map(p.map(n => [n.midi, [t(n.midi), n.nom]])), action);
}
// Sans chant, un accord n'a pas de degré : on montre les gammes où il est chez lui.
const degresDe = nom => { const l = M.TONS.map(t => [t.nom, M.degreDe(nom, t.nom)]).filter(([, d]) => d && !d.hors).sort((a, b) => ({ I: 0, vi: 1, V: 2, IV: 3 }[a[1].r] ?? 9) - ({ I: 0, vi: 1, V: 2, IV: 3 }[b[1].r] ?? 9)); return l.length ? `<p><b>Son degré :</b> ${l.map(([t, d]) => `<span style="white-space:nowrap"><small class="dg" style="margin-left:0">${d.r}</small> en ${t}</span>`).join(', ')}.</p>` : ''; };
const legende = (acc, q) => `<div class="lg">${acc.notes.map((n, i) => { const x = roleDe(q, i); return `<span><i style="background:${x[2]}"></i>${x[1]} : ${n.nom}</span>`; }).join('')}</div>`;
// Phrase « dans tes chants » : un chant de la liste qui utilise l'accord, sinon son usage.
function dansMesChants(pc, q) { const c = D.chants().find(c => accordsDe(c.notes).some(s => { const a = A.lire(M.transposer(s, 0, false)); return a && a.pc === pc && a.q === q; })); return c ? `<b>Dans tes chants.</b> Tu le joues dans « ${h(c.titre)} ».` : `<b>Où il sert.</b> ${A.G[q].u}`; }
function vueFiche() {
  const acc = accordX(), g = A.G[X.q], nb = A.nbPos(X.q), p = A.position(acc, X.k), ch = X.retour && D.lire(X.retour), dt = A.doigts(X.q, X.k), jum = A.jumeaux(X.pc, X.q).slice(0, 4), b = X.basse === '' ? null : A.racine(+X.basse, 'M'), teinte = roleNote(acc, X.q);
  return `${ch && !ch.supprime ? `<button class="b c" style="margin-top:14px" data-a="retourchant">Retour à ${h(ch.titre)}</button>` : retourAccords()}${grilleNotes()}<div class="seg" style="margin-top:8px" role="group" aria-label="Genre">${['M', 'm', '7'].map(q => `<button data-a="dgenre" data-v="${q}" aria-pressed="${X.q === q}">${q === '7' ? '7' : nomCourt(q)}</button>`).join('')}<button data-a="dpage" data-v="galerie" aria-pressed="${!['M', 'm', '7'].includes(X.q)}">${['M', 'm', '7'].includes(X.q) ? 'Plus' : h(nomCourt(X.q))}</button></div>
  <div class="carte" style="margin-top:12px"><div class="l e" style="flex-wrap:nowrap"><p style="line-height:1.2"><b style="font-size:42px;font-weight:900;line-height:1">${h(acc.nom)}${b ? '/' + b.nom : ''}</b> <span style="font-size:18px;font-weight:650">${acc.qualite}, ${HUMEUR[X.q]}</span></p><button class="b" style="flex:none" data-a="decoute">Écouter</button></div>
    ${clavierRoles(acc, X.q, X.k)}${legende(acc, X.q)}${degresDe(acc.nom)}<p><b>${A.nomPos(X.q, X.k)}</b>, de gauche à droite : ${p.map(n => n.nom).join(', ')}.${b ? ` Main gauche : ${b.nom}.` : A.cinq(X.q) && X.k ? ` Main gauche : ${acc.r.nom}.` : ''}</p>${astuceHaut(X.pc, X.q, X.k)}${dt ? `<p>Doigts : droite ${dt[0]}, gauche ${dt[1]}.</p>` : ''}</div>
  ${nb > 1 ? `<div class="trois" role="group" aria-label="Position">${Array.from({ length: nb }, (_, k) => `<button data-a="dpos" data-v="${k}" aria-pressed="${X.k === k}"><b>${k ? A.cinq(X.q) ? 'Pos. ' + k : COURTES[k] : 'Fondam.'}</b>${clavierNomme(A.position(acc, k), teinte, -1, 7)}<span>${A.position(acc, k).map(n => n.nom).join(' ')}</span></button>`).join('')}</div>` : ''}
  ${acc.notes.length < 5 && nb > 1 ? `<div class="astuce">${avecVoix('f-voir', 'à voir', `<p><b>À voir.</b> À chaque position, une autre couleur passe en bas. Ce sont toujours les ${acc.notes.length} mêmes notes.</p>`)}</div>` : ''}
  <div class="deux">${nb > 1 ? '<button class="b" data-a="defiun">M’entraîner</button>' : ''}<button class="b v" data-a="apprendre" data-v="${X.pc}-${X.q}">Apprendre en 4 pas</button></div><button class="b c large" style="margin-top:8px" data-a="decoute" data-v="arpege">Écouter note par note</button>
  <details style="--c:#fff" class="plus"><summary>En savoir plus</summary><div>${avecVoix('fiche', acc.nom, `<p><b>Compte les touches.</b> ${acc.r.nom} ${A.pas(X.q).map(x => '+' + x).join(' ')}</p><p>${dansMesChants(X.pc, X.q)}</p>${jum.length ? `<p><b>Mêmes notes que</b> ${jum.map(x => h(x.nom)).join(', ')}.</p>` : ''}`)}<p><b>Où il sert.</b> ${g.u}</p><p><b>Sur les partitions.</b> ${A.ecritures(acc).map(h).join(', ')}</p>
    <label class="champ">Genre<select id="d-genre">${A.GROUPES.map(G => `<optgroup label="${G}">${options(A.GENRES.filter(q => A.G[q].g === G).map(q => [q, (M.QUALITES[q].s.trim() ? M.QUALITES[q].s.trim() + ' : ' : '') + M.QUALITES[q].n]), X.q)}</optgroup>`).join('')}</select></label>
    <label class="champ">Basse à la main gauche<select id="d-basse">${options([['', 'La fondamentale'], ...Array.from({ length: 12 }, (_, i) => [i, A.racine(i, 'M').nom])], X.basse)}</select></label></div></details>`;
}
// Apprendre un accord en 4 pas : regarder, écouter, jouer au piano, puis le retrouver sans aide.
const PAS = [['Regarde', '#D3FF3D'], ['Écoute', '#FF9F45'], ['Joue', '#FF8CC3'], ['De tête', '#8FD3FF']];
function vueApprendre() {
  const Y = X.app, { pc, q } = deux(Y.l[Y.i]), acc = A.faire(pc, q), p = A.position(acc, 0), dt = A.doigts(q, 0), fini = Y.verdict !== null, teinte = roleNote(acc, q), noms = p.map(n => n.nom);
  const consigne = [`Voici ${acc.nom}. ${noms[0]} est en bas${noms.length > 1 ? `, puis ${noms.slice(1).join(', puis ')}` : ''}. ${dt ? `Doigts de la main droite : ${dt[0]}.` : ''}`, `Écoute ${acc.nom} : toutes les notes ensemble, puis une par une. Un son ${HUMEUR[q]}.`, `Joue ${acc.nom} sur ton piano, 4 fois. Relève la main entre chaque fois.`, `Sans aide : touche les ${p.length} notes de ${acc.nom}, puis valide.`][Y.pas];
  const etat = new Map(); if (fini) { Y.touches.forEach(m => etat.set(m, [Y.verdict ? '#D3FF3D' : '#FF8CC3', ''])); if (!Y.verdict) p.forEach(n => etat.set(n.midi, ['#D3FF3D', n.nom])); } else Y.touches.forEach(m => etat.set(m, ['#FF9F45', '']));
  const de = 53, a = p.at(-1).midi > 72 ? 79 : 76;
  return `<div class="l e" style="margin-top:14px"><button class="b c" data-a="appquitter">Quitter</button><b>Accord ${Y.i + 1} sur ${Y.l.length}</b></div><ol class="quatre-pas">${PAS.map(([t, c], i) => `<li style="background:${i <= Y.pas ? c : '#fff'}"${i === Y.pas ? ' aria-current="step"' : ''}><b>${i < Y.pas ? '✓' : i + 1}</b>${t}</li>`).join('')}</ol>
  <div class="scene" style="background:${PAS[Y.pas][1]}"><p style="font-weight:700">${acc.qualite}</p><h1 class="geant">${h(acc.nom)}</h1>${avecVoix('app-' + Y.i + '-' + Y.pas, 'la consigne', `<p>${consigne}</p>`)}<div class="fond">${Y.pas < 3 ? clavierRoles(acc, q, 0) : clavierJeu(de, a, etat, fini ? 'note' : 'apptouche')}</div>${Y.pas === 0 ? legende(acc, q) : ''}
  ${fini ? `<p role="status" style="margin-top:12px;font-weight:750;font-size:18px">${Y.verdict ? 'Juste. Tu le connais.' : `Pas encore. Les bonnes notes : ${noms.join(', ')}.`}</p>` : ''}</div>
  <div class="deux">${Y.pas < 3 ? `<button class="b c" data-a="appson">${Y.pas === 1 ? 'Écouter' : 'Réécouter'}</button><button class="b" data-a="apppas">${['Pas suivant', 'Pas suivant', 'Je l’ai joué'][Y.pas]}</button>` : fini ? Y.verdict ? `<button class="b c" data-a="dvoir" data-v="${pc}-${q}">Ses renversements</button><button class="b" data-a="appsuite">${Y.i + 1 < Y.l.length ? 'Accord suivant' : 'Terminer'}</button>` : '<button class="b c" data-a="appvoir">Revoir l’accord</button><button class="b" data-a="appencore">Réessayer</button>' : `<button class="b c" data-a="appeffacer">Effacer</button><button class="b" data-a="appvalider"${Y.touches.length < p.length ? ' disabled' : ''}>${Y.touches.length < p.length ? `Encore ${p.length - Y.touches.length}` : 'Valider'}</button>`}</div><div class="carte" style="margin-top:8px"><p>${dansMesChants(pc, q)}</p></div>`;
}
const vueDico = () => X.page === 'fiche' ? vueFiche() : X.page === 'galerie' ? vueGalerie() : vueAccueilAccords();
// Révision : poser la position, reconnaître l'accord, ou le construire en comptant les touches.
function typeRevision(cle, n) { const { q, k } = A.deCle(cle), t = ['poser']; if (n > 1 && !A.cinq(q)) t.push('nommer'); if (n > 0 && k === 0) t.push('compter'); return t[Math.floor(Math.random() * t.length)]; }
// Série : ce qui est dû, puis deux accords nouveaux avec tous leurs renversements.
function serieAccords() {
  const ex = D.exos('dico'), j = D.jour(), sem = D.reglages().semestre, f = Object.keys(ex).filter(k => ex[k].r <= j && A.TOUTES.includes(k)).sort((a, b) => ex[a].r.localeCompare(ex[b].r) || ex[a].n - ex[b].n).slice(0, 10).map(k => [k, typeRevision(k, ex[k].n)]).sort(() => Math.random() - .5);
  const reste = A.TOUTES.filter(k => !ex[k]), pool = reste.some(k => A.G[A.deCle(k).q].s <= sem) ? reste.filter(k => A.G[A.deCle(k).q].s <= sem) : reste, pris = [];
  // Deux genres différents quand c'est possible : comparer aide à retenir.
  for (const k of pool) { const { pc, q } = A.deCle(k); if (!pris.some(x => x.q === q)) pris.push({ pc, q }); if (pris.length === 2) break; }
  for (const { pc, q } of pris) f.push(...pool.filter(k => k.startsWith(`${pc}-${q}-`)).map(k => [k, 'poser']));
  if (f.length < 6) f.push(...Object.keys(ex).filter(k => A.TOUTES.includes(k) && !f.some(x => x[0] === k)).sort((a, b) => ex[a].n - ex[b].n).slice(0, 6 - f.length).map(k => [k, typeRevision(k, 2)]));
  return f;
}
function defi(f) { Object.assign(X, { file: f, i: 0, bons: 0 }); poserAccord(); dessiner(true); }
function poserAccord() {
  const [cle, type, repris] = X.file[X.i], { pc, q, k } = A.deCle(cle), acc = A.faire(pc, q), x = { cle, type, acc, k, p: A.position(acc, k), repris };
  // Accord de 5 notes : il faut un clavier plus large.
  x.large = acc.notes.length === 5 && k === 0; if (!x.large && x.p[0].midi < 60) x.p = x.p.map(n => ({ ...n, midi: n.midi + 12 }));
  if (type === 'nommer') { const proches = A.GENRES.filter(g => g !== q && A.G[g].s !== undefined && A.G[g].s <= Math.max(1, A.G[q].s)), bonnes = A.jumeaux(pc, q).map(y => y.pc + '-' + y.q), o = new Set([pc + '-' + q]); while (o.size < 4) { const c = Math.random() < .6 ? `${pc}-${proches[Math.floor(Math.random() * proches.length)]}` : `${(pc + [3, 4, 5, 7, 8, 9][Math.floor(Math.random() * 6)]) % 12}-${q}`; if (!bonnes.includes(c)) o.add(c); } x.options = [...o].sort(() => Math.random() - .5); }
  Object.assign(X, { x, touches: [], verdict: null, choisi: null, indice: !D.exos('dico')[cle] });
}
function juge(ok) {
  X.verdict = ok; if (ok) X.bons++; const x = X.x;
  if (!x.repris) D.noterExo(x.cle, ok, D.jour(), 'dico');
  if (!ok && !x.repris) X.file.push([x.cle, 'poser', true]);
  Metro.audio(); if (x.p.length < x.acc.notes.length) Metro.note(36 + x.acc.pc, Metro.maintenant + .15, 2, .24); x.p.forEach(n => Metro.note(n.midi, Metro.maintenant + .15, 1.8, .16)); dessiner(); $('#suite')?.scrollIntoView({ block: 'nearest' }); direSeul('dc-' + X.i);
}
function vueDefi() {
  const x = X.x, fini = X.verdict !== null, dt = A.doigts(x.acc.q, x.k), reste = x.p.length - X.touches.length, sansBasse = x.p.length < x.acc.notes.length, compter = x.type === 'compter', e = new Map(), dec = fini || x.type === 'nommer' ? x.p.map(n => n.midi) : [], ch = X.retour && D.lire(X.retour);
  // La correction s'affiche dans l'octave jouée quand elle est juste.
  if (fini && X.verdict && x.type !== 'nommer') X.touches.forEach(m => e.set(m, ['#D3FF3D', ''])); else { if (fini) X.touches.forEach(m => e.set(m, ['#FF8CC3', ''])); dec.forEach(m => e.set(m, ['#D3FF3D', ''])); if (!fini) X.touches.forEach(m => e.set(m, ['#FF9F45', ''])); }
  const nomme = `<b style="font-size:34px;line-height:1.1;display:block">${h(x.acc.nom)}</b><span>${h(A.ecritures(x.acc)[0])} sur les partitions</span>`;
  return `<div class="l e"><button class="b c" data-a="dquitter">Quitter</button><b>${X.i + 1} sur ${X.file.length}</b></div>${ch && !ch.supprime ? `<p class="petit" style="margin-top:10px">Accords de ${h(ch.titre)}</p>` : ''}
  <h1 style="font-size:28px;margin:18px 0 10px">${compter ? 'Compte les touches' : x.type === 'poser' ? A.nomPos(x.acc.q, x.k) : 'Quel est cet accord ?'}</h1>${x.type === 'poser' || fini ? nomme : compter ? `<b style="font-size:34px;line-height:1.1;display:block">${x.acc.r.nom} ${A.pas(x.acc.q).map(v => '+' + v).join(' ')}</b><p style="margin-top:8px">Pars de ${x.acc.r.nom}. +1 est la touche voisine, noire ou blanche. Chaque nombre part de la note d'avant.</p>` : ''}${sansBasse && !fini ? `<p style="margin-top:10px">Main gauche : <b>${x.acc.r.nom}</b>. Touche seulement les 4 notes de la main droite.</p>` : ''}
  ${!fini && x.type === 'poser' ? X.indice ? `<p style="margin-top:10px">Notes ${sansBasse ? 'à droite' : 'de l\'accord'} : <b>${(sansBasse ? x.acc.notes.slice(1) : x.acc.notes).map(n => n.nom).join(', ')}</b>. ${x.k ? `Note la plus grave : <b>${x.acc.notes[x.k].nom}</b>.` : 'La fondamentale est en bas.'}</p>` : '<button class="b c" style="margin-top:12px" data-a="dindice">Voir les notes</button>' : ''}
  ${x.large ? clavierJeu(53, 79, e) : clavierJeu(60, 83, e)}
  ${fini ? `<div class="carte" style="margin-top:14px" id="suite"><h2 style="margin:0" role="status">${X.verdict ? 'Juste' : 'Pas encore'}</h2>${Voix.dispo ? bVoix('dc-' + X.i, 'la correction') : ''}${jaugeBut()}<div data-texte="dc-${X.i}"><p style="margin-top:8px">${h(x.acc.nom)}, ${A.nomPos(x.acc.q, x.k).toLowerCase()} : <b>${x.p.map(n => n.nom).join(', ')}</b>.</p>${sansBasse ? astuceHaut(x.acc.pc, x.acc.q, x.k) : `<p>Compte : ${x.acc.r.nom} ${A.pas(x.acc.q).map(v => '+' + v).join(' ')}.</p>`}${dt ? `<p>Doigts : droite ${dt[0]}${sansBasse ? '' : `, gauche ${dt[1]}`}.</p>` : ''}<p style="margin-top:8px"><b>Au piano.</b> ${sansBasse ? `Joue ${x.acc.r.nom} grave à gauche, puis ces 4 notes à droite. 4 fois.` : x.large ? `Trop large pour une main. Joue ${x.acc.r.nom} à gauche et les 4 autres notes à droite.` : 'Joue-le 4 fois à droite, puis 4 fois à gauche, sans regarder la dernière fois.'}</p></div><button class="b" style="width:100%;margin-top:14px" data-a="dsuivant">Joué, ${X.i + 1 < X.file.length ? 'suivant' : 'terminer'}</button></div>`
    : x.type === 'nommer' ? `<div class="choixac">${x.options.map(o => { const [pc, q] = o.split('-'); return `<button data-a="dchoix" data-v="${o}">${h(A.faire(+pc, q).nom)}</button>`; }).join('')}</div>`
    : `<div class="l" style="margin-top:14px"><button class="b" style="flex:1;min-height:56px;font-size:18px" data-a="dvalider"${reste ? ' disabled' : ''}>${reste ? `Encore ${reste}` : 'Valider'}</button><button class="b c" style="min-height:56px" data-a="deffacer">Effacer</button></div><p class="petit" style="margin-top:10px">Joue dans l'octave que tu veux. Touche une note pour l'enlever.</p>`}`;
}

/* Trouver le ton d'un chant */
const NOTES_TON = ['Do', 'Ré♭', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
const ajoutAccord = () => `<div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px"><select id="t-racine" aria-label="Note">${options(NOTES_TON.map((x, i) => [i, x]), T.racine)}</select><select id="t-q" aria-label="Genre d'accord">${options([['', 'majeur'], ['m', 'mineur'], ['7', 'septième'], ['m7', 'mineur 7'], ['maj7', 'majeur 7'], ['°', 'diminué']], T.q)}</select></div><button class="b" style="margin-top:10px" data-a="tajout">Ajouter l'accord</button>`;
const nomTon = (t, mineur) => mineur ? M.degre(t, 5).nom + ' mineur' : t.nom + ' majeur';
function vueTon() {
  if (T.mode === 'gamme') return vueGammeChant(); if (T.mode === 'oreille') return vueTonOreille();
  const x = M.expliquerTon(T.liste), saisie = `<div class="carte" style="margin-top:14px"><h3>Trouver le ton d'un chant</h3><p class="doux" style="margin:4px 0 12px">Ajoute les accords que tu entends, dans l'ordre. L'appli t'explique comment trouver.</p>${ajoutAccord()}${T.liste.length ? `<div class="suite" style="margin-top:12px">${T.liste.map((y, i) => `<button style="background:var(--clair);flex:0 0 auto;padding:0 14px" data-a="tote" data-v="${i}" aria-label="Retirer ${h(y)}">${h(y)}&nbsp;×${x ? Chant.petitDegre(M.degreDe(y, x.mineur ? x.relatif : x.ton.nom, x.mineur)) : ''}</button>`).join('')}</div><button class="b c" style="background:var(--clair);margin-top:10px" data-a="tvide">Tout effacer</button>` : ''}</div>`;
  if (!x) return saisie + `<div class="carte" style="margin-top:10px;background:var(--citron)"><h3>Tu ne connais aucun accord ?</h3><p style="margin:4px 0 12px">Trouve le ton avec ton oreille, en 4 étapes.</p><button class="b" data-a="toreille">Trouver à l'oreille</button></div><div class="carte">${avecVoix('ton-0', 'l’explication', '<p><b>Le ton, c’est la maison du chant.</b> C’est la note et l’accord où le chant se repose. Le dernier accord est souvent celui du ton.</p><p style="margin-top:8px"><b>La gamme, ce sont les 7 notes de cette maison.</b> Quand tu connais le ton, tu connais la gamme et les accords du chant.</p>')}</div>`;
  const t = x.ton, V = (t.i + 1) % 12, IV = (t.i + 11) % 12, plusieurs = x.possibles.length > 1, roles = {}, mineurs = {};
  if (plusieurs) x.possibles.forEach(p => { roles[p.i] = [p === t ? '#141216' : '#FF9F45', x.seuls > 1 ? 'possible' : 'il est ' + M.degreDans(T.liste[0], p), p === t ? '#D3FF3D' : '#141216']; });
  else { roles[t.i] = ['#141216', 'I', '#D3FF3D']; roles[IV] = ['#FF9F45', 'IV']; roles[V] = ['#FF8CC3', 'V']; x.places.forEach(d => { if ([1, 2, 5].includes(d)) mineurs[(t.i + { 1: 11, 5: 0, 2: 1 }[d]) % 12] = ['#B983FF', { 1: 'ii', 2: 'iii', 5: 'vi' }[d]]; }); }
  const liste = [...new Set(T.liste)].join(', '), titre = plusieurs ? `${h(liste)} ${x.seuls > 1 ? 'ne suffisent' : 'seul ne suffit'} pas` : x.possibles.length ? `Ton : ${nomTon(t, x.mineur)}` : `Sans doute ${nomTon(t, x.mineur)}`;
  return saisie + `<div class="carte" style="background:var(--citron);margin-top:10px">${avecVoix('ton-1', 'le résultat', `<h2 style="margin:0;font-size:26px">${titre}</h2><p style="margin-top:4px">${plusieurs ? `${x.seuls > 1 ? 'Ces accords existent' : 'Cet accord existe'} dans <b>${x.possibles.length} tons</b> : ${x.possibles.map(p => p.nom).join(', ')}. Sur le cercle, ils sont voisins.` : `Tes accords : <b>${x.degres.join(', ')}</b>.`}</p>`)}<div style="margin-top:10px">${cercleRoles(roles, mineurs, plusieurs ? liste.length < 7 ? liste : `${x.possibles.length} tons` : x.mineur ? x.relatif + 'm' : t.nom, plusieurs ? `${x.possibles.length} tons possibles` : t.armure, '')}</div></div>
  ${x.choix.length ? `<div class="carte" style="margin-top:10px"><h3>Quels accords entends-tu aussi ?</h3><p class="petit doux">Touche la bonne ligne : l'appli ajoute ces accords.</p>${x.choix.map(c => `<div class="lb"><span>Avec <b>${c.accords.join(' et ')}</b></span><button class="b" data-a="tplus" data-v="${c.accords.join(' ')}" aria-label="J'entends ${c.accords.join(' et ')} : ton de ${c.ton.nom}">Ton de ${c.ton.nom}</button></div>`).join('')}</div>` : ''}
  ${x.raisons.length ? `<div class="carte" style="margin-top:10px"><div class="l e"><h2 style="margin:0;font-size:22px">${plusieurs ? 'Ce que tu sais déjà' : 'Comment on le sait'}</h2>${bVoix('ton-2', 'les raisons')}</div><div data-texte="ton-2">${x.raisons.map(([a, b], i) => `<div class="idx"><b class="muet">${i + 1}</b><p><b>${h(a)}</b> ${h(b)}</p></div>`).join('')}</div></div>` : ''}
  <div class="deux">${plusieurs ? '' : `<button class="b" data-a="tgamme" data-v="${t.i}${x.mineur ? 'm' : ''}">Voir la gamme</button>`}<button class="b c" data-a="toreille">Vérifier à l'oreille</button></div><button class="b c large" style="margin-top:8px" data-a="tvoir" data-v="${t.i}">Jouer dans ce ton</button>`;
}
// Gamme du chant : ses notes, et comment vérifier avec les tons voisins.
function vueGammeChant() {
  const t = M.TONS[T.ton], v = M.verifierTon(t), nom = nomTon(t, T.mineur), g = T.mineur ? (() => { const i = v.gamme.findIndex(n => n.nom === M.degre(t, 5).nom), l = v.gamme.slice(0, 7); return M.position({ notes: [...l.slice(i), ...l.slice(0, i), l[i]].map(n => ({ pc: n.midi % 12, nom: n.nom })) }, 0); })() : v.gamme, un = g[0], noires = [...new Set(g.map(n => n.nom))].filter((_, i) => [1, 3, 6, 8, 10].includes(g[i].midi % 12));
  const bn = (pc, n) => `<button class="b c nb" data-a="note" data-v="${(pc % 12) + (pc % 12 < 5 ? 72 : 60)}" aria-label="Jouer ${n}">${n}</button>`;
  return `<button class="b c" style="margin-top:14px" data-a="tretour">Retour au ton</button><h1 style="font-size:30px;margin:16px 0 8px">La gamme du chant</h1>${avecVoix('gc-1', 'l’explication', `<p>Le ton est <b>${nom}</b>. Le chant utilise donc surtout ces 7 notes : <b>${g.slice(0, 7).map(n => n.nom).join(', ')}</b>.</p>`)}
  <div class="carte" style="margin-top:12px"><h3>Gamme de ${nom}</h3><div style="margin-top:8px">${clavierNomme(g, '#D3FF3D', un.midi % 12, 8, true)}</div><p style="margin-top:6px">${noires.length ? `<b>${noires.length} touche${noires.length > 1 ? 's' : ''} noire${noires.length > 1 ? 's' : ''}</b> : ${noires.join(', ')}.` : '<b>Aucune touche noire.</b>'} Le point montre ${un.nom}.</p><button class="b large" data-a="tecoute">Écouter la gamme</button></div>
  <div class="carte"><div class="l e"><h2 style="margin:0;font-size:21px">Vérifie avec le chant</h2>${bVoix('gc-2', 'comment vérifier')}</div><div data-texte="gc-2"><div class="idx"><b class="muet">1</b><div><p>Mets le chant. Joue <b>${un.nom}</b> grave et tiens la note. Le chant se repose dessus ? C'est bon signe.</p><div class="l muet">${bn(un.midi, un.nom)}</div></div></div>${v.essais.map((e, i) => `<div class="idx"><b class="muet">${i + 2}</b><div><p>Joue <b>${e.juste.nom}</b>, puis <b>${e.autre.nom}</b>. Si ${e.juste.nom} sonne juste, tu es dans le bon ton. Si ${e.autre.nom} sonne mieux, essaie le ton de ${e.ton.nom}.</p><div class="l muet">${bn(e.juste.pc, e.juste.nom)}${bn(e.autre.pc, e.autre.nom)}<button class="b c nb" data-a="tgamme" data-v="${e.ton.i}">Ton de ${e.ton.nom}</button></div></div></div>`).join('')}</div></div>
  <div class="carte">${avecVoix('gc-3', 'le conseil', `<p><b>Pour répondre au chant sans fausse note.</b> Pentatonique : <b>${v.penta.map(n => n.nom).join(', ')}</b>. Elle évite les deux notes qui frottent.</p>`)}</div><button class="b c large" data-a="tvoir" data-v="${T.ton}">Jouer dans ce ton</button>`;
}
// Trouver le ton sans connaître les accords : note de repos, majeur ou mineur, puis vérification.
const ETAPES_TON = ['Écoute le chant jusqu’à la fin', 'Cherche la note de repos', 'Majeur ou mineur ?', 'Vérifie avec 3 accords'];
function vueTonOreille() {
  const i = T.pas, r = T.repos, n = r === null ? '' : NOTES_TON[r % 12], maj = r === null ? null : A.faire(r % 12, 'M'), min = r === null ? null : A.faire(r % 12, 'm'), t = r === null ? null : tonOreille();
  const corps = [() => `<p>Mets ton chant. Écoute surtout la fin. Garde la <b>dernière note chantée</b> dans ta tête, ou fredonne-la.</p>`,
    () => `<p>Chante la <b>dernière note</b> du chant et garde-la. Touche les notes ici, jusqu'à trouver la même.</p>`,
    () => `<p>Joue les deux accords. Lequel va avec la fin du chant ? <b>Majeur</b> sonne clair. <b>Mineur</b> sonne plus sombre.</p>`,
    () => `<p>Joue ces 3 accords pendant le chant. Ils tombent juste ? Ton ton est trouvé : <b>${nomTon(t, T.mineur)}</b>.</p>`][i]();
  const acc = (a, q, c) => { const x = A.faire(a, q); return `<button class="tu" style="background:${c}" data-a="tjoue" data-v="${a}-${q}" aria-label="Jouer ${h(x.nom)}"><span><b>${h(x.nom)}</b><small>${x.notes.map(y => y.nom).join(' ')}</small></span></button>`; };
  const outil = [() => '', () => `${clavierJeu(60, 77, new Map(r === null ? [] : [[r, ['#D3FF3D', n]]]), 'trepos')}${r === null ? '' : `<p class="note-ok" role="status">Tu as choisi <b>${n}</b>. Le ton est sans doute ${n} majeur ou ${n} mineur.</p>`}`,
    () => `<div class="gca" style="margin-top:12px">${acc(r % 12, 'M', '#D3FF3D')}${acc(r % 12, 'm', '#B983FF')}</div><p style="margin-top:8px">Une seule note change : <b>${maj.notes[1].nom}</b> ou <b>${min.notes[1].nom}</b>.</p>${seg('tgenre', [['M', 'Majeur'], ['m', 'Mineur']], T.mineur ? 'm' : 'M', 'Majeur ou mineur')}`,
    () => `<div class="trois" style="margin-top:12px">${[[0, '#D3FF3D'], [5, '#FF9F45'], [7, '#FF8CC3']].map(([d, c]) => acc((r + d) % 12, T.mineur && d !== 7 ? 'm' : 'M', c)).join('')}</div><button class="b v large" data-a="tgamme" data-v="${t.i}${T.mineur ? 'm' : ''}">Ça colle : voir la gamme</button><button class="b c large" style="margin-top:8px" data-a="tpas" data-v="1">Ça frotte : chercher une autre note</button>`][i]();
  return `<button class="b c" style="margin-top:14px" data-a="tretour">Retour au ton</button><h1 style="font-size:30px;margin:16px 0 8px">Trouver le ton à l'oreille</h1><p>Pas à pas, avec ton chant et ton piano.</p><div class="carte" style="margin-top:12px"><div class="l e"><b>Étape ${i + 1} sur 4</b></div><div style="display:flex;margin:8px 0 12px;--j:var(--noir)">${jauge(25 * (i + 1), 'Étapes')}</div>${avecVoix('to-' + i, 'la consigne', `<h2 style="margin:0 0 6px;font-size:24px">${ETAPES_TON[i]}</h2>${corps}`)}${outil}${i < 3 ? `<button class="b large" data-a="tpas" data-v="${i + 1}"${i === 1 && r === null ? ' disabled' : ''}>Étape suivante</button>` : ''}</div>
  <div class="carte">${ETAPES_TON.map((e, k) => `<button class="idx et${k === i ? ' ici' : ''}" data-a="tpas" data-v="${k}"${k > 1 && r === null ? ' disabled' : ''}><b style="${k < i ? 'background:var(--citron);color:var(--noir)' : ''}">${k < i ? '✓' : k + 1}</b><span>${e}</span></button>`).join('')}</div>`;
}
// Ton majeur du cercle : celui de la note trouvée, ou le relatif si le chant est mineur.
const tonOreille = () => M.TONS.find(t => t.pc === (T.repos + (T.mineur ? 3 : 0)) % 12);

/* Métronome */
const RYTHMES = [['4/4', { temps: 4, unite: 4, accents: [2, 1, 1, 1], sous: 1 }], ['3/4, valse', { temps: 3, unite: 4, accents: [2, 1, 1], sous: 1 }], ['6/8', { temps: 6, unite: 8, accents: [2, 1, 1, 2, 1, 1], sous: 1 }], ['12/8, gospel', { temps: 12, unite: 8, accents: [2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1], sous: 1 }],
  ['Reggae', { temps: 4, unite: 4, accents: [1, 1, 2, 1], sous: 2, swing: 50 }], ['Swing jazz', { temps: 4, unite: 4, accents: [1, 2, 1, 2], sous: 2, swing: 66 }]];
function vueMetro() {
  const r = Metro.r, o = (k, t) => `<label class="choix"><input type="checkbox" data-c="metro" data-v="${k}" id="m-${k}"${r[k] ? ' checked' : ''}>${t}</label>`, sel = (k, l) => `<select data-m="${k}" id="m-${k}">${options(l, r[k])}</select>`, suite = (a, b, t = '') => Array.from({ length: b - a + 1 }, (_, i) => [a + i, a + i + t]);
  return `<h1 style="font-size:30px">Métronome</h1><div class="bpm" id="bpm" aria-live="off">${r.bpm}</div><p style="text-align:center;font-weight:650;margin-top:8px"><span id="tnom">${Metro.nomTempo(r.bpm)}</span>, ${r.unite === 8 ? 'croches' : 'battements'} par minute</p>
  <input type="range" id="m-bpm" min="20" max="300" value="${r.bpm}" aria-label="Tempo">
  <div class="seg">${[-5, -1, 1, 5].map(x => `<button data-a="bpm" data-v="${x}">${x > 0 ? '+' : '−'}${Math.abs(x)}</button>`).join('')}</div>
  <div class="l" style="margin-top:10px"><button class="b" style="flex:2;min-height:64px;font-size:20px;border-radius:32px" data-a="metro">${Metro.etat.joue ? 'Arrêter' : 'Démarrer'}</button><button class="b c" style="flex:1;min-height:64px;border-radius:32px" data-a="taper">Taper</button></div>
  <p id="info" style="text-align:center;font-weight:650;min-height:24px;margin-top:10px"></p>
  <div class="temps" role="group" aria-label="Temps de la mesure">${r.accents.map((a, i) => `<button data-a="accent" data-v="${i}" style="--f:${a}" aria-label="Temps ${i + 1} : ${['muet', 'normal', 'fort'][a]}">${i + 1}</button>`).join('')}</div><p class="aide" style="text-align:center">Touche un temps : fort, normal ou muet</p>
  <h2>Rythmes prêts</h2><div class="l">${RYTHMES.map((x, i) => `<button class="b c" data-a="rythme" data-v="${i}">${x[0]}</button>`).join('')}</div>
  <h2 class="plus">Mes réglages</h2><div class="l plus">${D.rythmes().map(x => `<span class="l" style="gap:2px"><button class="b" data-a="mien" data-v="${x.id}">${h(x.nom)}</button><button class="b c r" data-a="oter" data-v="${x.id}" aria-label="Supprimer ${h(x.nom)}">×</button></span>`).join('')}<button class="b c" data-a="garder">Garder ce réglage</button></div>
  <h2 class="plus">Mesure et son</h2><div class="carte plus"><div style="display:grid;grid-template-columns:1fr 1fr;gap:0 10px"><label class="champ" style="margin-top:0">Temps${sel('temps', suite(1, 12))}</label><label class="champ" style="margin-top:0">Unité${sel('unite', [[4, 'Noire'], [8, 'Croche']])}</label><label class="champ">Entre les temps${sel('sous', [[1, 'Rien'], [2, '2 notes'], [3, '3 notes, triolet'], [4, '4 notes']])}</label><label class="champ">Son${sel('son', [['bois', 'Bois'], ['clic', 'Clic'], ['cloche', 'Cloche'], ['tambour', 'Tambour']])}</label></div>
  ${r.sous === 2 || r.sous === 4 ? `<label class="champ">Swing : <span id="v-swing">${r.swing}</span> %<input type="range" data-m="swing" id="m-swing" min="50" max="75" value="${r.swing}"></label>` : ''}<label class="champ">Volume : <span id="v-volume">${r.volume}</span> %<input type="range" data-m="volume" id="m-volume" min="0" max="100" value="${r.volume}"></label></div>
  <h2 class="plus">S'entraîner</h2><div class="carte plus">${o('decompte', 'Une mesure pour se préparer')}${o('vibre', 'Vibrer, si le téléphone le permet')}</div>
  <div class="carte plus">${o('accel', 'Accélérer petit à petit')}${r.accel ? `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px"><label class="champ">Ajouter${sel('accelPas', [1, 2, 3, 4, 5, 8, 10].map(x => [x, '+' + x]))}</label><label class="champ">Toutes les${sel('accelMesures', [1, 2, 4, 8, 12, 16].map(x => [x, x + ' mes.']))}</label><label class="champ">Jusqu'à<input type="number" inputmode="numeric" data-m="accelBut" id="m-accelBut" min="20" max="300" value="${r.accelBut}"></label></div>` : ''}</div>
  <div class="carte plus">${o('silence', 'Mesures muettes, pour tester ton rythme')}${r.silence ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="champ">Jouées${sel('silenceJoue', suite(1, 8))}</label><label class="champ">Muettes${sel('silenceMuet', suite(1, 8))}</label></div>` : ''}</div>
  <div class="carte plus"><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="champ" style="margin-top:0">Polyrythmie${sel('poly', [[0, 'Aucune'], ...suite(2, 9).map(([v]) => [v, v + ' contre ' + r.temps])])}</label><label class="champ" style="margin-top:0">Arrêt après${sel('minuterie', [[0, 'Jamais'], ...[1, 2, 5, 10, 15, 20, 30, 60].map(x => [x, x + ' min'])])}</label></div></div>`;
}

/* Parcours */
const SAUVE = { compte: 'Sauvegardé dans ton compte.', local: 'Sauvegardé sur cet appareil.', attente: 'Sauvegardé sur cet appareil. Copie dans ton compte en attente.', erreur: 'Sauvegarde impossible ici. Copie tes données maintenant.' };
/* Objectifs du parcours : jauges, page d'un objectif, notes à lire et oreille */
const O = Objectifs, etatEleve = () => ({ dico: D.exos('dico'), cahier: D.exos(), gestes: D.gestes(), chants: D.chants(), acquis: D.acquis(), essais: D.essais(), culte: D.culte().ids, jour: D.jour() });
const jauge = (pc, nom) => `<div class="jg" role="progressbar" aria-label="${h(nom)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}"><i style="width:${pc}%"${pc ? '' : ' class="z"'}></i></div>`;
const compte = m => `${m.n} sur ${m.sur} ${m.u}`;
const caseFini = (id, t) => `<label class="choix"><input type="checkbox" data-c="acquis" data-v="${id}" id="${id}"${D.acquis()[id] ? ' checked' : ''}><span>${t}</span></label>`;
function carteBut(id, e) {
  const o = O.lire(id), m = O.mesure(id, e);
  return `<div class="bt" id="b-${id}">${caseFini(id, `<b>${o.genre}</b> ${h(o.nom)}`)}<div class="j">${jauge(m.pc, o.nom)}<b>${m.pc} %</b></div><div class="p"><span>${compte(m)}</span><button class="b${m.pc === 100 ? ' c' : ''}" data-a="but" data-v="${id}" aria-label="${m.pc === 100 ? 'Refaire' : 'Aller aux exercices'} : ${h(o.nom)}">${m.pc === 100 ? 'Refaire' : 'Aller aux exercices'}</button></div></div>`;
}
function vueSemestres() {
  const r = D.reglages(), e = etatEleve(), ac = D.acquis(), col = ['#D3FF3D', '#EAFFA0', '#B983FF', '#DCC2FF', '#FF9F45', '#FFCB96'], ouvert = E.sem ?? r.semestre;
  return `<h2>Les 6 semestres</h2><p style="margin:-2px 0 4px">La jauge monte à chaque exercice réussi. Coche quand tu sais aussi le faire au piano.</p>${Programme.semestres.map((s, i) => { const n = O.ids(i).filter(id => ac[id]).length, pc = O.semestre(i, e);
    return `<details class="sem" style="--c:${col[i]}"${i === ouvert ? ' open' : ''}><summary>${i + 1}. ${h(s.t)}<span class="tt">${jauge(pc, 'Semestre ' + (i + 1))}<b>${pc} %</b></span><span class="petit">${n} sur ${s.buts.length} cochés</span></summary><div>${O.ids(i).map(id => carteBut(id, e)).join('')}</div></details>`; }).join('')}`;
}
// Petite jauge montrée dans la correction d'un exercice lancé depuis un objectif.
function jaugeBut() {
  if (!E.but) return ''; const m = O.mesure(E.but, etatEleve());
  return `<div class="jb"><div class="l e"><b>${m.pc === 100 ? 'Objectif atteint' : 'Ton objectif'}</b><b class="pc">${m.pc} %</b></div>${jauge(m.pc, 'Ton objectif')}<p>${compte(m)}</p></div>`;
}
// Bandeau sur les autres écrans, pour revenir à l'objectif.
function bandeau() {
  if (!E.but || E.vue === 'parcours' || (E.vue === 'cercle' && (X.file || K.mode === 'exo')) || (E.vue === 'chants' && W.sous === 'guide')) return '';
  const o = O.lire(E.but), pc = O.mesure(E.but, etatEleve()).pc; return `<button class="bandeau" data-a="but" data-v="${E.but}" aria-label="Retour à l'objectif : ${h(o.nom)}, ${pc} %"><span>Retour à l'objectif</span>${jauge(pc, o.nom)}<b>${pc} %</b></button>`;
}
const rond = (n, sur) => `<span class="rd" aria-hidden="true">${Array.from({ length: sur }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`;
function listeBut(o, m) {
  const groupes = [...new Set(m.liste.map(x => x.g))];
  if (o.lance === 'dico' && m.liste.length <= 15) { const noms = [...new Set(m.liste.map(x => x.t))];
    return `<div class="gb" style="grid-template-columns:48px repeat(3,1fr)"><span></span>${['Fondam.', '1er renv.', '2e renv.'].map(t => `<small>${t}</small>`).join('')}${noms.map(t => `<b>${h(t)}</b>${m.liste.filter(x => x.t === t).map(x => `<span role="img" aria-label="${h(t)}, ${POSITIONS[x.k].toLowerCase()} : ${x.n} sur ${x.sur}">${rond(x.n, x.sur)}</span>`).join('')}`).join('')}</div>`; }
  if (o.lance === 'notes') return groupes.map(g => `<p style="margin-top:12px"><b>${g}</b></p><div class="gb" style="grid-template-columns:repeat(6,1fr)">${m.liste.filter(x => x.g === g).map(x => `<span class="nt" role="img" aria-label="${x.t} : ${x.n} sur ${x.sur}"><b>${x.t}</b>${rond(x.n, x.sur)}</span>`).join('')}</div>`).join('');
  if (o.lance === 'oreille') { const d = D.essais()['oreille-' + o.jeu]?.d || ''; return o.jeu === 'melodie' ? `<p style="margin-top:12px"><b>Record : ${m.n} note${m.n > 1 ? 's' : ''}.</b> But : 8.</p>` : `<p style="margin-top:12px"><b>Tes 10 dernières réponses.</b> Vert : juste. Rose : faux.</p><div class="dix" role="img" aria-label="${d ? [...d].filter(c => c === '1').length + ' justes sur ' + d.length : 'aucune réponse'}">${Array.from({ length: 10 }, (_, i) => `<i${d[i] ? ` class="${d[i] === '1' ? 'ok' : 'non'}"` : ''}></i>`).join('')}</div>`; }
  if (o.lance) return groupes.map(g => { const l = m.liste.filter(x => x.g === g), n = l.reduce((t, x) => t + x.n, 0), sur = l.reduce((t, x) => t + x.sur, 0); return `<div class="lg2"><span>${h(g.replace(/^./, c => c.toUpperCase()))}</span>${jauge(Math.floor(100 * n / sur), g)}<b>${n}/${sur}</b></div>`; }).join('');
  const vides = m.liste.filter(x => x.vide).length;
  return m.liste.filter(x => !x.vide).map(x => `<div class="lb">${x.coche ? `<label class="choix"><input type="checkbox" data-c="${x.coche[0]}" data-v="${x.coche[1]}" id="l-${x.coche[1]}"${x.n ? ' checked' : ''}><span>${h(x.t)}</span></label>` : `<span><b>${h(x.t)}</b><br><span class="petit">${x.n >= 1 ? 'Réussi' : x.n ? Math.floor(x.n * 100) + ' %' : 'À faire'}</span></span>`}${x.go ? `<button class="b c" data-a="${x.go[0]}" data-v="${h(x.go[1])}" aria-label="${x.go[0] === 'oclic' ? 'Lancer le clic' : 'Ouvrir'} : ${h(x.t)}">${x.go[0] !== 'oclic' ? 'Ouvrir' : Metro.etat.joue ? 'Arrêter' : 'Clic'}</button>` : ''}</div>`).join('') + (vides ? `<div class="lb"><span>Il manque <b>${vides} chant${vides > 1 ? 's' : ''}</b> dans ta liste.</span><button class="b c" data-a="nouveau">Ajouter</button></div>` : '');
}
function vueBut() {
  if (Q.type) return Q.type === 'notes' ? vueNote() : vueOreilleBut();
  const o = O.lire(E.but), m = O.mesure(E.but, etatEleve()), suivant = O.ids(o.s).find(id => id !== o.id && O.mesure(id, etatEleve()).pc < 100), fini = m.pc === 100;
  return `<button class="b c" data-a="butfin">Retour au parcours</button><h1 style="font-size:28px;margin-top:18px">${h(o.nom)}</h1>
  <div class="gros-j"><p><b>${m.pc} %</b> <span>${compte(m)}</span></p>${jauge(m.pc, o.nom)}</div>
  ${o.lance ? `<button class="b ${fini ? 'c' : 'v'} large" data-a="butlancer">${fini ? 'Refaire une série' : m.n ? 'Continuer' : 'Commencer'}</button>` : o.etapes && !m.liste.some(x => x.go) || o.chants ? `<button class="b ${fini ? 'c' : 'v'} large" data-a="butchants">Aller à mes chants</button>` : ''}
  <div class="carte" style="margin-top:12px">${avecVoix('but-' + o.id, 'la consigne', `<p><b>${o.faire}</b></p>`)}${o.pas?.some(x => x[1]?.[0] === 'oclic') ? '<p id="info" role="status" style="font-weight:650;min-height:24px;margin-top:8px"></p>' : ''}${listeBut(o, m)}</div>
  <div class="carte">${caseFini(o.id, '<b>Fini.</b> Je sais aussi le faire sur mon piano')}</div>
  ${fini && suivant ? `<div class="carte" style="background:var(--citron)"><p><b>Objectif atteint.</b> Le suivant : ${h(O.lire(suivant).nom)}</p><button class="b" style="margin-top:12px" data-a="but" data-v="${suivant}">Aller aux exercices</button></div>` : ''}`;
}
const NOMS7 = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
// Portée dessinée ici : clé, note et petite ligne si besoin.
function portee(clef, midi) {
  const y = 124 - 8 * O.place(clef, midi), haut = y <= 92, sup = y >= 140 ? 140 : y <= 44 ? 44 : 0;
  const cle = clef === 'sol' ? '<path d="M42 111c-7-1-9-12 1-14 12-2 18 10 11 18-9 10-29 5-30-10-1-17 26-29 26-49 0-9-8-10-11 1-3 14 9 58 9 76 0 13-16 13-16 4" fill="none" stroke="#141216" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="34" cy="136" r="4.500"/>'
    : '<circle cx="28" cy="77" r="6"/><path d="M23 74c1-12 30-17 31 6 0 18-15 31-34 38" fill="none" stroke="#141216" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="68" r="3.500"/><circle cx="64" cy="84" r="3.500"/>';
  return `<svg class="portee" viewBox="0 24 320 136" role="img" aria-label="Une note en clé de ${clef}">${[60, 76, 92, 108, 124].map(v => `<path d="M6 ${v}H314" stroke="#141216" stroke-width="2"/>`).join('')}${cle}${sup ? `<path d="M176 ${sup}H216" stroke="#141216" stroke-width="2"/>` : ''}<ellipse cx="196" cy="${y}" rx="11" ry="8" transform="rotate(-18 196 ${y})"/><path d="M${haut ? 186 : 206} ${y}V${haut ? y + 52 : y - 52}" stroke="#141216" stroke-width="2.600"/></svg>`;
}
const teteSerie = () => `<div class="l e"><button class="b c" data-a="qquitter">Quitter</button><b>${Q.i + 1} sur ${Q.sur}</b></div>`;
const finQuestion = (juste, texte) => `<div class="carte" style="margin-top:14px" id="suite">${avecVoix('q-' + Q.i, 'la correction', `<h2 style="margin:0" role="status">${juste ? 'Juste' : 'Pas encore'}</h2><p style="margin-top:6px">${texte}</p>`)}${jaugeBut()}<button class="b" style="width:100%;min-height:56px;font-size:18px;margin-top:14px" data-a="qsuivant">${Q.i + 1 < Q.sur ? 'Question suivante' : 'Terminer'}</button></div>`;
function vueNote() {
  const q = Q.q, fini = Q.rep !== null;
  return `${teteSerie()}<h1 style="font-size:28px;margin:18px 0 12px">Quelle est cette note ?</h1><div class="carte" style="padding:6px 12px">${portee(q.clef, q.midi)}</div><p style="margin:12px 0"><b>Clé de ${q.clef}.</b> ${fini ? '' : 'Touche le nom de la note.'}</p>
  <div class="rep4">${NOMS7.map(n => `<button data-a="qnote" data-v="${n}"${fini ? ` class="${n === q.t ? 'ok' : n === Q.rep ? 'non' : ''}" disabled` : ''}>${n}</button>`).join('')}</div>
  ${fini ? finQuestion(Q.rep === q.t, `C'est <b>${q.t}</b>. Voici sa touche, sur un clavier de 61 touches.${clavier([{ midi: q.midi, nom: q.t }], '#D3FF3D', q.midi < 55 ? 36 : 53, q.midi < 55 ? 60 : 79)}`) : ''}`;
}
function vueOreilleBut() {
  const q = Q.q, fini = Q.rep !== null, o = O.lire(E.but), mel = q.jeu === 'melodie';
  const titre = mel ? `Rejoue ces ${q.melodie.length} notes` : q.jeu === 'basse' ? `Ton de ${q.ton.nom} : quelle est la basse ?` : q.jeu === 'degre' ? 'Quel accord entends-tu à la fin ?' : 'Quel accord entends-tu ?';
  const etat = new Map(); if (mel) (fini ? q.melodie : Q.touches).forEach(m => etat.set(m, [fini ? '#D3FF3D' : '#FF9F45', '']));
  const texte = mel ? `La mélodie : <b>${q.melodie.map(m => O.NOM_NOTE[m % 12]).join(', ')}</b>.` : fini ? `C'était <b>${h(q.acc.nom)}</b>, ${q.acc.qualite}${q.jeu === 'degre' ? `, l'accord ${q.options.find(x => x[0] === q.rep)[1]} de ${q.ton.nom}` : ''}. Joue-le sur ton piano.${clavier(M.position(q.acc, 0))}` : '';
  return `${teteSerie()}<h1 style="font-size:28px;margin:18px 0 8px">${titre}</h1><p>${o.faire}</p><button class="b v large" data-a="qecouter">${Q.ecoute ? 'Réécouter' : 'Écouter'}</button>
  ${mel ? `<p style="margin:14px 0 6px;font-weight:650">${fini ? '' : `Première note : ${O.NOM_NOTE[q.melodie[0] % 12]}. Encore ${q.melodie.length - Q.touches.length}.`}</p>${clavierJeu(60, 72, etat, fini ? 'note' : 'qtouche')}` : `<div class="rep4 r${q.options.length}">${q.options.map(([v, t]) => `<button data-a="qrep" data-v="${v}"${!Q.ecoute || fini ? ' disabled' : ''}${fini ? ` class="${String(v) === String(q.rep) ? 'ok' : String(v) === Q.rep ? 'non' : ''}"` : ''}>${t}</button>`).join('')}</div>`}
  ${fini ? finQuestion(Q.juste, texte) : ''}`;
}
function poserQuestion() {
  const e = D.essais(); Object.assign(Q, { rep: null, juste: false, ecoute: false, touches: [] });
  Q.q = Q.type === 'notes' ? O.questionNote(etatEleve(), Q.q?.cle) : O.questionOreille(O.lire(E.but).jeu, e['oreille-melodie']?.n);
}
function ecouterQuestion() {
  const q = Q.q; Metro.audio(); const t = Metro.maintenant + .06;
  if (q.melodie) q.melodie.forEach((m, i) => Metro.note(m, t + i * .55, .9, .26));
  else q.son.forEach((a, i) => { const x = t + i * .95 + (i === q.son.length - 1 && i ? .35 : 0); if (q.basse) Metro.note(36 + a.notes[0].pc, x, 2, .3); M.position(a, 0).forEach(n => Metro.note(n.midi, x, i === q.son.length - 1 ? 2.2 : .85, .17)); });
  Q.ecoute = true;
}
function repondreQuestion(rep, juste) { Q.rep = rep; Q.juste = juste; if (juste) Q.bons++; dessiner(); $('#suite')?.scrollIntoView({ block: 'nearest' }); direSeul('q-' + Q.i); }
// Exercices d'une série d'accords ou du cahier : d'abord ce qui n'a jamais été réussi, puis la 2e réussite.
function lancerBut() {
  const o = O.lire(E.but), l = O.mesure(E.but, etatEleve()).liste, reste = l.filter(x => x.n < x.sur).sort((a, b) => a.n - b.n), choix = reste.length ? reste : l;
  if (o.lance === 'dico') { X.retour = null; C.onglet = 'dico'; E.vue = 'cercle'; return defi(choix.slice(0, 8).map(x => [x.cle, 'poser'])); }
  if (o.lance === 'cahier') { C.onglet = 'cahier'; E.vue = 'cercle'; return lancer(choix.slice(0, 8).map(x => [x.cle, false]), true); }
  Object.assign(Q, { type: o.lance, i: 0, bons: 0, q: null, sur: o.jeu === 'melodie' ? 5 : 10 }); poserQuestion(); dessiner(true);
}

function vueParcours() {
  if (E.but) return vueBut(); const objectif = E.objectif && Buts.vue(); if (objectif) return objectif; const r = D.reglages();
  return `<h1>3 ans pour<br>servir <span class="main" style="color:var(--violet)">au culte</span></h1>
  <div id="mes-objectifs">${Buts.zone()}</div><h2>Ma semaine</h2>
  ${r.semestre === 0 ? `<div class="carte" style="margin-top:18px"><p class="petit doux">Semestre 1</p><div class="nombre">Semaine ${r.semaine + 1} <span style="font-size:20px;font-weight:650">sur 26</span></div><p style="margin:12px 0 4px"><b>Théorie</b> ${h(Programme.semaines[r.semaine][0])}</p><p><b>Pratique</b> ${h(Programme.semaines[r.semaine][1])}</p><div class="l" style="margin-top:14px"><button class="b" data-a="semaine" data-v="1">${r.semaine === 25 ? 'Examen réussi' : 'Semaine finie'}</button>${r.semaine ? '<button class="b c" style="border:2px solid" data-a="semaine" data-v="-1">Revenir</button>' : ''}</div><p class="aide doux">Prends plus de 7 jours si besoin. Le rythme, c'est toi.</p></div>` : `<div class="carte" style="margin-top:18px"><div class="nombre">Semestre ${r.semestre + 1}</div><p style="margin-top:8px">${h(Programme.semestres[r.semestre].t)}</p><div class="l" style="margin-top:14px">${r.semestre < 5 ? '<button class="b" data-a="semestre" data-v="1">Semestre réussi</button>' : ''}<button class="b c" style="border:2px solid" data-a="semestre" data-v="-1">Revenir</button></div></div>`}
  ${vueSemestres()}
  <p style="margin-top:14px">Tous les accords de l'appli tiennent sur un clavier de 61 touches. Tu pourras donc jouer sur celui de ton église.</p>
  ${r.blocs.length ? '' : `<h2>Mon temps par jour</h2>${seg('duree', [[30, '30 min'], [60, '1 heure'], [120, '2 heures']], r.duree, 'Temps par jour')}`}${vueMaSeance()}
  ${Voix.dispo ? `<h2>Lecture à voix haute</h2>${caseVoix()}` : ''}<h2>Mes données</h2><p id="sauve">${SAUVE[D.etat]}</p><div class="l" style="margin-top:12px"><button class="b v" data-a="exporter">Copier ma sauvegarde</button><button class="b c" data-a="importer">Restaurer</button>${DANS_CLAUDE ? '' : '<button class="b c" data-a="fichier">Garder en fichier</button>'}</div>
  ${DANS_CLAUDE ? '' : `<h2>Sur cet appareil</h2>${E.invite ? '<button class="b v" data-a="installer">Installer Piano learning</button>' : `<p>${installee() ? 'L’appli est installée. Elle marche sans internet.' : 'Pour l’installer : menu du navigateur, puis « Installer » ou « Sur l’écran d’accueil ».'}</p>`}`}<h2>Version</h2><p>Tu as la version <b>${NUMERO}</b>.</p>${DANS_CLAUDE ? '' : '<button class="b" style="margin-top:10px" data-a="majchercher">Chercher une mise à jour</button>'}${SIGNATURE}`;
}

/* Affichage */
const DESSIN = { jour: vueJour, chants: vueTravail, cercle: vueCercle, metronome: vueMetro, parcours: vueParcours };
function dessiner(haut) {
  const f = document.activeElement, cle = f?.id ? '#' + CSS.escape(f.id) : f?.dataset?.a ? `[data-a="${f.dataset.a}"][data-v="${CSS.escape(f.dataset.v || '')}"]` : null;
  if (location.hash !== adresse()) { if (dessiner.fait) location.hash = adresse(); else history.replaceState(null, '', adresse()); } dessiner.fait = true;
  document.body.dataset.vue = E.vue === 'chants' && ['idees', 'passages'].includes(W.sous) ? 'cercle' : E.vue; const p = $('#page'); p.innerHTML = bandeau() + DESSIN[E.vue]();
  document.querySelectorAll('nav button').forEach(b => b.dataset.v === E.vue ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('#mini').hidden = !Metro.etat.joue || E.vue === 'metronome' || E.vue === 'cercle' || (E.vue === 'chants' && ['guide', 'gestes'].includes(W.sous));
  if (haut) { scrollTo(0, 0); p.focus({ preventScroll: true }); } else if (cle && f !== document.activeElement) p.querySelector(cle)?.focus({ preventScroll: true });
  garderLecture(); Chant.apres(); Films.apres(); Trucs.apres(); Morceau.apres(); Aide.retenir(); Aide.simplifier(); Main.apres(); Pli.montrer(); Temps.placer();
}
// Écrans du cercle qui ont leur propre adresse : cours, accords, ton.
const sousCercle = () => ({ cours: () => '/cours' + (CO.lecon ? '/' + CO.lecon + (CO.exo ? '/' + CO.exo.id : '') : ''), dico: () => '/dico' + (X.page === 'accueil' ? '' : '/' + X.page), ton: () => '/ton' + (T.mode ? '/' + T.mode : '') })[C.onglet]?.() || '';
// Adresse de l'écran : le bouton Retour du téléphone revient à l'écran d'avant.
const adresse = () => '#' + E.vue + (E.vue === 'jour' ? E.page && '/' + E.page + (E.page === 'doigts' && E.doigt ? '/' + E.doigt : '') : E.vue === 'parcours' ? E.but || E.objectif ? '/' + (E.but || E.objectif) : '' : E.vue === 'cercle' ? sousCercle() : E.vue !== 'chants' || W.sous === 'liste' ? '' : '/' + W.sous + (W.sous === 'video' ? '/' + E.ouvert + Films.suite() : ['atelier', 'guide', 'idees', 'passages', 'ecoute', 'films'].includes(W.sous) ? '/' + E.ouvert + (W.sous === 'idees' ? Trucs.suite() : W.sous === 'passages' ? Morceau.suite() : '') : ''));
function lireAdresse() {
  const [v, s, id, exo] = location.hash.slice(1).split('/'); if (!VUES.includes(v)) return false;
  if (W.sous === 'guide' && s !== 'guide') quitterGuide();
  E.vue = v; if (v === 'jour') { E.page = ['seance', 'difficiles', 'jouer', 'mots', 'doigts'].includes(s) ? s : ''; if (E.page === 'doigts') Main.lireSuite(id); return true; } if (v === 'parcours') { E.but = O.lire(s) ? s : null; E.objectif = s?.startsWith('objectif-') && D.lire(s) ? s : null; Q.type = ''; X.file = null; if (K.mode === 'exo') K.mode = 'accueil'; return true; } if (v === 'cercle') {
    if (Metro.etat.joue && C.actif) Metro.arreter(); X.file = null; if (K.mode === 'exo') K.mode = 'accueil';
    if (s === 'cours') { C.onglet = 'cours'; CO.lecon = id || null; CO.exo = null; if (id && SUITES_COURS[id]?.includes(exo)) { CO.exo = { id: exo, vue: 'cercle' }; Object.assign(C, { prog: prog(exo), sept: !!M.PROGRESSIONS[prog(exo)].sept, i: 0, gi: {} }); } }
    else if (s === 'dico') { C.onglet = 'dico'; X.page = ['fiche', 'galerie'].includes(id) ? id : 'accueil'; X.app = null; }
    else if (s === 'ton') { C.onglet = 'ton'; T.mode = ['gamme', 'oreille'].includes(id) ? id : ''; }
    else if (['cours', 'dico', 'ton'].includes(C.onglet)) C.onglet = 'accords';
    return true;
  } if (v !== 'chants') return true;
  if (s === 'video') { const v = D.lire(id); if (v && !v.supprime && id.startsWith('video-')) { E.ouvert = id; W.sous = 'video'; Films.lireSuite(exo); } else W.sous = 'liste'; }
  else if (['atelier', 'guide', 'idees', 'passages', 'ecoute', 'films'].includes(s)) { const c = D.lire(id); if (c && !c.supprime && id.startsWith('chant-')) { E.ouvert = id; W.sous = s === 'guide' && !W.etapes ? 'atelier' : s; if (s === 'idees') Trucs.lireSuite(exo); if (s === 'passages') Morceau.lireSuite(exo); } else W.sous = 'liste'; }
  else W.sous = SOUS.some(x => x[0] === s) ? s : 'liste';
  if (W.sous === 'gestes') reprendreGeste(); return true;
}
function aller(v) { if (!VUES.includes(v)) v = 'jour'; if (v !== 'chants') { if (W.marche) ACTIONS.wpause(); if (E.avant) Metro.arreter(); } E.vue = v; dessiner(true); }
function ouvrirBoite(html) { const b = $('#boite'), y = b.open ? b.scrollTop : 0; b.innerHTML = html; if (!b.open) { b.showModal(); history.pushState({ boite: 1 }, '', location.href); } b.scrollTop = y; }
let finBulle; function dire(t, annuler) { clearTimeout(finBulle); E.annuler = annuler || null; const b = $('#bulle'); b.innerHTML = `<span>${h(t)}</span>${annuler ? '<button class="b v" data-a="annuler">Annuler</button>' : ''}`; b.hidden = false; finBulle = setTimeout(() => { b.hidden = true; }, annuler ? 8000 : 3200); }
const sauverMetro = () => D.ecrire('reglages', { ...D.reglages(), metro: Metro.r });
function reglerMetro(n, dessin = true) { Metro.regler(n); clearTimeout(reglerMetro.t); reglerMetro.t = setTimeout(sauverMetro, 1200); if (dessin) dessiner(); }
// Clic simple à un tempo donné. Les réglages enregistrés de l'élève reviennent à l'arrêt.
function clicSimple(bpm) { if (Metro.etat.joue) Metro.arreter(); E.avant = { ...Metro.r }; C.actif = false; Metro.regler({ ...Metro.DEFAUT, bpm, accents: [1, 1, 1, 1], volume: Metro.r.volume, son: Metro.r.son, vibre: Metro.r.vibre, decompte: false }); Metro.demarrer(); }
const majBpm = () => { for (const s of ['#bpm', '#bpm2']) if ($(s)) $(s).textContent = Metro.r.bpm; if ($('#m-bpm')) $('#m-bpm').value = Metro.r.bpm; if ($('#tnom')) $('#tnom').textContent = Metro.nomTempo(Metro.r.bpm); };
Metro.sur('etat', () => { if (Metro.etat.joue) Chant.stop(); if (Metro.etat.joue && LU.cle && !W.marche) Voix.arreter(); if (!Metro.etat.joue) { E.depuis = 0; if (E.avant) { const a = E.avant; E.avant = null; Metro.regler(a); } if (C.actif) { C.actif = false; C.n = -1; } } majBpm(); if (Metro.etat.joue !== E.jouait) { E.jouait = Metro.etat.joue; dessiner(); } });
const changerJeu = n => { Object.assign(C, n); if (Metro.etat.joue && C.actif) Metro.arreter(); C.base = C.ton; C.i = 0; C.n = -1; C.ga = ''; C.gi = {}; finLecture(); dessiner(); };

// Quitter l'objectif en cours : les séries lancées par lui s'arrêtent, le clic aussi.
function quitterBut() { if (!E.but) return; E.sem = +E.but[1]; E.but = null; Q.type = ''; X.file = null; if (K.mode === 'exo') K.mode = 'accueil'; if (E.avant) Metro.arreter(); }
const allerCercle = n => { C.sept = false; Object.assign(C, n); E.vue = 'cercle'; changerJeu({}); $('#jeu')?.scrollIntoView({ block: 'center' }); };

// Écrans d'un chant (progression, idées, écoute du piano) : voir ecrans-chant.js.
const Chant = EcransChant({ D, M, A, E, W, h, $, seg, jauge, options, avecVoix, dessiner: x => dessiner(x), dire: t => dire(t), aller: v => aller(v), eveil, liste: () => vueChants(), idees: () => Trucs, morceau: () => Morceau, silence: () => { finLecture(); if (LU.cle) Voix.arreter(); if (Metro.etat.joue) Metro.arreter(); } });

// Idées par niveau et entraînement : voir ecrans-idees.js et techniques.js.
const Trucs = EcransIdees({ D, M, E, W, h, $, seg, jauge, options, dessiner: x => dessiner(x), dire: t => dire(t), aller: v => aller(v), eveil, quand: j => quand(j), chant: Chant.outils, versListe: () => vueChants(), morceau: () => Morceau, silence: () => { finLecture(); if (LU.cle) Voix.arreter(); if (Metro.etat.joue) Metro.arreter(); } });

// Le chant avec ses idées, place par place : voir ecrans-morceau.js.
const Morceau = EcransMorceau({ point: (v, n) => Aide.point(v, n), D, E, W, h, $, seg, dessiner: x => dessiner(x), dire: t => dire(t), eveil, quand: j => quand(j), chant: Chant.outils, versListe: () => vueChants(), idees: () => Trucs, silence: () => { finLecture(); if (LU.cle) Voix.arreter(); if (Metro.etat.joue) Metro.arreter(); } });

// Exercices de doigts (ecrans-doigts.js) et barre de lecture qui se plie (barre.js).
const Main = EcransDoigts({ D, E, h, $, jauge, avecVoix, eveil, dessiner: x => dessiner(x), dire: t => dire(t), ouvrirBoite: x => ouvrirBoite(x), silence: () => { finLecture(); Chant.stop(); if (LU.cle) Voix.arreter(); if (Metro.etat.joue) Metro.arreter(); } });
const Pli = Barre({ $, joue: () => !!lecture || Jeu.joue });
// Petite horloge et alarme : voir minuteur.js.
const Temps = Minuteur({ $, ouvrirBoite: x => ouvrirBoite(x), silence: () => { finLecture(); Chant.stop(); if (LU.cle) Voix.arreter(); if (Metro.etat.joue) Metro.arreter(); } });
// Objectifs, missions et tâches de l'élève : voir ecrans-objectifs.js.
const Buts = EcransObjectifs({ D, E, h, $, jauge, dessiner: () => dessiner(), dire: (t, f) => dire(t, f), ouvrirBoite: x => ouvrirBoite(x), aller: v => aller(v) });
// Vidéos découpées en parties : voir ecrans-video.js.
// Accueil, recherche et explications : voir ecrans-aide.js.
const Aide = EcransAide({ D, E, W, h, $, avecVoix, dessiner: x => dessiner(x), ouvrirBoite: x => ouvrirBoite(x), aller: v => aller(v), films: () => Films, objectifs: () => Buts, doigts: () => Main, onglet: v => ACTIONS.onglet(v), lecon: v => ACTIONS.lecon(v) });
const Films = EcransVideo({ D, M, E, W, h, $, seg, jauge, options, dessiner: x => dessiner(x), dire: (t, f) => dire(t, f), aller: v => aller(v), ouvrirBoite: x => ouvrirBoite(x), eveil, quand: j => quand(j), liste: () => vueChants(), tete: c => teteChant(c, 'films'), ecouter: () => ACTIONS.ecouvrir(), silence: () => { finLecture(); if (LU.cle) Voix.arreter(); Chant.stop(); if (Metro.etat.joue) Metro.arreter(); } });

// Chants ajoutés depuis un PDF : voir ecrans-pdf.js.
const Pdf = EcransPdf({ D, h, $, options, dire: t => dire(t), dessiner: () => dessiner(), ouvrirBoite: x => ouvrirBoite(x), tons: TONS_LISTE, degre: (s, t, m) => t ? Chant.petitDegre(M.degreDe(Idees.propre(s), t, m)) : '', ouvrir: id => ACTIONS.ouvrir(id) });

const ACTIONS = {
  ...Aide.actions, ...Buts.actions, ...Temps.actions, ...Main.actions, ...Pli.actions,
  ...Pdf.actions,
  ...Films.actions,
  ...Trucs.actions,
  ...Morceau.actions,
  ...Chant.actions,
  dire: v => { if (LU.cle === v) return Voix.arreter(); finLecture(); Chant.stop(); if (Metro.etat.joue && !W.marche) Metro.arreter(); LU.cle = v; LU.i = -1; const z = zoneLue(); if (!z) { LU.cle = null; return; } Voix.etat.vitesse = D.reglages().allure; Voix.lire(couperZone(z).map(p => p.t)); },
  vfin: () => Voix.arreter(), vpause: () => Voix.pause(), vpas: v => Voix.aller(+v), vdebit: v => { D.ecrire('reglages', { ...D.reglages(), allure: +v }); Voix.vitesse(+v); },
  xchapitre: v => { const l = toutesLecons().some(x => x.id === v); if (l) { CO.lecon = v; ACTIONS.xouvrir(SUITES_COURS[v][0]); } else allerCercle({ onglet: 'accords', prog: prog(SUITES_COURS[v][0]) }); },
  but: v => { finLecture(); if (Metro.etat.joue) Metro.arreter(); if (W.sous === 'guide') quitterGuide(); X.file = null; if (K.mode === 'exo') K.mode = 'accueil'; Q.type = ''; E.objectif = null; E.but = v; E.sem = +v[1]; aller('parcours'); },
  butfin: () => { const id = E.but; quitterBut(); dessiner(true); $('#b-' + id)?.scrollIntoView({ block: 'center' }); }, butlancer: () => lancerBut(), butchants: () => { W.sous = 'liste'; aller('chants'); },
  ogeste: v => { [W.geste, W.main] = v.split('-'); W.sous = 'gestes'; reprendreGeste(); aller('chants'); },
  ogamme: v => { const [ton, gamme] = v.split(' '); allerCercle({ onglet: 'gammes', ton: +ton, gamme }); },
  osuite: v => { const x = JSON.parse(v); if (x.bpm) reglerMetro({ bpm: x.bpm }, false); allerCercle({ onglet: 'accords', ton: x.ton, prog: M.PROGRESSIONS.findIndex(p => p.id === x.id), pos: x.pos || 0, jeu: x.jeu || 'tenu' }); },
  oclic: v => { if (Metro.etat.joue) return Metro.arreter(); clicSimple(72); Metro.regler(JSON.parse(v)); },
  omorceau: () => { const { titre, mesures } = O.lire(E.but).morceau, id = D.nouvelId('chant-'); D.ecrire(id, { titre, type: 'Classique', statut: 'À apprendre', cree: D.jour(), parties: mesures ? Methode.parMesures(mesures) : [] }); ouvrirAtelier(id); dire('Ajouté à ta liste : ' + titre); },
  qquitter: () => { Q.type = ''; dessiner(true); }, qecouter: () => { ecouterQuestion(); dessiner(); },
  qsuivant: () => { if (++Q.i < Q.sur) { poserQuestion(); dessiner(true); } else { Q.type = ''; dessiner(true); dire(`Série finie : ${Q.bons} sur ${Q.sur}`); } },
  qnote: v => { if (Q.rep !== null) return; const q = Q.q, juste = v === q.t, n = D.essais()[q.cle]?.n || 0; if (juste) D.noterEssai(q.cle, { n: n + 1 }); Metro.audio(); Metro.note(q.midi, 0, 1.6, .26); repondreQuestion(v, juste); },
  qrep: v => { if (Q.rep !== null || !Q.ecoute) return; const q = Q.q, juste = v === String(q.rep), cle = 'oreille-' + q.jeu; D.noterEssai(cle, O.suiteRep(D.essais()[cle], juste)); repondreQuestion(v, juste); },
  qtouche: v => { if (Q.rep !== null) return; const q = Q.q; Metro.audio(); Metro.note(+v, 0, 1, .26); Q.touches.push(+v); if (Q.touches.length < q.melodie.length) return dessiner(); const juste = Q.touches.every((m, i) => m === q.melodie[i]); if (juste) D.noterEssai('oreille-melodie', { n: Math.max(D.essais()['oreille-melodie']?.n || 0, q.melodie.length) }); repondreQuestion('fini', juste); },
  vue: v => { quitterBut(); E.objectif = null; if (v === 'jour') { E.page = ''; Aide.oublier(); } if (v === 'chants' && E.vue === v && W.sous !== 'guide') W.sous = 'liste'; aller(v); }, stop: () => Metro.arreter(), fermer: () => $('#boite').close(),
  aller: v => { const b = blocsSeance().find(x => x.id === v); if (!b?.vue) return ACTIONS.chrono(v); quitterBut(); if (v === 'theorie') { C.onglet = toutesLecons().some(x => !D.acquis()['lu-' + x.id]) ? 'cours' : 'cahier'; K.mode = 'accueil'; CO.lecon = null; } else if (v === 'oreille') C.onglet = 'oreille'; else if (v === 'style') C.onglet = 'gammes'; else if (W.sous !== 'guide') W.sous = 'liste'; aller(b.vue); },
  chrono: v => { if (E.chrono?.id === v) E.chrono = null; else { Metro.audio(); E.chrono = { id: v, fin: Date.now() + minutes(blocsSeance().find(x => x.id === v)) * 6e4 }; } dessiner(); },
  filtre: v => { E.filtre = v; dessiner(); }, nouveau: () => formChant(), coller: boiteColler, ouvrir: v => { E.demi = 0; E.instr = 'Ut'; boiteChant(v); }, modifier: () => formChant(E.ouvert),
  supprimer: () => { const id = E.ouvert, c = D.lire(id); D.supprimer(id); $('#boite').close(); dessiner(); dire('Supprimé : ' + c.titre, () => { D.ecrire(id, c); dessiner(); }); },
  statut: v => { const c = D.lire(E.ouvert); marquer(E.ouvert, v, c); boiteChant(E.ouvert); dessiner(); },
  avis: v => { const c = D.reviser(E.ouvert, v); $('#boite').close(); dessiner(); if (c) dire(c.titre + ' : ' + quand(c.revoir)); },
  demi: v => { E.demi = (E.demi + +v) % 12; boiteChant(E.ouvert); }, annuler: () => { E.annuler?.(); $('#bulle').hidden = true; },
  onglet: v => { CO.lecon = CO.exo = null; X.page = 'accueil'; T.mode = ''; changerJeu({ onglet: v }); }, doigts: v => { C.doigts = v; dessiner(); }, ton: v => changerJeu({ ton: +v }), pos: v => { finLecture(); C.pos = v === 'doux' ? v : +v; C.gi = {}; dessiner(); },
  gaccord: v => { finLecture(); if (C.ga === v) C.ga = ''; else { C.ga = v; sonnerAccord(accordVu(v), posVue(v)); if (v[0] === 'p') C.i = +v.slice(1); } dessiner(); $('.cd')?.scrollIntoView({ block: 'nearest' }); },
  gk: v => { finLecture(); C.gk = +v; C.gi = {}; dessiner(); },
  gpos: v => { const [cle, k] = v.split('-'); finLecture(); C.gi = { ...C.gi, [cle]: +k }; sonnerAccord(accordVu(cle), +k); dessiner(); },
  gson: v => { const [cle, k] = v.split('-'); finLecture(); sonnerAccord(accordVu(cle), +k); },
  gsuite: v => lire('suite', accordVu(v).notes.map((_, k) => [accordVu(v), k, v + '-' + k])),
  gtout: () => enSuite() ? lire('tout', jeuSuite(C.ton).map(x => [x.a, x.k, x.cle, x.p, C.onglet === 'cours'])) : lire('tout', accordsVus().a.map((a, i) => [a, posVue('a' + i, a), 'a' + i])),
  g4: v => { C.g4 = +v === 1; C.ga = ''; C.gi = {}; finLecture(); dessiner(); },
  gdico: v => { const a = accordVu(v); Object.assign(X, { pc: a.pc, q: a.q, k: posVue(v, a), basse: '', file: null, retour: null, page: 'fiche' }); changerJeu({ onglet: 'dico' }); scrollTo(0, 0); },
  xacc: v => { finLecture(); C.i = +v; if (!Metro.etat.joue) { const x = jeuSuite(C.ton)[C.i]; sonnerAccord(x.a, x.k, x.p); } $('#jeu').innerHTML = zoneJeu(); $(`#jeu [data-a=xacc][data-v="${v}"]`)?.focus({ preventScroll: true }); garderLecture(); },
  xouvrir: v => { CO.exo = { id: v, vue: 'cercle' }; const t = TONS_ETUDE.find(x => !D.essais()[cleX(v, x)]?.n) ?? 0; Object.assign(C, { onglet: 'cours', prog: prog(v), sept: !!M.PROGRESSIONS[prog(v)].sept, change: '0', pos: 0, ton: t }); changerJeu({}); scrollTo(0, 0); },
  xquitter: () => { CO.exo = null; changerJeu({}); scrollTo(0, 0); }, xvue: v => { CO.exo.vue = v; dessiner(); },
  xgamme: v => { finLecture(); Metro.audio(); const t = Metro.maintenant + .05; M.gamme(M.TONS[C.ton], v).forEach((n, i) => Metro.note(n.midi, t + i * .34, .6, .26)); },
  xencore: () => { const b = Math.max(40, Metro.r.bpm - 8); reglerMetro({ bpm: b }, false); if (Metro.etat.joue) Metro.arreter(); dessiner(); dire(`Refais-la plus lentement, à ${b}.`); },
  xboucle: () => { C.boucle = !C.boucle; $('[data-a=xboucle]').setAttribute('aria-pressed', C.boucle); $('#x-dit').textContent = texteBoucle(); },
  xreussi: () => { const id = CO.exo.id, cle = cleX(id, C.ton), avant = tonsFaits(id); D.noterEssai(cle, { n: (D.essais()[cle]?.n || 0) + 1 }); const l = TONS_ETUDE, o = l.indexOf(C.ton), suite = [...l.slice(o + 1), ...l.slice(0, o)].find(t => !D.essais()[cleX(id, t)]?.n); if (suite === undefined && avant < 12) { ACTIONS.xquitter(); return dire('Les 12 tons sont réussis. Bravo.'); } changerJeu({ ton: suite ?? l[(o + 1) % 12] }); scrollTo(0, 0); dire('Réussi. Ton suivant : ' + M.TONS[C.ton].nom); },
  jouer: () => { finLecture(); if (Metro.etat.joue) { const a = C.actif; Metro.arreter(); if (a) return; } C.base = C.ton; C.i = 0; C.actif = true; Metro.demarrer(); },
  ecouter: () => { if (!C.ecoute || C.ecoute.rep) { const q = ['M', 'm', '7'][Math.floor(Math.random() * 3)]; C.ecoute = { acc: M.accord(M.TONS[Math.floor(Math.random() * 12)], 0, q), rep: null }; } Metro.audio(); M.position(C.ecoute.acc, 0).forEach(n => Metro.note(n.midi, 0, 2.4, .18)); dessiner(); },
  repondre: v => { if (C.ecoute.rep) return; C.ecoute.rep = v; C.total++; const juste = v === C.ecoute.acc.q; if (juste) C.bon++; D.noterEssai('oreille-sept', O.suiteRep(D.essais()['oreille-sept'], juste)); dessiner(); },
  sous: v => { W.sous = v; W.conseil = W.aide = ''; if (v === 'gestes') { const g = Methode.gesteDuJour(D.gestes(), D.reglages().semestre); if (g) W.geste = g.id; reprendreGeste(); } dessiner(true); },
  atelier: v => ouvrirAtelier(v || E.ouvert), ongletaccords: () => { W.sous = 'atelier'; dessiner(true); }, ongletvideo: () => { Jeu.arreter(); $('#boite').close(); W.sous = 'films'; aller('chants'); }, passage: v => { W.sel = +v; W.conseil = ''; dessiner(); },
  couper: () => { const c = D.lire(E.ouvert); D.ecrire(E.ouvert, { ...c, parties: Methode.decouper(c.notes) }); W.sel = 0; dessiner(true); },
  recouper: () => { const id = E.ouvert, c = D.lire(id); D.ecrire(id, { ...c, parties: [] }); dessiner(true); dire('Découpage effacé', () => { D.ecrire(id, { ...D.lire(id), parties: c.parties }); dessiner(); }); },
  reculer: () => { D.noterPartie(E.ouvert, W.sel, { e: D.lire(E.ouvert).parties[W.sel].e - 1 }); dessiner(); },
  guider: () => { const c = D.lire(E.ouvert); Metro.audio(); Object.assign(W, { sous: 'guide', etapes: Methode.seance(c.parties[W.sel].e, c.tempo), bilan: false, marche: false, conseil: '' }); posStep(0); eveil(true); dessiner(true); },
  wpause: () => { Metro.audio(); if (W.marche) { W.reste = resteW(); W.marche = false; } else { W.fin = Date.now() + W.reste * 1000; W.marche = true; } dessiner(); }, wsuite: etapeSuivante, quitterguide: () => { quitterGuide(); dessiner(true); },
  wmetro: () => { if (Metro.etat.joue) return Metro.arreter(); clicSimple(etapeW().bpm); },
  bilan: v => { const p = D.lire(E.ouvert).parties[W.sel], n = { v: D.jour() }; if (v === 'facile') { n.e = Math.min(7, p.e + 1); if (n.e >= 5) n.d = false; } if (v === 'rate') n.d = true; D.noterPartie(E.ouvert, W.sel, n); quitterGuide();
    W.conseil = v === 'facile' ? (n.e === 7 ? 'Passage solide. Bravo.' : `Marche suivante : ${Methode.MARCHES[n.e].toLowerCase()}.`) : v === 'tendu' ? 'Même marche demain, plus doucement et plus lentement.' : 'Prends seulement la moitié du passage, une main à la fois.'; const c = D.lire(E.ouvert), i = Methode.prochain(c.parties, D.jour()); if (i >= 0 && c.parties[i].v !== D.jour()) W.sel = i; dessiner(true); dire(W.conseil); },
  hasard: () => { const l = D.lire(E.ouvert).parties, i = Math.floor(Math.random() * l.length); W.aide = ''; W.conseil = `Pars directement du passage ${i + 1} : ${l[i].n}`; W.sel = i; dessiner(); },
  filer: () => { W.aide = W.aide === 'filer' ? '' : 'filer'; W.conseil = ''; dessiner(); },
  arrets: v => { D.ecrire(E.ouvert, { ...D.lire(E.ouvert), sa: D.lire(E.ouvert).sa || +v === 0, filage: { d: D.jour(), a: +v } }); W.aide = ''; W.conseil = +v ? 'Marque « difficile » le passage où tu t’es arrêté.' : 'Sans arrêt : tu peux accompagner avec ce chant.'; dessiner(); },
  culteoter: v => ecrireCulte({ ids: D.culte().ids.filter(x => x !== v) }), versregle: () => { W.sous = 'methode'; aller('chants'); }, versculte: () => { W.sous = 'culte'; aller('chants'); }, allure: v => clicSimple(+v),
  geste: v => { W.geste = v; reprendreGeste(); dessiner(true); }, gmain: v => { W.main = v; reprendreGeste(); dessiner(); }, gbpm: v => { W.bpm = Math.min(160, Math.max(20, W.bpm + +v)); if (Metro.etat.joue) Metro.regler({ bpm: W.bpm }); $('#g-bpm').textContent = W.bpm; }, gecoute: ecouterGeste, gmetro: () => { if (Metro.etat.joue) Metro.arreter(); else clicSimple(W.bpm); },
  gavis: v => { const g = leGeste(); if (Metro.etat.joue) Metro.arreter(); if (v === 'facile') { D.noterGeste(Methode.cleGeste(g.id, W.main), W.bpm); const fait = W.bpm >= g.but, autre = W.main === 'D' ? 'G' : 'D', a = (D.gestes()[Methode.cleGeste(g.id, autre)]?.b || 0) >= g.but;
      if (fait && a) W.aide = 'Geste acquis aux deux mains. Passe au suivant.'; else if (fait) { W.main = autre; reprendreGeste(); W.aide = 'Acquis. Même geste, autre main.'; } else { W.bpm = Math.min(g.but, W.bpm + 10); W.aide = `Bien. Essaie à ${W.bpm}.`; } }
    else { W.bpm = Math.max(20, W.bpm - (v === 'tendu' ? 6 : 12)); W.aide = v === 'tendu' ? `Reviens à ${W.bpm}. Continue à jouer et laisse tomber l’épaule, le coude, le poignet.` : 'Plus petit : ' + g.petits; } dessiner(); },
  activite: v => formActivite(v), actoter: () => { const id = $('#factivite').dataset.v, a = D.lire(id); D.supprimer(id); $('#boite').close(); dessiner(); dire('Activité supprimée', () => { D.ecrire(id, a); dessiner(); }); },
  nouvelexo: () => formChant(null, { titre: '', type: 'Exercice', ton: '', lien: '', notes: '', frequence: 0 }),
  lecon: v => { CO.exo = null; if (C.onglet !== 'cours') { C.onglet = 'cours'; if (E.vue !== 'cercle') { CO.lecon = v; return aller('cercle'); } } CO.lecon = v; dessiner(true); }, coursliste: () => { CO.lecon = CO.exo = null; dessiner(true); },
  coursexo: v => { C.onglet = 'cahier'; K.fam = v; K.mode = 'famille'; dessiner(true); },
  sbajout: () => { const l = blocsSeance(); garderBlocs([...l, { id: 'p-' + Date.now().toString(36), t: 'Mon bloc', min: 10 }]); dessiner(); $(`#sb-t-${l.length}`)?.focus(); },
  sboter: v => { const l = blocsSeance(); if (l.length < 2) return dire('Garde au moins un bloc'); l.splice(+v, 1); garderBlocs(l); dessiner(); },
  sbmonter: v => { const l = blocsSeance(), i = +v; [l[i - 1], l[i]] = [l[i], l[i - 1]]; garderBlocs(l); dessiner(); },
  sbdefaut: () => { D.ecrire('reglages', { ...D.reglages(), blocs: [] }); dessiner(); },
  garderton: v => { D.ecrire(E.ouvert, { ...D.lire(E.ouvert), ton: v }); boiteChant(E.ouvert); dessiner(); },
  tajout: () => { if (T.liste.length < 24) T.liste.push(NOTES_TON[T.racine] + T.q); dessiner(); }, tote: v => { T.liste.splice(v, 1); dessiner(); }, tvide: () => { T.liste = []; dessiner(); }, tvoir: v => { C.onglet = 'accords'; T.mode = ''; changerJeu({ ton: +v }); scrollTo(0, 0); }, tplus: v => { T.liste.push(...v.split(' ')); T.liste = T.liste.slice(0, 24); dessiner(); },
  tgamme: v => { T.ton = parseInt(v, 10); T.mineur = v.endsWith('m'); T.mode = 'gamme'; dessiner(true); }, tretour: () => { T.mode = ''; dessiner(true); }, toreille: () => { Object.assign(T, { mode: 'oreille', pas: 0, repos: null, mineur: false }); dessiner(true); },
  tpas: v => { T.pas = +v; dessiner(); }, trepos: v => { T.repos = +v; Metro.audio(); Metro.note(+v, 0, 1.8, .28); dessiner(); }, tgenre: v => { T.mineur = v === 'm'; dessiner(); }, tjoue: v => { const { pc, q } = deux(v); sonnerAccord(A.faire(pc, q), 0); },
  tecoute: () => { Metro.audio(); const t = Metro.maintenant + .05; M.gamme(T.mineur ? M.TONS.find(x => x.pc === M.degre(M.TONS[T.ton], 5).pc) : M.TONS[T.ton], T.mineur ? 'mineureN' : 'majeure').forEach((n, i) => Metro.note(n.midi, t + i * .36, .7, .26)); },
  dnote: v => { X.pc = +v; X.k = 0; X.basse = ''; if (X.page === 'fiche') sonner(); dessiner(); }, dgenre: v => { const haut = X.page !== 'fiche'; X.q = v; X.k = 0; X.basse = ''; X.page = 'fiche'; sonner(); dessiner(haut); },
  dpage: v => { X.page = v; X.app = null; dessiner(true); }, dgalerie: v => { X.page = 'galerie'; dessiner(true); $('#fam-' + v)?.scrollIntoView(); }, dvoir: v => { Object.assign(X, deux(v), { k: 0, basse: '', page: 'fiche', app: null, retour: null }); sonner(); dessiner(true); },
  apprendre: v => { const d = accordsDuJour(); if (!v) D.ecrire('accjour', d); const reste = d.l.filter(k => !d.fait.includes(k)); X.app = { l: v ? [v] : reste.length ? reste : d.l, i: 0, pas: 0, touches: [], verdict: null }; X.page = 'apprendre'; dessiner(true); sonnerApp(); direSeul('app-0-0'); },
  appson: () => sonnerApp(), apppas: () => { X.app.pas++; X.app.touches = []; X.app.verdict = null; dessiner(true); if (X.app.pas < 3) sonnerApp(); direSeul(`app-${X.app.i}-${X.app.pas}`); }, appquitter: () => { const seul = X.app.l.length === 1; X.app = null; X.page = seul ? 'fiche' : 'accueil'; dessiner(true); },
  apptouche: v => { const Y = X.app, n = A.faire(...Object.values(deux(Y.l[Y.i]))).notes.length; v = +v; Metro.audio(); Metro.note(v, 0, 1.3, .24); const k = Y.touches.indexOf(v); if (k >= 0) Y.touches.splice(k, 1); else if (Y.touches.length < n) Y.touches.push(v); dessiner(); }, appeffacer: () => { X.app.touches = []; dessiner(); },
  appvalider: () => { const Y = X.app, k = Y.l[Y.i], juste = A.juger(k + '-0', Y.touches); Y.verdict = juste; if (A.nbPos(deux(k).q) > 1) D.noterExo(k + '-0', juste, D.jour(), 'dico'); if (juste) { const d = accordsDuJour(); if (d.l.includes(k) && !d.fait.includes(k)) D.ecrire('accjour', { ...d, fait: [...d.fait, k] }); } sonnerApp(true); dessiner(); $('.deux')?.scrollIntoView({ block: 'nearest' }); },
  appvoir: () => { Object.assign(X.app, { pas: 0, touches: [], verdict: null }); dessiner(true); }, appencore: () => { Object.assign(X.app, { touches: [], verdict: null }); dessiner(); },
  appsuite: () => { const Y = X.app; if (++Y.i < Y.l.length) { Object.assign(Y, { pas: 0, touches: [], verdict: null }); dessiner(true); sonnerApp(); direSeul(`app-${Y.i}-0`); } else { const seul = Y.l.length === 1; X.app = null; X.page = seul ? 'fiche' : 'accueil'; dessiner(true); dire(seul ? 'Accord appris' : 'Accords du jour finis'); } }, dpos: v => { X.k = +v; sonner(); dessiner(); }, decoute: v => sonner(v === 'arpege'),
  voiraccord: v => { const a = A.lire(v); if (!a) return; Object.assign(X, { pc: a.pc, q: a.q, k: 0, basse: a.basse === null ? '' : String(a.basse), file: null, page: 'fiche', retour: E.ouvert, atelier: W.sous === 'atelier' && !$('#boite').open }); C.onglet = 'dico'; $('#boite').close(); aller('cercle'); sonner(); if (!a.exact) dire('Accord simplifié : ' + A.faire(a.pc, a.q).nom); },
  retourchant: () => { const atelier = X.atelier; X.atelier = false; if (atelier) { X.file = null; ouvrirAtelier(X.retour); X.retour = null; return; } const id = X.retour; X.retour = null; X.file = null; W.sous = 'liste'; aller('chants'); boiteChant(id); },
  travailler: () => { const dem = E.demi, vus = new Set(), f = []; for (const s of accordsDe(D.lire(E.ouvert).notes)) { const a = A.lire(M.transposer(s, dem, false)); if (!a || vus.has(a.pc + a.q)) continue; vus.add(a.pc + a.q); for (let k = 0; k < A.nbPos(a.q); k++) f.push([A.cle(a.pc, a.q, k), 'poser']); } if (!f.length) return; X.retour = E.ouvert; $('#boite').close(); C.onglet = 'dico'; E.vue = 'cercle'; defi(f.slice(0, 24)); },
  defi: () => defi(serieAccords()), defiun: () => defi(Array.from({ length: A.nbPos(X.q) }, (_, k) => [A.cle(X.pc, X.q, k), 'poser'])),
  touche: v => { v = +v; Metro.audio(); Metro.note(v, 0, 1.3, .24); if (X.verdict !== null || X.x.type === 'nommer') return; const k = X.touches.indexOf(v); if (k >= 0) X.touches.splice(k, 1); else if (X.touches.length < X.x.p.length) X.touches.push(v); dessiner(); },
  note: v => { Metro.audio(); Metro.note(+v, 0, 1.5, .26); }, dindice: () => { X.indice = true; dessiner(); }, deffacer: () => { X.touches = []; dessiner(); }, dvalider: () => juge(A.juger(X.x.cle, X.touches)), dchoix: v => { X.choisi = v; juge(v === X.x.cle.split('-').slice(0, 2).join('-')); },
  dsuivant: () => { if (++X.i < X.file.length) { poserAccord(); dessiner(true); } else { const n = X.file.length, b = X.bons; X.file = null; if (E.but) ACTIONS.but(E.but); else dessiner(true); dire(`Série finie : ${b} sur ${n}`); } }, dquitter: () => { X.file = null; if (E.but) ACTIONS.but(E.but); else dessiner(true); },
  serie: () => lancer(faireSerie(), true), famille: v => { K.fam = v; K.mode = 'famille'; dessiner(true); }, kretour: () => { if (E.but && K.mode === 'exo') return ACTIONS.but(E.but); K.mode = K.mode === 'exo' && !K.serie ? 'famille' : 'accueil'; dessiner(true); },
  exo: v => lancer([[v, false]], false), variante: () => { const f = Cahier.F.find(x => x.id === K.fam); lancer([[Cahier.TOUS.filter(e => e.f === f)[Math.floor(Math.random() * f.ex.length)].cle, true]], false); },
  point: v => { if (K.verdict !== null) { const m = 55 + ((+v * 7 % 12) - 7 + 12) % 12; Metro.audio(); Metro.note(m, 0, 1.4, .25); return; } v = +v; const x = K.x, k = K.choix.indexOf(v);
    if (!x.ordre && k >= 0) K.choix.splice(k, 1); else if (K.choix.length < x.rep.length) K.choix.push(v); Metro.audio(); Metro.note(55 + ((v * 7 % 12) - 7 + 12) % 12, 0, 1, .22); dessiner(); },
  effacer: () => { K.choix.pop(); dessiner(); },
  valider: () => { K.verdict = Cahier.juger(K.x, K.choix); K.a = 0; if (K.verdict) K.bons++; if (!K.repris) D.noterExo(K.x.cle, K.verdict); if (!K.verdict && K.serie && !K.repris) K.file.push([K.x.cle, true, true]); dessiner(); $('#suite')?.scrollIntoView({ block: 'nearest' }); direSeul('exo-' + K.i); },
  kecoute: () => jouerExo(), kaccord: v => { K.a = +v; Metro.audio(); K.x.joue.accords[K.a].forEach(n => Metro.note(n.midi, 0, 1.8, .16)); dessiner(); },
  suivant: () => { if (++K.i < K.file.length) { poser(); dessiner(true); } else { const s = K.serie; K.mode = s ? 'accueil' : 'famille'; if (E.but) ACTIONS.but(E.but); else dessiner(true); if (s) dire(`Série finie : ${K.bons} sur ${K.file.length}`); } },
  metro: () => { if (Metro.etat.joue) Metro.arreter(); else { C.actif = false; Metro.demarrer(); } }, bpm: v => { reglerMetro({ bpm: Metro.r.bpm + +v }, false); majBpm(); }, taper: () => { Metro.taper(); reglerMetro({}, false); },
  accent: v => { const a = [...Metro.r.accents]; a[v] = (a[v] + 2) % 3; reglerMetro({ accents: a }); }, rythme: v => reglerMetro(RYTHMES[v][1]), mien: v => reglerMetro(D.lire(v).metro),
  garder: () => ouvrirBoite(`<form id="fgarder"><h2 style="margin-top:0">Garder ce réglage</h2><label class="champ">Nom<input id="g-nom" required maxlength="40" placeholder="Reggae du dimanche"></label><div class="l" style="margin-top:16px"><button class="b" type="submit">Garder</button><button class="b c" type="button" data-a="fermer">Annuler</button></div></form>`),
  oter: v => { const x = D.lire(v); D.supprimer(v); dessiner(); dire('Supprimé : ' + x.nom, () => { D.ecrire(v, x); dessiner(); }); },
  semaine: v => { const r = D.reglages(), n = r.semaine + +v; D.ecrire('reglages', n > 25 ? { ...r, semestre: 1 } : { ...r, semaine: Math.max(0, n) }); dessiner(); },
  semestre: v => { const r = D.reglages(); D.ecrire('reglages', { ...r, semestre: r.semestre + +v }); dessiner(); }, duree: v => { D.ecrire('reglages', { ...D.reglages(), duree: +v }); dessiner(); },
  exporter: async () => { const t = D.exporter(); try { await navigator.clipboard.writeText(t); dire('Copié. Colle-la dans une note à toi.'); } catch { ouvrirBoite(`<h2 style="margin-top:0">Ma sauvegarde</h2><p>Copie tout ce texte dans une note.</p><textarea rows="8" readonly aria-label="Sauvegarde" style="margin:12px 0">${h(t)}</textarea><button class="b" data-a="fermer">Fermer</button>`); } },
  installer: async () => { const i = E.invite; E.invite = null; await i?.prompt(); dessiner(); },
  majouvrir: () => location.reload(), majchercher: async () => { if (!navigator.onLine || !MAJ.suivi) return dire('Il faut internet pour chercher une mise à jour.'); try { await MAJ.suivi.update(); const n = MAJ.suivi.installing; dire(MAJ.prete || n ? 'Une nouvelle version arrive. Attends quelques secondes.' : 'Tu as la dernière version.'); } catch { dire('La recherche a échoué. Réessaie dans un moment.'); } },
  fichier: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([D.exporter()], { type: 'text/plain' })); a.download = `Piano-learning-sauvegarde-${D.jour()}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); dire('Sauvegarde mise dans tes téléchargements'); },
  importer: () => ouvrirBoite(`<form id="fimporter"><h2 style="margin-top:0">Restaurer</h2><p>Colle ta sauvegarde. Rien n'est effacé : la version la plus récente de chaque élément est gardée.</p><label class="champ">Choisir un fichier de sauvegarde<input type="file" id="i-fichier" accept=".txt,.json,text/plain"></label><textarea id="i-texte" rows="6" required aria-label="Sauvegarde à coller" style="margin-top:12px"></textarea><p id="i-err" role="alert" style="color:#B00020;font-weight:650"></p><div class="l" style="margin-top:14px"><button class="b" type="submit">Restaurer</button><button class="b c" type="button" data-a="fermer">Annuler</button></div></form>`)
};
// Un chant su garde une date de révision, pour ne pas l'oublier.
function marquer(id, statut, c) { D.ecrire(id, { ...c, statut, ...(statut === 'Su' && !c.revoir ? { niveau: 2, revoir: D.plus(D.jour(), c.frequence || 7) } : {}) }); }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (b) return ACTIONS[b.dataset.a]?.(b.dataset.v);
  const k = e.target.closest('[data-midi]'); if (k) { Metro.audio(); Metro.note(+k.dataset.midi, 0, 1.6, .3); }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('svg [role=button]')) { e.preventDefault(); ACTIONS[e.target.dataset.a](e.target.dataset.v); } });
document.addEventListener('input', e => {
  const t = e.target; if (Chant.saisie(t) || Aide.saisie(t) || Buts.saisie(t)) return;
  if (t.id === 'cherche') { E.cherche = t.value; $('#liste').innerHTML = listeChants(); }
  else if (t.id === 'm-bpm') { reglerMetro({ bpm: +t.value }, false); majBpm(); }
  else if (t.type === 'range' && t.dataset.m) { reglerMetro({ [t.dataset.m]: +t.value }, false); $('#v-' + t.dataset.m).textContent = t.value; }
  else if (t.id === 'c-texte') $('#c-apercu').innerHTML = lignesColle(t.value).map((x, i) => `<label class="choix"><input type="checkbox" checked data-i="${i}"><span style="overflow-wrap:anywhere">${h(x.titre)}${x.lien ? ' <span class="petit doux">avec vidéo</span>' : ''}</span></label>`).join('');
  else if (t.closest('#fchant') && !t.closest('#fchant').dataset.v) try { localStorage.setItem('touche-brouillon', JSON.stringify(lireForm())); } catch { /* brouillon non gardé */ }
});
document.addEventListener('change', e => {
  const t = e.target, v = t.dataset.v; if (Aide.change(t) || Buts.change(t) || Main.change(t) || Chant.change(t) || Pdf.change(t) || Films.change(t) || Trucs.change(t)) return;
  if (t.dataset.c === 'bloc') { D.noter(v, minutes(blocsSeance().find(b => b.id === v)), t.checked); if (E.chrono?.id === v) E.chrono = null; dessiner(); }
  else if (t.dataset.c === 'su') { const c = D.lire(v); marquer(v, t.checked ? 'Su' : 'En cours', c); dessiner(); if (t.checked) dire('Su. ' + quand(D.lire(v).revoir)); }
  else if (t.dataset.c === 'acquis') { D.cocher(v, t.checked); const o = [...document.querySelectorAll('details')].map(d => d.open); dessiner(); document.querySelectorAll('details').forEach((d, i) => { d.open = o[i]; }); }
  else if (t.dataset.c === 'voix') { D.ecrire('reglages', { ...D.reglages(), voix: t.checked }); dessiner(); }
  else if (t.id === 'x-ton') changerJeu({ ton: +t.value });
  else if (t.dataset.c === 'etape') { D.noterEssai(v, { n: t.checked ? 1 : 0 }); dessiner(); }
  else if (t.dataset.c === 'dur') { D.noterPartie(E.ouvert, W.sel, { d: t.checked }); dessiner(); }
  else if (t.id === 'i-fichier') { const f = t.files[0]; if (f && f.size < 5e6) f.text().then(x => { $('#i-texte').value = x; }); else if (f) $('#i-err').textContent = 'Ce fichier est trop gros pour une sauvegarde.'; }
  else if (t.dataset.sb) { const l = blocsSeance(), b = l[+t.dataset.i]; if (!b) return; if (t.dataset.sb === 't') { if (!t.value.trim()) return dessiner(); b.t = t.value.trim().slice(0, 40); } else b.min = Math.min(240, Math.max(1, Math.round(+t.value) || 10)); garderBlocs(l); dessiner(); }
  else if (t.id === 'w-tempo') { D.ecrire(E.ouvert, { ...D.lire(E.ouvert), tempo: +t.value ? Math.min(300, Math.max(20, +t.value)) : 0 }); dessiner(); }
  else if (t.id === 'c-date') ecrireCulte({ date: t.value }); else if (t.id === 'c-ajout') { if (t.value) ecrireCulte({ ids: [...D.culte().ids, t.value] }); }
  else if (t.dataset.c === 'metro') reglerMetro({ [v]: t.checked });
  else if (t.dataset.c === 'sept') changerJeu({ sept: t.checked, pos: C.pos === 3 ? 0 : C.pos }); else if (t.dataset.c === 'son') C.son = t.checked;
  else if (t.id === 's-prog') changerJeu({ prog: +t.value, pos: C.pos === 3 ? 0 : C.pos }); else if (t.id === 's-gamme') changerJeu({ gamme: t.value }); else if (t.id === 's-change') changerJeu({ change: t.value }); else if (t.id === 's-jeu') C.jeu = t.value;
  else if (t.id === 'd-freq') { const c = D.lire(E.ouvert), f = +t.value; D.ecrire(E.ouvert, { ...c, frequence: f, revoir: c.vu ? D.plus(c.vu, f || D.INTERVALLES[c.niveau]) : f ? D.plus(D.jour(), f) : c.revoir }); boiteChant(E.ouvert); dessiner(); }
  else if (t.id === 'd-genre') ACTIONS.dgenre(t.value); else if (t.id === 'd-basse') { X.basse = t.value; sonner(); dessiner(); } else if (t.id === 'd-instr') { E.instr = t.value; boiteChant(E.ouvert); } else if (t.id === 'k-noms') { K.sansNoms = t.checked; dessiner(); } else if (t.id === 't-racine') T.racine = +t.value; else if (t.id === 't-q') T.q = t.value;
  else if (t.dataset.m && t.type !== 'range') reglerMetro({ [t.dataset.m]: t.dataset.m === 'son' ? t.value : +t.value });
});
const lireForm = () => ({ titre: $('#f-titre').value, lien: $('#f-lien').value, type: $('#f-type').value, ton: $('#f-ton').value, mineur: $('#f-mineur').checked, frequence: +$('#f-freq').value, notes: $('#f-notes').value });
// À changer à chaque mise en ligne : l'élève peut vérifier qu'il a la dernière version.
const NUMERO = '1.6, du 28 décembre 2026';
const DANS_CLAUDE = !!window.claude, installee = () => matchMedia('(display-mode: standalone)').matches || location.protocol === 'file:';
const SIGNATURE = '<p class="main" style="font-size:22px;text-align:center;margin-top:34px">Créé par Daniel Noufe</p>';
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'fchant') {
    const n = lireForm(); n.notes = Methode.crochets(n.notes); const id = f.dataset.v || D.nouvelId('chant-');
    if (n.lien.trim() && !D.lien(n.lien)) { $('#f-err').textContent = 'Le lien doit commencer par https://'; $('#f-lien').focus(); return; }
    if (!D.ecrire(id, { statut: 'À apprendre', cree: D.jour(), ...(D.lire(id) || {}), ...n })) { $('#f-err').textContent = 'Écris un titre.'; $('#f-titre').focus(); return; }
    if (!f.dataset.v) try { localStorage.removeItem('touche-brouillon'); } catch { /* rien à effacer */ }
    E.demi = 0; $('#boite').close(); dessiner(); dire('Enregistré : ' + D.lire(id).titre);
  } else if (f.id === 'fobjectif') Buts.envoyer(); else if (f.id === 'ffiche') Films.envoyerFiche(f.dataset.v); else if (f.id === 'fvideo') { Films.envoyer();
  } else if (f.id === 'fpdf') { Pdf.enregistrer();
  } else if (f.id === 'factivite') {
    const id = f.dataset.v || D.nouvelId('act-'), ok = D.ecrire(id, { ...(D.lire(id) || {}), date: $('#a-date').value, type: $('#a-type').value, min: +$('#a-min').value || 0, chant: $('#a-chant').value, note: $('#a-note').value.trim() });
    if (!ok) return; $('#boite').close(); dessiner(); dire('Activité notée');
  } else if (f.id === 'fmesures') { const n = Math.min(160, Math.max(1, +$('#w-mes').value || 0)); D.ecrire(E.ouvert, { ...D.lire(E.ouvert), parties: Methode.parMesures(n) }); W.sel = 0; dessiner(true);
  } else if (f.id === 'fcolle') {
    const l = lignesColle($('#c-texte').value), type = $('#c-type').value; let n = 0;
    f.querySelectorAll('[data-i]').forEach(x => { if (x.checked && D.ecrire(D.nouvelId('chant-'), { ...l[x.dataset.i], type, cree: D.jour() })) n++; });
    $('#boite').close(); dessiner(); dire(n ? `${n} titre${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}` : 'Aucun titre coché');
  } else if (f.id === 'fgarder') { D.ecrire(D.nouvelId('rythme-'), { nom: $('#g-nom').value.trim(), metro: { ...Metro.r } }); $('#boite').close(); dessiner(); }
  else if (f.id === 'fimporter') { const n = D.importer($('#i-texte').value); if (n < 0) { $('#i-err').textContent = 'Ce texte n’est pas une sauvegarde de l’appli.'; return; } $('#boite').close(); dessiner(); dire(n ? `${n} élément${n > 1 ? 's' : ''} restauré${n > 1 ? 's' : ''}` : 'Tout était déjà à jour'); }
});
addEventListener('hashchange', () => { if (location.hash !== adresse() && lireAdresse()) dessiner(true); });
addEventListener('popstate', () => { if ($('#boite').open && !history.state?.boite) $('#boite').close(); });
$('#boite').addEventListener('close', () => { if (history.state?.boite) history.back(); });
D.suivre(quoi => { if (quoi === 'etat') { const s = $('#sauve'); if (s) s.textContent = SAUVE[D.etat]; } else { if (D.reglages().metro && !Metro.etat.joue) Metro.regler(D.reglages().metro); if (!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) dessiner(); } });
// Installation et mode hors ligne : seulement hors de Claude, sur une adresse web.
addEventListener('beforeinstallprompt', e => { e.preventDefault(); E.invite = e; if (E.vue === 'parcours') dessiner(); });
// Mises à jour : cherchées à l'ouverture et à chaque retour dans l'appli, au plus toutes les 10 minutes.
const MAJ = { suivi: null, vu: Date.now(), prete: false };
if (!DANS_CLAUDE && location.protocol.startsWith('http') && navigator.serviceWorker) {
  const deja = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').then(r => { MAJ.suivi = r; }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (deja) { MAJ.prete = true; $('#maj').hidden = false; } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - MAJ.vu > 6e5) { MAJ.vu = Date.now(); MAJ.suivi?.update().catch(() => {}); } });
}
addEventListener('pagehide', () => { if (LU.cle) Voix.arreter(); Chant.cacher(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { Trucs.cacher(); Chant.cacher(); if (W.sous === 'passages') Jeu.arreter(); Films.cacher(); Main.cacher(); } }); $('#boite').addEventListener('close', () => Chant.stop());
D.charger(); if (window.MES_DONNEES) D.importer(JSON.stringify(window.MES_DONNEES)); if (D.reglages().metro) Metro.regler(D.reglages().metro);
lireAdresse(); dessiner(); Temps.demarrer(); Pli.demarrer(); D.relier();
}
