// Écrans d'un chant : écouter sa progression, ses idées (passage, arpèges, pentatonique), et l'écoute du piano.
// app.js donne ses outils ; ce fichier rend les vues et les actions.
const EcransChant = o => {
  const { D, M, A, E, W, h, $, seg, jauge, options, avecVoix, dessiner, dire, aller, eveil } = o, I = Idees, V = '#D3FF3D', ORANGE = '#FF9F45', ROSE = '#FF8CC3', VIOLET = '#B983FF', BLEU = '#8FD3FF', TEINTES = [BLEU, ROSE, ORANGE, VIOLET];
  const P = { cle: '', pas: null, k: -1, ou: '', tout: false, avec: true }; // Lecture en cours.
  const Y = { onglet: 'passage', s: 0, i: 0 }; // Page des idées.
  const L = { etape: 'choix', s: 0, mode: 'attend', avec: false, arpege: false, clic: true, l: [], i: 0, res: [], juge: null, vu: null, boucle: '' }; // Écoute du piano.
  const chant = () => { const c = D.lire(E.ouvert); return c && !c.supprime ? c : null; };
  const noires = m => [1, 3, 6, 8, 10].includes(m % 12), tempo = c => Math.min(160, Math.max(40, c.tempo || 72));

  /* Passages et accords du chant */
  const lignes = notes => notes.split('\n').map(l => [...l.matchAll(/\[([^\]]{1,14})\]/g)].map(m => m[1].trim()).filter(s => I.accord(s))).filter(l => l.length);
  const passagesDe = c => { const vus = Methode.decouper(c.notes), l = (c.parties.length ? c.parties.map(p => vus.find(v => v.n === p.n)).filter(Boolean) : vus); return (l.length ? l : vus).map(v => ({ n: v.n, a: v.a.filter(s => I.accord(s)) })).filter(v => v.a.length); };
  const aIdees = c => c.idees.pa.length || c.idees.ph.length || c.idees.g || c.idees.d;
  const gardees = (c, a) => { const s = I.memo(a); return Object.fromEntries(c.idees.pa.filter(x => x.s === s).map(x => [x.i, x.a])); };
  const phraseGardee = (c, a) => c.idees.ph.find(x => x.s === I.memo(a))?.f;
  const tonDe = c => c.ton || M.expliquerTon(lignes(c.notes).flat())?.ton.nom || 'Do';
  const optionsJeu = (c, a, avec, plus = {}) => avec ? { temps: c.temps, idees: gardees(c, a), g: c.idees.g, d: c.idees.d, phrase: phraseGardee(c, a) && I.phrase(phraseGardee(c, a), tonDe(c), c.mineur), ...plus } : { temps: c.temps, ...plus };
  // Tout le chant, ligne par ligne, avec le numéro de chaque accord pour l'allumer dans les paroles.
  function partitionChant(c, avec, dem = 0) {
    const bem = c.ton ? M.enBemols((M.hauteur(c.ton).pc + dem + 120) % 12, c.mineur) : false, tr = s => dem ? M.transposer(I.propre(s), dem, bem) : s, r = { ev: [], pas: [], duree: 0 }; let n = 0, avant = null;
    for (const a of lignes(c.notes)) {
      const x = optionsJeu(c, a, avec); if (x.idees) x.idees = Object.fromEntries(Object.entries(x.idees).map(([k, s]) => [k, tr(s)])); if (x.phrase) x.phrase = x.phrase.map(y => ({ ...y, midi: y.midi + dem }));
      const p = I.partition(a.map(tr), { ...x, avant }), nom = I.memo(a); avant = p.pas.at(-1).notes;
      r.ev.push(...p.ev.map(e => ({ ...e, t: e.t + r.duree }))); r.pas.push(...p.pas.map(y => ({ ...y, t: y.t + r.duree, g: n + y.i, ligne: a.map(tr), nom }))); r.duree += p.duree; n += a.length;
    }
    return r;
  }

  /* Lecture : un seul son à la fois. ou dit sur quel écran elle a commencé. */
  const lieu = () => $('#boite').open ? 'boite' : `${E.vue}/${W.sous}/${E.ouvert}`;
  function jouer(cle, part, c, redessiner = true) {
    const meme = P.cle === cle; Jeu.arreter(); if (meme || !part.pas.length) return; o.silence(); P.cle = cle; P.pas = part.pas; P.k = -1; P.ou = lieu();
    Jeu.lancer(part, tempo(c), k => { P.k = k; allumer(); }, () => { P.cle = ''; P.pas = null; P.k = -1; eteindre(); if (P.ou === lieu()) redessiner ? dessiner() : libelles(); });
    if (redessiner) dessiner(); else libelles();
  }
  const eteindre = () => document.querySelectorAll('.joue-ici').forEach(e => e.classList.remove('joue-ici'));
  function libelles() { document.querySelectorAll('[data-jeu]').forEach(b => { b.textContent = P.cle === b.dataset.jeu ? 'Arrêter' : b.dataset.nom; }); }
  function allumer() {
    eteindre(); const x = P.pas?.[P.k]; if (!x) return; const z = $('#j-vue'); if (z) z.innerHTML = enCours(x);
    if (x.g !== undefined) { const e = document.querySelectorAll('#boite .grille .ac')[x.g]; if (e) { e.classList.add('joue-ici'); e.scrollIntoView({ block: 'nearest' }); } }
    // Une idée jouée allume sa propre carte ; un passage entier allume la rangée d'accords.
    const paire = /^p[sac]\d/.test(P.cle), zone = paire ? document.querySelector(`[data-jeu="${P.cle}"]`)?.closest('.carte') : /^(prog|ac)/.test(P.cle) ? $('main') : null, i = P.cle.startsWith('pc') ? x.i - Y.i : x.i;
    zone?.querySelectorAll(`[data-jp="${i}${x.idee ? 'i' : ''}"]`).forEach(e => e.classList.add('joue-ici'));
  }
  const bouton = (cle, nom, a, v = '', cl = 'b') => `<button class="${cl}" data-a="${a}" data-v="${h(v)}" data-jeu="${h(cle)}" data-nom="${h(nom)}">${P.cle === cle ? 'Arrêter' : nom}</button>`;
  // Clavier : [midi, nom, couleur, numéro]. Le nom des touches noires passe au-dessus.
  function touches(l, de, nb) {
    while (noires(de)) de--; const a = new Map(l.map(x => [x[0], x])), fin = Math.max(...a.keys()); let x = 0, w = '', b = '', t = '';
    for (let m = de; x < nb * 23 || m <= fin || noires(m - 1); m++) { const e = a.get(m), n = noires(m), cx = n ? x : x + 11.5, f = e ? e[2] : n ? '#141216' : '#fff';
      if (n) b += `<rect x="${x - 7}" y="16" width="14" height="46" rx="2" fill="${f}" stroke="#141216" stroke-width="1.5"/>`; else { w += `<rect x="${x + .5}" y="16" width="22" height="78" rx="3" fill="${f}" stroke="#141216"/>`; x += 23; }
      if (e) t += `<text x="${cx}" y="${n ? 11 : 108}">${h(e[1])}</text>${e[3] ? `<text x="${cx}" y="${n ? 50 : 86}">${e[3]}</text>` : ''}`; }
    return `<svg class="cn" viewBox="0 0 ${x} 112" role="img" aria-label="${h(l.map(e => e[1]).join(', '))}">${w}${b}${t}</svg>`;
  }
  const nomNote = (m, a) => a?.notes.find(n => n.pc === m % 12)?.nom || M.transposer('Do', m % 12, a ? /♭/.test(a.nom) : false);
  const enCours = x => { const a = I.accord(x.s); return `<p class="grand-ac"><b>${h(x.s)}</b>${x.idee ? ' <span>accord de passage</span>' : ''}</p>${touches(x.notes.map(n => [n.midi, n.nom, x.idee ? BLEU : V]), Math.min(53, x.notes[0].midi), 14)}<p class="petit">Main gauche : ${h(nomNote(x.basse, a))}</p>`; };
  const puces = (a, id = {}, action, sel) => `<div class="puces">${a.map((s, i) => `<${action ? `button data-a="${action}" data-v="${i}" aria-pressed="${i === sel}"` : 'span'} data-jp="${i}">${h(I.propre(s))}</${action ? 'button' : 'span'}>${id[i] ? `<span class="idee" data-jp="${i}i">${h(id[i])}</span>` : ''}`).join('')}</div>`;

  /* Cartes ajoutées à la fiche d'un chant */
  function cartes(c) {
    const l = passagesDe(c); if (!l.length) return ''; const p = l[passageChoisi(c, l)], a = aIdees(c), avec = P.avec && !!a, ec = c.ecoute;
    return `<div class="carte" style="margin-top:14px"><h2 style="margin:0;font-size:23px">Écouter la progression</h2>${l.length > 1 || lignes(c.notes).length > 1 ? seg('ptout', [[0, 'Ce passage'], [1, 'Tout le chant']], P.tout ? 1 : 0, 'Ce que tu écoutes') : ''}${a ? seg('pavec', [[0, 'Simple'], [1, 'Avec mes idées']], avec ? 1 : 0, 'Version') : ''}
      <p style="margin-top:10px;font-weight:650;overflow-wrap:anywhere">${P.tout ? 'Du début à la fin' : h(p.n)}</p>${P.tout ? '' : puces(p.a, avec ? gardees(c, p.a) : {})}<div id="j-vue">${P.pas?.[P.k] ? enCours(P.pas[P.k]) : ''}</div>
      <div class="l">${bouton('prog', 'Écouter', 'pjouer', '', 'b large')}</div><div class="tempo"><button class="b c" data-a="ptempo" data-v="-4" aria-label="Plus lent">−</button><p><b>${tempo(c)}</b> par minute</p><button class="b c" data-a="ptempo" data-v="4" aria-label="Plus vite">+</button></div>
      <label class="champ">Durée de chaque accord<select id="p-temps">${options([[1, '1 temps'], [2, '2 temps'], [3, '3 temps'], [4, '4 temps, une mesure'], [8, '8 temps, deux mesures']], c.temps)}</select></label></div>
    <div class="carte" style="background:var(--citron)"><h2 style="margin:0;font-size:23px">L'appli t'écoute</h2><p style="margin-top:4px">Joue sur ton piano, avec le micro ou un câble. Elle dit si l'accord est bon.</p><button class="b large" data-a="ecouvrir">M'écouter jouer</button>${ec ? `<p style="margin-top:12px"><b>Dernière écoute, ${h(ec.s)} : ${ec.ok} sur ${ec.n}.</b> ${h(ec.t)}</p>` : ''}</div>
    <div class="carte" style="background:var(--orange)"><h2 style="margin:0;font-size:23px">Idées pour ce chant</h2><p style="margin-top:4px">Accords de passage, arpèges et pentatoniques, faits pour ses accords. Écoute, puis garde ce qui te plaît.</p><button class="b large" data-a="idouvrir">Voir les idées</button></div>
    ${a ? `<div class="carte"><h3>Mes idées gardées</h3>${c.idees.pa.length ? `<div class="lb"><span><b>${c.idees.pa.length} accord${c.idees.pa.length > 1 ? 's' : ''} de passage</b><br>${h([...new Set(c.idees.pa.map(x => x.a))].join(', '))}</span><button class="b c" data-a="idouvrir" data-v="passage">Ouvrir</button></div>` : ''}${c.idees.g || c.idees.d ? `<div class="lb"><span><b>Arpège</b><br>${[c.idees.g && 'main gauche : ' + I.ARPEGES[c.idees.g].t.toLowerCase(), c.idees.d && 'main droite : ' + I.ARPEGES[c.idees.d].t.toLowerCase()].filter(Boolean).join(', ')}</span><button class="b c" data-a="idouvrir" data-v="arpege">Ouvrir</button></div>` : ''}${c.idees.ph.length ? `<div class="lb"><span><b>${c.idees.ph.length} phrase${c.idees.ph.length > 1 ? 's' : ''}</b><br>à la fin d'un passage</span><button class="b c" data-a="idouvrir" data-v="penta">Ouvrir</button></div>` : ''}</div>` : ''}`;
  }
  const passageChoisi = (c, l) => { const n = c.parties[W.sel]?.n, i = l.findIndex(p => p.n === n); return i >= 0 ? i : 0; };
  const boutonsBoite = c => lignes(c.notes).length ? `<div class="deux" style="margin-bottom:10px">${bouton('boite', 'Écouter les accords', 'pboite')}<button class="b v" data-a="ecouvrir">M'écouter jouer</button></div><button class="b c large" style="margin:0 0 12px;background:var(--orange)" data-a="idouvrir">Idées pour ce chant</button>` : '';

  /* Page des idées */
  const retour = `<button class="b c" data-a="chretour">Retour au chant</button>`;
  function vueIdees() {
    const c = chant(), l = c ? passagesDe(c) : []; if (!l.length) { W.sous = 'liste'; return o.liste(); } Y.s = Math.min(Y.s, l.length - 1); const p = l[Y.s]; Y.i = Math.min(Y.i, p.a.length - 1);
    const corps = { passage: idPassage, arpege: idArpege, penta: idPenta }[Y.onglet](c, p);
    return `${retour}<h1 style="font-size:31px;margin-top:16px">Idées pour ton chant</h1><p style="font-weight:650;overflow-wrap:anywhere">${h(c.titre)}, ton de ${h(tonDe(c))}${c.mineur ? ' mineur' : ''}</p>${seg('ionglet', [['passage', 'Passage'], ['arpege', 'Arpèges'], ['penta', 'Penta']], Y.onglet, 'Genre d’idée')}
    ${l.length > 1 ? `<label class="champ">Passage du chant<select id="i-passage">${options(l.map((x, i) => [i, x.n]), Y.s)}</select></label>` : ''}${corps}
    <div class="carte" style="background:var(--noir);color:#fff;margin-top:14px"><h2 style="margin:0;font-size:21px">Compare sur tout le passage</h2><p style="margin:4px 0 10px">${aIdees(c) ? 'Écoute sans idée, puis avec celles que tu as gardées.' : 'Garde une idée, puis compare ici.'}</p><div class="deux">${bouton('sans', 'Sans idée', 'icompare', '0', 'b c')}<button class="b v" data-a="icompare" data-v="1" data-jeu="avec" data-nom="Avec mes idées"${aIdees(c) ? '' : ' disabled'}>${P.cle === 'avec' ? 'Arrêter' : 'Avec mes idées'}</button></div></div>`;
  }
  const boutonGarder = (oui, a, v) => `<button class="b ${oui ? 'v' : 'c'}" data-a="${a}" data-v="${h(v)}" aria-pressed="${!!oui}">${oui ? 'Gardé ✓' : 'Garder'}</button>`;
  function idPassage(c, p) {
    const n = p.a.length; if (n < 2) return '<p style="margin-top:14px">Ce passage n’a qu’un accord. Choisis-en un autre.</p>'; Y.i = Math.min(Y.i, n - 2); const a = p.a[Y.i], b = p.a[Y.i + 1], g = gardees(c, p.a), l = I.passages(a, b, tonDe(c));
    return `<p style="margin:14px 0 6px;font-weight:650">Entre quels accords ?</p><div class="puces">${p.a.slice(0, -1).map((s, i) => `<button data-a="ipaire" data-v="${i}" aria-pressed="${i === Y.i}">${h(I.propre(s))} › ${h(I.propre(p.a[i + 1]))}${g[i] ? ' ✓' : ''}</button>`).join('')}</div>
    ${l.map((x, k) => { const notes = M.position(x.accord, 0), t = TEINTES[k % 4]; return `<div class="carte" style="margin-top:10px"><div class="chemin"><b data-jp="0">${h(I.propre(a))}</b><i>›</i><b data-jp="0i" style="background:${t}">${h(x.s)}</b><i>›</i><b data-jp="1">${h(I.propre(b))}</b></div>${touches(notes.map(z => [z.midi, z.nom, t]), Math.min(notes[0].midi, 55 + 5), 10)}${avecVoix('id-' + k, x.titre, `<p><b>${x.titre}.</b> ${h(x.dit)}</p>`)}<p class="petit" style="margin:6px 0 10px">Main gauche : ${h(nomNote(36 + x.accord.basse, x.accord))}. À jouer sur le dernier temps.</p><div class="deux">${bouton('ps' + k, 'Sans', 'iessai', `${k} sans`, 'b c')}${bouton('pa' + k, 'Avec', 'iessai', `${k} avec`)}</div><div class="deux">${bouton('pc' + k, 'Dans le passage', 'iessai', `${k} chant`, 'b c')}${boutonGarder(g[Y.i] === x.s, 'igarde', x.s)}</div></div>`; }).join('') || '<p style="margin-top:14px">Pas d’idée pour ces deux accords.</p>'}`;
  }
  function idArpege(c, p) {
    const a = I.accord(p.a[Y.i]), t = pc => { const i = a.notes.findIndex(n => n.pc === pc); return [V, ORANGE, VIOLET, ROSE, BLEU][i]; };
    return `<p style="margin:14px 0 6px;font-weight:650">Sur quel accord ?</p>${puces(p.a, {}, 'iaccord', Y.i)}
    ${Object.entries(I.ARPEGES).map(([id, x]) => { const l = I.arpege(id, a), vus = new Map(); l.forEach((n, i) => vus.set(n.midi, [n.midi, n.nom, t(n.midi % 12), [vus.get(n.midi)?.[3], i + 1].filter(Boolean).join(' ')])); const k = [...vus.values()], de = Math.min(...vus.keys()); return `<div class="carte" style="margin-top:10px"><h3>Main ${x.main === 'G' ? 'gauche' : 'droite'} : ${x.t.toLowerCase()}</h3>${touches(k, de - 2, 11)}<p style="margin:4px 0 10px"><b>Suis les numéros.</b> ${x.dit}</p><div class="deux">${bouton('ar' + id, 'Écouter', 'iarp', id)}${bouton('ac' + id, 'Dans le passage', 'iarpc', id, 'b c')}</div><div class="deux">${boutonGarder(c.idees[x.main === 'G' ? 'g' : 'd'] === id, 'igardearp', id)}</div></div>`; }).join('')}
    <button class="b v large" data-a="ecouvrir" data-v="arpege">M'écouter jouer en arpèges</button>`;
  }
  function idPenta(c, p) {
    const ton = tonDe(c), g = I.penta(ton, c.mineur), de = g[0].midi - 2, gardee = phraseGardee(c, p.a);
    return `<div class="carte" style="margin-top:14px"><h3>Les 5 notes de ce chant</h3>${touches(g.map(n => [n.midi, n.nom, V]), de, 10)}${avecVoix('id-p', 'la pentatonique', `<p><b>Pentatonique de ${h(ton)}${c.mineur ? ' mineur' : ''} : ${g.slice(0, 5).map(n => n.nom).join(', ')}.</b> Ces notes vont avec les accords du ton, sans fausse note.</p>`)}</div>
    ${I.PHRASES.map((x, k) => { const l = I.phrase(x.id, ton, c.mineur), vus = new Map(); l.forEach((n, i) => vus.set(n.midi, [n.midi, n.nom, V, [vus.get(n.midi)?.[3], i + 1].filter(Boolean).join(' ')])); return `<div class="carte" style="margin-top:10px;background:${[ORANGE, BLEU, ROSE, '#EAFFA0'][k]}"><h3>Phrase ${k + 1} : ${x.t.toLowerCase()}</h3>${touches([...vus.values()], de, 10)}<p style="margin:4px 0 10px">${x.dit}</p><div class="deux">${bouton('ph' + x.id, 'Écouter', 'iphrase', x.id)}${bouton('pp' + x.id, 'Dans le passage', 'iphrasec', x.id, 'b c')}</div><div class="deux">${boutonGarder(gardee === x.id, 'igardeph', x.id)}</div></div>`; }).join('')}`;
  }
  const ecrireIdees = (c, n) => { D.ecrire(E.ouvert, { ...D.lire(E.ouvert), idees: { ...c.idees, ...n } }); dessiner(); };
  const courant = () => { const c = chant(), p = passagesDe(c)[Y.s]; return { c, p, s: I.memo(p.a) }; };

  /* Écoute du piano */
  const nomsPc = l => l.map(p => nomNote(p, L.att)).join(', ');
  const morceauL = (c, p) => { const x = optionsJeu(c, p.a, L.avec); return I.partition(p.a, { ...x, phrase: null, g: null, d: null }).pas; };
  function attendre() { // Prépare le juge pour l'accord en cours.
    const x = L.l[L.i]; L.att = I.accord(x.s); L.fautes = 0; L.vu = null; L.debut = performance.now(); L.avant = L.i ? I.accord(L.l[L.i - 1].s).notes.map(n => n.pc) : null; L.relache = !!L.avant && L.avant.join() === L.att.notes.map(n => n.pc).join(); L.haut = -200; neuf();
  }
  const neuf = (libre = []) => { L.juge = Ecoute.juge(L.att.notes.map(n => n.pc), { libre: [L.att.basse, ...libre], cumul: L.arpege, midi: Ecoute.etat.type === 'midi' }); };
  // Accord joué sans la main gauche : on nomme sa position. Seulement au câble, où chaque touche est connue.
  function positionJouee(notes) { if (Ecoute.etat.type !== 'midi' || L.arpege) return ''; const d = notes.map(n => n.midi).filter(m => m >= 48).sort((a, b) => a - b)[0], k = L.att.notes.findIndex(n => n.pc === d % 12); return k > 0 && L.att.notes.length < 5 ? `, ${A.nomPos(L.att.q, k).toLowerCase()}` : ''; }
  function entendre(notes, niveau) {
    const z = $('#l-son'); if (z) z.style.setProperty('--n', Math.max(0, Math.min(1, (niveau + 75) / 60)).toFixed(2));
    if (E.vue !== 'chants' || W.sous !== 'ecoute' || !L.juge || !['essai', 'jeu'].includes(L.etape) || L.compte > 0) return;
    const t = $('#l-notes'); if (t) t.textContent = notes.length ? 'J’entends : ' + nomsPc([...new Set(notes.map(n => n.midi % 12))].sort((a, b) => a - b)) : 'J’écoute…';
    const age = performance.now() - L.debut, midi = Ecoute.etat.type === 'midi';
    // Le même accord revient : il faut l'entendre rejouer. Sinon, l'accord d'avant qui résonne encore ne compte pas.
    if (L.relache) { if (!notes.length || (!midi && niveau > L.haut + 5 && age > 350)) L.relache = false; L.haut = L.haut < -150 ? niveau : Math.min(L.haut, niveau); return; }
    if (L.avant && Ecoute.comparer(notes, L.avant, [L.att.basse], midi).juste) return;
    if (!midi && L.avant && age < 1100) { if (!L.doux) { L.doux = true; neuf(L.avant); } } else if (L.doux) { L.doux = false; neuf(); }
    const r = L.juge(notes); if (r.etat === 'juste') return reussi(notes); if (r.etat === 'faux') { const cle = r.manque + '|' + r.trop; if (cle !== L.vu?.cle) { L.vu = { ...r, cle }; if (!L.doux) L.fautes++; const e = $('#l-faute'); if (e) e.innerHTML = faute(L.vu); } }
  }
  const enTrop = r => !r.manque.length && r.trop.length === 1 ? r.trop[0] : null;
  function phraseFaute(r) { const e = Ecoute.erreur(r); return e ? `Tu as joué ${nomNote(e.jouee, L.att)} au lieu de ${nomNote(e.voulue, L.att)}` : enTrop(r) !== null ? `Une touche en trop : ${nomNote(enTrop(r), L.att)}` : r.trop.length ? 'Pas le bon accord' : `Il manque ${nomsPc(r.manque)}`; }
  function faute(r) {
    if (!r) return ''; const e = Ecoute.erreur(r), p = M.position(L.att, 0).map(n => [n.midi, n.nom, r.manque.includes(n.midi % 12) ? BLEU : V]); if (e) { const x = p.find(n => n[0] % 12 === e.voulue)[0]; let m = x + ((e.jouee - e.voulue + 18) % 12) - 6; p.push([m, nomNote(e.jouee, L.att), ROSE]); } else if (enTrop(r) !== null) { const bas = p[0][0]; p.push([bas + (enTrop(r) - bas % 12 + 12) % 12, nomNote(enTrop(r), L.att), ROSE]); }
    return `<div class="carte" role="status"><h3>${h(phraseFaute(r))}</h3>${touches(p, Math.min(...p.map(n => n[0])), 9)}<p class="petit">${e || enTrop(r) !== null ? '<b>Rose</b> : jouée en trop. ' : ''}${r.manque.length ? '<b>Bleu</b> : il la faut. ' : ''}<b>Vert</b> : juste.</p></div>`;
  }
  function noter(etat, dit) { L.res[L.i] = { s: L.l[L.i].s, etat, dit }; }
  function reussi(notes) {
    if (L.etape === 'essai') { L.i++; if (L.i < L.l.length) { attendre(); dessiner(); } else { D.ecrire('reglages', { ...D.reglages(), essai: true }); L.etape = 'pret'; L.juge = null; dessiner(true); dire('Ton piano est bien entendu'); } return; }
    if (L.res[L.i]) return; const pos = positionJouee(notes);
    if (L.mode === 'tempo') { const r = (performance.now() - L.t0) / 1000 - L.l[L.i].t * 60 / L.bpm - (Ecoute.etat.type === 'midi' ? .06 : .4), tard = r > Math.max(.3, 21 / L.bpm); noter(tard ? 'retard' : 'bon', tard ? 'Juste, mais en retard' : 'Juste, à temps' + pos); dessiner(); return; }
    noter(L.fautes ? 'faux' : 'bon', L.fautes ? `Trouvé après une erreur. ${L.vu ? phraseFaute(L.vu) : ''}` : 'Juste du premier coup' + pos); suivant();
  }
  function suivant() { if (++L.i >= L.l.length) return finir(); attendre(); dessiner(); }
  // Au tempo : l'accord change avec le temps, joué ou non.
  function battre() {
    if (L.etape !== 'jeu' || L.mode !== 'tempo') return; const b = 60 / L.bpm, t = (performance.now() - L.t0) / 1000 / b, temps = Math.floor(t);
    if (temps !== L.dernier) { L.dernier = temps; if (L.clic && Ecoute.etat.type === 'midi') Metro.clic(((temps % 4) + 4) % 4 === 0); const c = -temps; if (c !== L.compte) { const avant = L.compte; L.compte = Math.max(0, c); if (avant > 0) dessiner(); } const z = $('#l-temps'); if (z) { z.classList.remove('bat'); void z.offsetWidth; z.classList.add('bat'); } }
    const x = L.l[L.i], fin = x.t + x.d + (L.i === L.l.length - 1 ? .5 : .35); if (t < fin) return;
    if (!L.res[L.i]) noter('faux', L.vu ? phraseFaute(L.vu) : 'Pas entendu à temps'); suivant();
  }
  function commencer(l, boucle = '') { Jeu.arreter(); o.silence(); Metro.audio(); const c = chant(); Object.assign(L, { etape: 'jeu', l, i: 0, res: [], boucle, bpm: L.lent || tempo(c), dernier: null, compte: 0 }); clearInterval(L.h); if (boucle) L.mode = 'attend'; if (L.mode === 'tempo') { L.t0 = performance.now() + 4 * 60000 / L.bpm; L.compte = 4; L.h = setInterval(battre, 30); } attendre(); eveil(true); dessiner(true); }
  function finir() {
    clearInterval(L.h); L.juge = null; L.etape = 'bilan'; eveil(false); const ok = L.res.filter(r => r.etat !== 'faux').length, f = L.res.find(r => r.etat === 'faux') || L.res.find(r => r.etat === 'retard');
    if (!L.boucle) { const c = chant(); D.ecrire(E.ouvert, { ...c, ecoute: { j: D.jour(), s: passagesDe(c)[L.s].n, ok, n: L.res.length, t: f ? `À revoir : ${f.s}.` : 'Tout était juste.' } }); } dessiner(true);
  }
  function quitterEcoute() { if (!Ecoute.etat.type && L.etape === 'choix') return; clearInterval(L.h); Ecoute.arreter(); L.juge = null; L.etape = 'choix'; eveil(false); }
  Ecoute.suivre(entendre, () => { if (E.vue === 'chants' && W.sous === 'ecoute') { if (Ecoute.etat.type === 'midi' && Ecoute.etat.actif && L.etape === 'choix') L.etape = 'pret'; if (Ecoute.etat.erreur && L.etape !== 'choix') { clearInterval(L.h); L.juge = null; L.etape = 'choix'; } dessiner(); } });
  const onde = () => `<div class="onde" id="l-son" aria-hidden="true">${[14, 26, 44, 30, 52, 38, 58, 34, 48, 24, 40, 20, 12].map(x => `<i style="height:${x}px"></i>`).join('')}</div>`;
  const ENTENDU = '<p id="l-notes" style="text-align:center;font-weight:750;min-height:26px">J’écoute…</p>';
  function vueEcoute() {
    const c = chant(), l = c ? passagesDe(c) : []; if (!l.length) { quitterEcoute(); W.sous = 'liste'; return o.liste(); } L.s = Math.min(L.s, l.length - 1); const e = Ecoute.etat, p = l[L.s];
    if (L.etape === 'essai') { const x = L.l[L.i]; return `<div class="l e"><button class="b c" data-a="chretour">Quitter</button><b>Essai ${L.i + 1} sur ${L.l.length}</b></div><h1 style="font-size:31px;margin-top:16px">Essai avec ton piano</h1><div class="carte" style="background:var(--citron);margin-top:12px"><p>Joue cet accord et tiens-le 2 secondes.</p><p class="geant">${h(x.s)}</p><p style="font-weight:700">${L.att.notes.map(n => n.nom).join(', ')}</p>${onde()}${ENTENDU}</div><div class="carte">${L.l.map((y, i) => `<div class="lb"><span><b>${h(y.s)}</b></span><span class="etiq" style="background:${i < L.i ? V : 'var(--clair)'}">${i < L.i ? 'Reconnu' : i === L.i ? 'En cours' : 'Ensuite'}</span></div>`).join('')}</div><div class="carte"><p><b>L'appli se trompe ?</b> Rapproche le téléphone du piano. Lâche la pédale. Coupe les autres sons.</p></div><button class="b c large" data-a="lpasser">Passer l'essai</button>`; }
    if (L.etape === 'pret') return `<button class="b c" data-a="chretour">Quitter</button><h1 style="font-size:31px;margin-top:16px">Prêt à t'écouter</h1><p style="font-weight:650">${e.type === 'midi' ? 'Piano branché' + (e.pianos.length ? ' : ' + h((e.pianos.find(x => x.id === e.piano) || e.pianos[0]).nom) : '') : 'Micro allumé'}. <button class="lien" data-a="lsource">Changer</button></p>${choixPiano()}
      <div class="carte" style="margin-top:12px">${l.length > 1 ? `<label class="champ" style="margin-top:0">Passage<select id="l-passage">${options(l.map((x, i) => [i, x.n]), L.s)}</select></label>` : ''}${puces(p.a, L.avec ? gardees(c, p.a) : {})}
      <p style="margin:14px 0 0;font-weight:700">Comment jouer</p>${seg('lmode', [['attend', 'Attends-moi'], ['tempo', 'Au tempo']], L.mode, 'Comment jouer')}<p class="petit" style="margin-top:6px">${L.mode === 'attend' ? 'L’appli passe à la suite seulement quand l’accord est bon.' : `L’accord change tous les ${c.temps} temps, à ${tempo(c)} par minute.`}</p>
      ${aIdees(c) ? `<label class="choix"><input type="checkbox" data-c="lavec" id="l-avec"${L.avec ? ' checked' : ''}><span>Avec mes accords de passage</span></label>` : ''}<label class="choix"><input type="checkbox" data-c="larpege" id="l-arpege"${L.arpege ? ' checked' : ''}><span>Je joue en arpèges, note par note</span></label>${L.mode === 'tempo' && e.type === 'midi' ? `<label class="choix"><input type="checkbox" data-c="lclic" id="l-clic"${L.clic ? ' checked' : ''}><span>Entendre le clic</span></label>` : ''}</div>
      <button class="b v large" data-a="lcommencer">Commencer</button>${e.type === 'micro' ? '<p class="petit" style="margin-top:12px">Avec le micro, l’appli reste muette pendant que tu joues. Suis le temps à l’écran.</p>' : ''}`;
    if (L.etape === 'jeu') { const x = L.l[L.i], fait = L.res[L.i], fin = L.boucle ? `${Math.min(5, Math.floor(L.i / 2) + 1)} fois sur 5` : `${L.i + 1} sur ${L.l.length}`, de = Math.max(0, Math.min(L.i - 1, L.l.length - 4));
      return `<div class="l e"><button class="b c" data-a="larreter">Arrêter</button><b>${fin}${L.mode === 'tempo' ? `, à ${L.bpm}` : ''}</b></div><h1 style="font-size:31px;margin-top:16px">${L.compte > 0 ? 'Prépare-toi' : 'Je t’écoute'}</h1><div class="suite-l">${L.l.slice(de, de + 4).map((y, j) => { const k = de + j, r = L.res[k]; return `<span class="${k === L.i ? 'ici' : ''}" style="background:${r ? r.etat === 'bon' ? V : r.etat === 'retard' ? ORANGE : ROSE : '#fff'}">${h(y.s)}<small>${r ? { bon: 'juste', retard: 'en retard', faux: 'à revoir' }[r.etat] : k === L.i ? 'joue' : 'ensuite'}</small></span>`; }).join('')}</div>
      <div class="carte" id="l-temps" style="background:${fait ? 'var(--citron)' : 'var(--rose)'};margin-top:10px"><p style="font-weight:750">${L.compte > 0 ? `Premier accord dans ${L.compte}` : fait ? 'Bien. Garde le temps.' : 'Joue'}</p><div class="l e"><p class="geant">${h(x.s)}</p><b>${L.att.notes.map(n => n.nom).join(', ')}</b></div>${onde()}${ENTENDU}</div><div id="l-faute">${fait ? '' : faute(L.vu)}</div><div class="deux">${L.mode === 'attend' ? '<button class="b c" data-a="lsauter">Passer cet accord</button>' : ''}<button class="b" data-a="lcommencer">Recommencer</button></div>`; }
    if (L.etape === 'bilan') { const n = L.res.length, ok = L.res.filter(r => r.etat !== 'faux').length, i = L.res.findIndex(r => r.etat !== 'bon'), de = i > 0 ? i - 1 : 0, paire = i >= 0 && n > 1 && [L.res[de].s, L.res[de + 1].s];
      return `<button class="b c" data-a="chretour">Retour au chant</button><h1 style="font-size:31px;margin-top:16px">${L.boucle ? h(L.boucle) : 'Ton passage'} : ${ok} sur ${n}</h1><div style="display:flex;margin:10px 0;--j:var(--citron)">${jauge(Math.round(100 * ok / n), 'Accords justes')}</div>
      <div class="carte">${L.res.map(r => `<div class="lb"><span><b style="font-size:20px">${h(r.s)}</b><br>${h(r.dit)}</span><span class="etiq" style="background:${{ bon: V, retard: ORANGE, faux: ROSE }[r.etat]}">${{ bon: 'Bon', retard: 'En retard', faux: 'À revoir' }[r.etat]}</span></div>`).join('')}</div>
      ${paire && paire[0] !== paire[1] ? `<div class="carte" style="background:var(--citron)"><h2 style="margin:0;font-size:22px">Travaille d'abord ${h(paire[0])} vers ${h(paire[1])}</h2><p style="margin-top:4px">Joue seulement ces 2 accords, lentement, 5 fois. L'appli compte.</p><button class="b large" data-a="lpaire" data-v="${h(paire.join('|'))}">Travailler ces 2 accords</button></div>` : i < 0 ? '<div class="carte" style="background:var(--citron)"><p><b>Tout est juste.</b> Essaie au tempo, ou prends le passage suivant.</p></div>' : ''}
      <div class="deux"><button class="b" data-a="lrejouer">${L.mode === 'tempo' && ok < n ? `Rejouer à ${Math.max(40, L.bpm - 8)}` : 'Rejouer'}</button><button class="b c" data-a="lautre">${L.s + 1 < l.length && !L.boucle ? 'Passage suivant' : 'Autre passage'}</button></div>`; }
    return `${retour}<h1 style="font-size:31px;margin-top:16px">Comment t'écouter ?</h1>${e.erreur ? `<div class="carte" style="background:var(--rose);margin-top:12px"><p role="alert"><b>${h(e.erreur)}</b></p></div>` : ''}
      <div class="carte" style="margin-top:12px"><div class="l e"><h2 style="margin:0;font-size:22px">Avec le micro</h2><span class="etiq" style="background:var(--citron)">Sans câble, tout piano</span></div><p style="margin-top:6px">Pose le téléphone sur le piano, dans une pièce calme. L'appli reconnaît <b>l'accord</b> et <b>le moment</b>.</p><button class="b large" data-a="lmicro">${e.type === 'micro' && !e.erreur ? 'Un instant…' : 'Allumer le micro'}</button></div>
      <div class="carte"><div class="l e"><h2 style="margin:0;font-size:22px">Avec un câble USB ou MIDI</h2><span class="etiq" style="background:${BLEU}">Piano numérique</span></div><p style="margin-top:6px">L'appli reçoit <b>chaque touche</b>. C'est le plus précis. Tu peux changer de piano quand tu veux.</p><button class="b large" data-a="lmidi">${e.type === 'midi' ? 'Chercher encore' : 'Chercher mon piano'}</button></div>
      <div class="carte" style="background:var(--citron)"><p><b>Ton son reste ici.</b> Il est analysé sur ton téléphone. Rien n'est enregistré ni envoyé.</p></div>`;
  }
  const choixPiano = () => Ecoute.etat.type === 'midi' && Ecoute.etat.pianos.length > 1 ? `<label class="champ">Piano<select id="l-piano">${options([['', 'Tous les pianos branchés'], ...Ecoute.etat.pianos.map(p => [p.id, p.nom])], Ecoute.etat.piano)}</select></label>` : '';
  const partir = () => { const c = chant(); commencer(morceauL(c, passagesDe(c)[L.s])); };

  const actions = {
    ptout: v => { Jeu.arreter(); P.tout = +v === 1; dessiner(); }, pavec: v => { Jeu.arreter(); P.avec = +v === 1; dessiner(); },
    pjouer: () => { const c = chant(), l = passagesDe(c), p = l[passageChoisi(c, l)], avec = P.avec && aIdees(c); jouer('prog', P.tout ? partitionChant(c, avec) : I.partition(p.a, optionsJeu(c, p.a, avec)), c); },
    pboite: () => { const c = chant(); jouer('boite', partitionChant(c, P.avec && aIdees(c), E.demi), c, false); },
    ptempo: v => { const c = chant(); Jeu.arreter(); D.ecrire(E.ouvert, { ...c, tempo: Math.min(160, Math.max(40, tempo(c) + +v)) }); dessiner(); },
    chretour: () => { Jeu.arreter(); quitterEcoute(); W.sous = 'atelier'; dessiner(true); },
    idouvrir: v => { const c = chant(), l = passagesDe(c); if (['passage', 'arpege', 'penta'].includes(v)) Y.onglet = v; Y.s = passageChoisi(c, l); Y.i = 0; Jeu.arreter(); $('#boite').close(); W.sous = 'idees'; aller('chants'); },
    ionglet: v => { Jeu.arreter(); Y.onglet = v; dessiner(); }, ipaire: v => { Jeu.arreter(); Y.i = +v; dessiner(); }, iaccord: v => { Jeu.arreter(); Y.i = +v; dessiner(); },
    icompare: v => { const { c, p } = courant(); jouer(+v ? 'avec' : 'sans', I.partition(p.a, optionsJeu(c, p.a, +v === 1)), c); },
    iessai: v => { const [k, m] = v.split(' '), { c, p } = courant(), x = I.passages(p.a[Y.i], p.a[Y.i + 1], tonDe(c))[k], T = { temps: Math.min(4, c.temps) }; jouer({ sans: 'ps', avec: 'pa', chant: 'pc' }[m] + k, m === 'chant' ? I.partition(p.a, { temps: c.temps, idees: { ...gardees(c, p.a), [Y.i]: x.s } }) : I.partition(p.a.slice(Y.i, Y.i + 2), m === 'avec' ? { ...T, idees: { 0: x.s } } : T), c); },
    igarde: v => { const { c, s } = courant(), l = c.idees.pa.filter(x => !(x.s === s && x.i === Y.i)), oui = l.length < c.idees.pa.length && c.idees.pa.some(x => x.s === s && x.i === Y.i && x.a === v); ecrireIdees(c, { pa: oui ? l : [...l, { s, i: Y.i, a: v }] }); dire(oui ? 'Idée retirée' : 'Idée gardée dans le chant'); },
    iarp: v => { const { c, p } = courant(), a = p.a[Y.i], m = I.ARPEGES[v].main === 'G' ? 'g' : 'd'; jouer('ar' + v, I.partition([a, a], { temps: 4, [m]: v }), c); }, iarpc: v => { const { c, p } = courant(), m = I.ARPEGES[v].main === 'G' ? 'g' : 'd'; jouer('ac' + v, I.partition(p.a, { ...optionsJeu(c, p.a, true), phrase: null, [m]: v }), c); },
    igardearp: v => { const { c } = courant(), m = I.ARPEGES[v].main === 'G' ? 'g' : 'd', oui = c.idees[m] === v; ecrireIdees(c, { [m]: oui ? '' : v }); dire(oui ? 'Idée retirée' : 'Arpège gardé pour ce chant'); },
    iphrase: v => { const { c } = courant(), l = I.phrase(v, tonDe(c), c.mineur); let t = 0; jouer('ph' + v, { ev: l.map(n => { const e = { t, m: n.midi, d: n.d * 1.2, v: .27 }; t += n.d; return e; }), pas: [{ t: 0, i: -1, s: tonDe(c), notes: [], basse: 48 }], duree: t }, c); }, iphrasec: v => { const { c, p } = courant(); jouer('pp' + v, I.partition(p.a, { ...optionsJeu(c, p.a, true), phrase: I.phrase(v, tonDe(c), c.mineur) }), c); },
    igardeph: v => { const { c, s } = courant(), oui = c.idees.ph.some(x => x.s === s && x.f === v); ecrireIdees(c, { ph: [...c.idees.ph.filter(x => x.s !== s), ...(oui ? [] : [{ s, f: v }])] }); dire(oui ? 'Idée retirée' : 'Phrase gardée à la fin de ce passage'); },
    ecouvrir: v => { const c = chant(), l = passagesDe(c); L.s = W.sous === 'idees' ? Y.s : passageChoisi(c, l); L.arpege = v === 'arpege'; L.avec = false; L.lent = 0; Jeu.arreter(); $('#boite').close(); quitterEcoute(); L.etape = 'choix'; W.sous = 'ecoute'; aller('chants'); },
    lmicro: async () => { Jeu.arreter(); o.silence(); Metro.audio(); if (!await Ecoute.micro()) return; if (D.reglages().essai) L.etape = 'pret'; else actions.lessai(); dessiner(true); }, lmidi: async () => { o.silence(); if (await Ecoute.midi()) { L.etape = 'pret'; dessiner(true); } },
    lessai: () => { Object.assign(L, { etape: 'essai', i: 0, res: [], l: ['Do', 'Fa', 'Lam'].map(s => ({ s })), arpege: false }); attendre(); }, lpasser: () => { L.etape = 'pret'; L.juge = null; dessiner(true); }, lsource: () => { quitterEcoute(); dessiner(true); },
    lmode: v => { L.mode = v; dessiner(); }, lcommencer: () => { if (L.boucle && L.etape === 'jeu') commencer(L.l, L.boucle); else { if (L.etape === 'pret') L.lent = 0; partir(); } }, larreter: () => { clearInterval(L.h); L.juge = null; L.boucle = ''; L.etape = 'pret'; eveil(false); dessiner(true); },
    lsauter: () => { noter('faux', L.vu ? phraseFaute(L.vu) : 'Passé'); suivant(); }, lrejouer: () => { if (L.boucle) return commencer(L.l, L.boucle); if (L.mode === 'tempo' && L.res.some(r => r.etat === 'faux')) L.lent = Math.max(40, L.bpm - 8); partir(); },
    lautre: () => { const n = passagesDe(chant()).length; if (!L.boucle) L.s = (L.s + 1) % n; L.boucle = ''; L.lent = 0; L.etape = 'pret'; dessiner(true); }, lpaire: v => { const [a, b] = v.split('|'); commencer(Array.from({ length: 10 }, (_, i) => ({ s: i % 2 ? b : a })), `${a} vers ${b}`); }
  };
  function change(t) {
    if (t.id === 'p-temps') { Jeu.arreter(); D.ecrire(E.ouvert, { ...chant(), temps: +t.value }); dessiner(); } else if (t.id === 'i-passage') { Jeu.arreter(); Y.s = +t.value; Y.i = 0; dessiner(); } else if (t.id === 'l-passage') { L.s = +t.value; dessiner(); } else if (t.id === 'l-piano') Ecoute.choisir(t.value);
    else if (['lavec', 'larpege', 'lclic'].includes(t.dataset.c)) { L[t.dataset.c.slice(1)] = t.checked; dessiner(); } else return false; return true;
  }
  // Après chaque dessin : le son et le micro s'arrêtent si l'écran a changé.
  function apres() { if (P.cle && P.ou !== lieu()) Jeu.arreter(); if (E.vue !== 'chants' || W.sous !== 'ecoute') quitterEcoute(); if (P.k >= 0) allumer(); }
  return { cartes, boutonsBoite, vues: { idees: vueIdees, ecoute: vueEcoute }, actions, change, apres, stop: () => Jeu.arreter(), cacher: () => { Jeu.arreter(); if (Ecoute.etat.type) { quitterEcoute(); if (W.sous === 'ecoute') dessiner(); } } };
};
