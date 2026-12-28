// Idées pour un chant, par niveau : une technique par page, jouée main par main, puis entraînement en 6 étapes.
// La musique vient de techniques.js. chant : outils de ecrans-chant.js.
const EcransIdees = o => {
  const { D, M, E, W, h, $, seg, jauge, options, dessiner, dire, eveil, silence, chant: X, versListe } = o, T = Techniques;
  const MG = '#FF9F45', MD = '#8FD3FF', CLAIR = { [MG]: '#FFDDBD', [MD]: '#DCF1FF' }, FONDS = ['#D3FF3D', '#8FD3FF', '#FF9F45', '#FF8CC3', '#FFFFFF'], DELAIS = [1, 3, 7, 14, 30];
  // titre, mains jouées, part du tempo, tours
  const ETAPES = [['J’écoute l’appli', 'GD', .7, 2], ['Main gauche seule', 'G', .6, 5], ['Main droite seule', 'D', .6, 5], ['Deux mains, lentement', 'GD', .6, 5], ['Deux mains, au tempo', 'GD', 1, 5], ['Dans le passage du chant', 'GD', 1, 3]], LONG = 4;
  const S = { page: 'niveaux', niv: 0, k: 'plaque', s: 0, i: 0, lent: true, joue: '', quoi: '', t: null, vu: 0, e: 0, mode: 'avec', bpm: 0, fini: false, bilan: {}, essai: null };

  const passage = c => { const l = X.passages(c); S.s = Math.min(S.s, Math.max(0, l.length - 1)); return l[S.s]; };
  const tech = () => T.lire(S.k), suivi = id => D.techniques()[id] || { n: 0, revoir: '', fois: 0 };
  const reglages = (c, x = {}) => ({ temps: Math.max(2, c.temps), ton: X.ton(c)[0], mineur: X.ton(c)[1], ...x });
  const vitesse = c => Math.max(36, Math.round(X.tempo(c) * (S.lent ? .6 : 1)));

  /* Partitions */
  const entier = c => T.partition(passage(c).a, S.k, reglages(c));
  // Étape 6 : le passage voisin en accords simples, puis l'idée. Le chant s'enchaîne.
  function enchaine(c) {
    const l = X.passages(c), p = l[S.s], v = l[S.s - 1] || l[S.s + 1]; if (!v) return { p: entier(c), a: p.a }; const avant = !!l[S.s - 1], A = T.partition(avant ? v.a : p.a, avant ? 'renverse' : S.k, reglages(c)), B = T.partition(avant ? p.a : v.a, avant ? S.k : 'renverse', reglages(c)), n = (avant ? v : p).a.length, plus = x => ({ ...x, t: x.t + A.duree, i: x.i + n });
    return { p: { ev: [...A.ev, ...B.ev.map(plus)], pas: [...A.pas, ...B.pas.map(plus)], fins: [...A.fins, ...B.fins.map(plus)], duree: A.duree + B.duree }, a: [...(avant ? v : p).a, ...(avant ? p : v).a] };
  }
  function morceau(c) { const a = passage(c).a; if (S.page !== 'etape') return { p: entier(c), a }; if (S.e === 5) return enchaine(c); const l = S.e < 4 ? a.slice(0, LONG) : a; return { p: T.partition(l, S.k, reglages(c)), a: l }; }

  // De l'accord choisi jusqu'à la fin du passage : la musique avance.
  const depuis = (p, i) => { const de = p.pas.find(x => x.i === i).t, dans = x => x.i >= i, moins = x => ({ ...x, t: x.t - de }); return { ev: p.ev.filter(dans).map(moins), pas: p.pas.filter(dans), fins: p.fins.filter(dans).map(moins), duree: p.duree - de, de }; };

  /* Lecture. S.t : moment joué dans la partition du passage, pour allumer les touches. */
  function jouer(quoi, p, bpm, { fois = 1, decompte = 0, de = 0, fin } = {}) {
    const meme = S.joue === quoi; Jeu.arreter(); if (meme) return; silence(); S.joue = quoi; S.t = null; S.tour = 0; const b = T.boucler(p, fois, decompte); let naturel = false;
    eveil(true); Jeu.lancer(b, bpm, k => { const x = b.pas[k]; naturel = k === b.pas.length - 1; S.t = x.t0 + de; S.i = x.i; S.tour = x.tour; montrer(); }, () => { S.joue = ''; S.t = null; eveil(false); if (naturel) fin?.(); if (ici()) dessiner(); }); dessiner();
  }
  const ici = () => E.vue === 'chants' && W.sous === 'idees';

  /* Morceaux d'écran */
  const groupes = l => { const r = []; for (const x of [...l].sort((a, b) => a.m - b.m)) { const g = r.at(-1); if (g && x.m - g.at(-1).m <= 14) g.push(x); else r.push([x]); } return r; };
  function clavier(p, i, main, coul) {
    const l = p.ev.filter(e => e.i === i && e.h === main), vus = new Map(), son = e => S.t !== null && e.t <= S.t + .001 && e.t + e.d > S.t + .001;
    for (const e of l) { const v = vus.get(e.m); vus.set(e.m, { m: e.m, nom: e.nom, doigt: v?.doigt || e.doigt, actif: v?.actif || son(e) }); }
    return groupes([...vus.values()]).map(g => X.touches(g.map(e => [e.m, e.nom, S.t === null || e.actif ? coul : CLAIR[coul], e.doigt || '']), Math.max(36, g[0].m - (g[0].m % 12 > 6 ? 2 : g[0].m % 12)), 10)).join('');
  }
  const joueMaintenant = (p, i, main) => { if (S.t === null) return ''; const l = [...new Set(p.ev.filter(e => e.h === main && e.t <= S.t + .001 && e.t + e.d > S.t + .001).map(e => e.nom))]; return l.length ? ' : ' + l.join(', ') : ''; };
  function tableau(p, i, mains) {
    const G = T.tableau(p, i, 'G'), R = T.tableau(p, i, 'D'), n = G.length, ligne = (nom, l, c) => `<span class="t-m" style="background:${c}">${nom}</span>${l.map(x => { const y = x.l.map(g => g.join(' ')), t = y.length > 4 ? y.slice(0, 2).join(', ') + '…' : y.join(', '); return `<span class="${S.t !== null && S.t >= x.de - .001 && S.t < x.de + .999 ? 'ici' : ''}" style="background:${t ? c : 'var(--clair)'}${t ? '' : ';font-weight:600'}">${h(t) || (x.tenu ? 'tenu' : '<i aria-label="silence">–</i>')}</span>`; }).join('')}`;
    return `<div class="t-tab" style="grid-template-columns:68px repeat(${Math.min(4, n)},minmax(0,1fr))"><span></span>${G.slice(0, 4).map((_, k) => `<b>${k + 1}</b>`).join('')}${mains.includes('D') ? ligne('Droite', R.slice(0, 4), MD) : ''}${mains.includes('G') ? ligne('Gauche', G.slice(0, 4), MG) : ''}</div>`;
  }
  const puces = (c, a, action = 'taccord') => `<div class="puces">${a.map((s, i) => `<${action ? `button data-a="${action}" data-v="${i}" aria-pressed="${i === S.i}"` : `span class="${i === S.i ? 'ici' : ''}"`}>${X.nom(c, s)}</${action ? 'button' : 'span'}>`).join('')}</div>`;
  function deuxMains(p, i, mains = 'GD') {
    const d = p.ev.some(e => e.i === i && e.doigt), z = (m, nom, c) => mains.includes(m) ? `<div class="t-main"><b style="background:${c}">${nom}</b><span>${h(joueMaintenant(p, i, m).slice(3)) || '&nbsp;'}</span></div>${clavier(p, i, m, c)}` : '';
    return `${z('G', 'Main gauche', MG)}${z('D', 'Main droite', MD)}${tableau(p, i, mains)}${d ? '<p class="petit" style="margin-top:8px">Sur les touches, le chiffre est le doigt : 1 = pouce, 5 = petit doigt.</p>' : ''}`;
  }

  /* Pages */
  const retour = (t, a, v = '') => `<button class="b c" data-a="${a}" data-v="${v}">${t}</button>`, titre = t => `<h1 style="font-size:29px;margin-top:14px;overflow-wrap:anywhere">${t}</h1>`;
  const choixPassage = c => { const l = X.passages(c); return l.length > 1 ? `<label class="champ">Passage du chant<select id="t-passage">${options(l.map((x, i) => [i, x.n]), S.s)}</select></label>` : ''; };
  const etat = id => { const x = suivi(id); return x.n >= 6 ? x.revoir && x.revoir <= D.jour() ? 'À revoir' : 'Réussi' : x.n ? `Étape ${x.n + 1} sur 6` : ''; };
  function niveaux(c) {
    const [ton, min] = X.ton(c), faits = T.NIVEAUX.map((_, k) => { const l = T.LISTE.filter(x => x.niveau === k); return Math.round(l.reduce((s, x) => s + suivi(x.id).n, 0) / 6 / l.length * 100); });
    return `${retour('Retour au chant', 'chretour')}${titre('Idées pour ton chant')}<p style="font-weight:650;overflow-wrap:anywhere">${h(c.titre)}, ton de ${h(ton)}${min ? ' mineur' : ''}</p><p style="margin-top:14px;font-weight:750">Choisis ton niveau</p>
    ${T.NIVEAUX.map(([nom, dit], k) => `<button class="t-niv" style="background:${FONDS[k]}" data-a="tniveau" data-v="${k}"><span class="l e"><b>${k + 1}. ${nom}</b><span>${T.LISTE.filter(x => x.niveau === k).length} idées</span></span><span>${dit}</span>${faits[k] ? `<span style="display:flex;margin-top:8px;--j:#141216">${jauge(faits[k], nom)}</span>` : ''}</button>`).join('')}
    ${faits[0] ? '' : '<p style="font-weight:650;margin-top:12px">Tu débutes ? Commence par « Simple ».</p>'}<button class="b large" data-a="idouvrir">Essayer les idées dans le chant</button>`;
  }
  function liste(c) {
    return `${retour('Tous les niveaux', 'tniveaux')}${titre(`${S.niv + 1}. ${T.NIVEAUX[S.niv][0]}`)}<p style="font-weight:650">${T.NIVEAUX[S.niv][1]}</p>
    ${T.LISTE.filter(x => x.niveau === S.niv).map(x => `<button class="act" style="border:3px solid ${FONDS[S.niv] === '#FFFFFF' ? '#141216' : FONDS[S.niv]}" data-a="tvoir" data-v="${x.id}"><span style="width:100%;justify-content:space-between"><b style="font-size:19px">${x.nom}</b>${etat(x.id) ? `<span class="etiq" style="background:${etat(x.id) === 'Réussi' ? 'var(--citron)' : 'var(--orange)'}">${etat(x.id)}</span>` : ''}</span><span>${x.dit}</span></button>`).join('')}`;
  }
  function fiche(c) {
    const x = tech(), { p, a } = morceau(c); S.i = Math.min(S.i, a.length - 1); const garde = X.technique(c, passage(c).a) === x.id, b = (q, t, st) => `<button data-a="tjouer" data-v="${q}" style="background:${st}">${S.joue === q ? 'Arrêter' : t}</button>`;
    return `${retour(T.NIVEAUX[x.niveau][0], 'tniveau', x.niveau)}${titre(x.nom)}<p style="font-weight:650">Niveau ${x.niveau + 1}, ${T.NIVEAUX[x.niveau][0]}</p><p style="margin-top:8px">${x.dit}</p><button class="b" style="margin-top:10px" data-a="aexpliquer" data-v="t:${x.id}">C’est quoi ? Explique-moi</button>${choixPassage(c)}<div id="t-vue">${vue(c, p, a)}</div>
    <div class="t-trois">${b('G', 'Gauche seule', MG)}${b('D', 'Droite seule', MD)}${b('GD', 'Les deux', '#141216;color:#fff')}</div><div class="deux"><button class="b" data-a="tchant">Écouter dans le chant</button><button class="b ${garde ? 'v' : 'c'}" data-a="tgarder" aria-pressed="${garde}">${garde ? 'Gardé ✓' : 'Garder'}</button></div>
    <p style="font-weight:700;margin-top:14px">Vitesse</p><div style="margin-top:8px">${seg('tvit', [[1, `Lent, ${Math.max(36, Math.round(X.tempo(c) * .6))}`], [0, `Normal, ${X.tempo(c)}`]], S.lent ? 1 : 0, 'Vitesse')}</div>
    <button class="b v large" data-a="tentrainer">M’entraîner sur cette idée</button>`;
  }
  // La partie qui s'allume pendant la lecture.
  function vue(c, p, a) { const mains = S.joue === 'G' || S.joue === 'D' ? S.joue : 'GD'; return `${puces(c, a)}<div class="carte" style="margin-top:12px"><p style="font-weight:650;margin-bottom:4px">${tech().mains}</p>${deuxMains(p, S.i, mains)}</div>`; }
  function entrainement(c) {
    const x = tech(), n = Math.min(6, suivi(x.id).n), e = n >= 6 ? 0 : n;
    return `${retour('Retour à l’idée', 'tvoir', x.id)}${titre('M’entraîner')}<p style="font-weight:650">${x.nom}, sur « ${h(passage(c).n)} »</p>${choixPassage(c)}<div style="display:flex;margin-top:14px;--j:var(--citron)">${jauge(Math.round(100 * n / 6), 'Étapes réussies')}</div>
    <div class="carte" style="margin-top:12px">${ETAPES.map(([t], i) => `<div class="lb"><span><b>${i + 1}. ${t}</b></span><button class="b ${i === e && n < 6 ? '' : 'c'}" data-a="tetape" data-v="${i}" aria-label="${i < n ? 'Refaire' : 'Ouvrir'} : ${t}">${i < n ? 'Refaire' : i === e ? 'Maintenant' : 'Ouvrir'}</button></div>`).join('')}</div>
    <button class="b v large" data-a="tetape" data-v="${e}">${n >= 6 ? 'Tout refaire' : n ? 'Continuer' : 'Commencer'} : ${ETAPES[e][0].toLowerCase()}</button><p style="font-weight:650;margin-top:12px">Environ 5 minutes. Tu peux t’arrêter : l’appli garde ta place.</p>`;
  }
  const bpmEtape = c => S.bpm || Math.max(36, Math.round(X.tempo(c) * ETAPES[S.e][2]));
  function etape(c) {
    const [t, mains, , tours] = ETAPES[S.e], { p, a } = morceau(c), jouant = S.joue === 'etape'; S.i = Math.min(S.i, a.length - 1);
    const tete = `<div class="l e">${retour('Quitter', 'tquitter')}<b>Étape ${S.e + 1} sur 6</b></div>${titre(t)}`; if (S.fini) return tete + `<div class="carte" style="background:var(--citron);margin-top:14px"><h2 style="margin:0;font-size:24px">C’était comment ?</h2><p style="margin-top:4px">${S.e ? 'Réponds pour toi. Tu joues déjà bien si tu joues sans t’arrêter.' : 'Tu as entendu ce que fait chaque main ?'}</p><div class="deux"><button class="b" style="background:var(--orange);color:var(--noir)" data-a="tavis" data-v="difficile">${S.e ? 'Difficile' : 'Encore une fois'}</button><button class="b" data-a="tavis" data-v="bien">Bien, je continue</button></div></div>`;
    const choix = S.e ? `<div style="margin-top:10px">${seg('tmode', [['avec', 'Avec l’appli'], ['seul', 'Seul']], S.mode, 'Comment jouer')}</div>` : '';
    if (S.e && S.mode === 'seul') return tete + choix + seul(c, p, a, mains);
    return `${tete}${choix}<div id="t-vue">${vueEtape(c, p, a, mains, tours)}</div><button class="b large" data-a="tlancer">${jouant ? 'Arrêter' : S.e ? 'Jouer avec l’appli' : 'Écouter'}</button><div class="tempo"><button class="b c" data-a="tbpm" data-v="-4" aria-label="Plus lent">−</button><p><b>${bpmEtape(c)}</b> par minute</p><button class="b c" data-a="tbpm" data-v="4" aria-label="Plus vite">+</button></div><p style="font-weight:650;margin-top:10px">${S.e ? 'L’appli compte 4 temps, puis elle joue. Joue en même temps qu’elle.' : 'Regarde les touches s’allumer. Ne joue pas encore.'}</p><button class="b c" style="margin-top:12px" data-a="tpasser">Passer cette étape</button>`;
  }
  const vueEtape = (c, p, a, mains, tours) => `${puces(c, a, S.joue ? '' : 'taccord')}<div class="carte" style="margin-top:12px"><div class="l e" style="flex-wrap:nowrap"><p class="t-gros">${X.nom(c, a[S.i])}</p><b>${S.joue === 'etape' ? `Tour ${S.tour + 1} sur ${tours}` : ''}</b></div>${deuxMains(p, S.i, mains)}</div>`;
  function montrer() { const z = $('#t-vue'), c = X.chant(); if (!z || !c || !ici()) return; const { p, a } = morceau(c); z.innerHTML = S.page === 'etape' ? vueEtape(c, p, a, ETAPES[S.e][1], ETAPES[S.e][3]) : vue(c, p, a); }

  /* Jouer seul : l'appli écoute, accord par accord, et attend que les touches soient toutes jouées. */
  function seul(c, p, a, mains) {
    const e = Ecoute.etat; if (!e.actif) return `${e.erreur ? `<div class="carte" style="background:var(--rose);margin-top:12px"><p role="alert"><b>${h(e.erreur)}</b></p></div>` : ''}<div class="carte" style="margin-top:12px"><h2 style="margin:0;font-size:22px">Comment t’écouter ?</h2><button class="b large" data-a="tsource" data-v="micro">${e.type === 'micro' && !e.erreur ? 'Un instant…' : 'Avec le micro'}</button><button class="b large" data-a="tsource" data-v="midi">Avec le câble USB ou MIDI</button><p class="petit" style="margin-top:10px">Ton son reste sur ce téléphone.</p></div>`;
    const N = S.essai, prudence = e.type === 'micro' && T.rapide(S.k) && mains !== 'G' ? '<p class="petit" style="margin-top:10px">Au micro, je vérifie l’accord, pas chaque note rapide. Avec un câble, je vérifie tout.</p>' : '';
    return `<div class="puces">${a.map((s, i) => `<span style="background:${i < N.i ? N.fautes[i] ? 'var(--orange)' : 'var(--citron)' : '#fff'}" class="${i === N.i ? 'ici' : ''}">${X.nom(c, s)}</span>`).join('')}</div><div class="carte" style="margin-top:12px"><div class="l e" style="flex-wrap:nowrap"><p class="t-gros">${X.nom(c, a[N.i])}</p><b>Tour ${N.tour + 1} sur 2</b></div><p id="t-entend" role="status" style="font-weight:750;min-height:26px">Je t’écoute. Joue à ta vitesse.</p><div id="t-faute"></div>${deuxMains(p, N.i, mains)}</div>${prudence}<button class="b c large" data-a="tsauter">Passer cet accord</button>`;
  }
  function preparer() {
    const c = X.chant(), { p, a } = morceau(c), N = S.essai, h2 = ETAPES[S.e][1], micro = Ecoute.etat.type === 'micro', acc = Idees.accord(a[N.i]).notes.map(n => n.pc); let att = T.attendues(p, N.i, h2); const tout = T.attendues(p, N.i, 'GD');
    if (micro && T.rapide(S.k) && h2 !== 'G') { const l = att.filter(x => acc.includes(x)); if (l.length) att = l; }
    N.avant = N.i || N.tour ? N.att : null; N.att = att; N.libre = micro ? [...tout, ...acc] : tout; N.tenues = new Set(micro ? [] : N.notes || []); N.debut = performance.now(); N.dit = false; N.attendRelache = micro && !!N.avant && att.every(x => N.avant.includes(x)); N.juge = Ecoute.progres(att, { libre: N.libre, midi: !micro }); N.doux = !!N.avant && micro; N.haut = -200;
  }
  function entendre(notes, niveau) {
    const N = S.essai; if (!ici() || S.page !== 'etape' || S.mode !== 'seul' || !N?.juge || S.fini) return; const micro = Ecoute.etat.type === 'micro', age = performance.now() - N.debut, z = $('#t-entend'), c = X.chant();
    if (z && notes.length) z.textContent = 'J’entends : ' + X.noms(notes, passageNote(c));
    // Au câble, une touche déjà enfoncée au changement d'accord ne compte pas tant qu'elle n'est pas relâchée.
    N.notes = notes.map(n => n.midi); if (!micro) { for (const t of N.tenues) if (!N.notes.includes(t)) N.tenues.delete(t); notes = notes.filter(n => !N.tenues.has(n.midi)); }
    // L'accord d'avant résonne encore : il ne compte ni comme juste, ni comme faux.
    if (N.attendRelache) { if (!notes.length || niveau > N.haut + 5 && age > 350) N.attendRelache = false; N.haut = N.haut < -150 ? niveau : Math.min(N.haut, niveau); return; }
    if (N.doux && age < 1100) { if (!notes.some(n => (n.f ?? 1) > .42 && !N.avant.includes(n.midi % 12))) return; const pics = notes.pics; notes = notes.filter(n => N.att.includes(n.midi % 12)); notes.pics = pics; }
    const r = N.juge(notes); if (r.faux !== null) { N.fautes[N.i] = (N.fautes[N.i] || 0) + 1; const f = $('#t-faute'); if (f) f.innerHTML = `<p class="retenir" style="background:var(--rose);margin-top:4px!important">Tu as joué ${h(X.noms([{ midi: r.faux }], passageNote(c)))}. Il faut : ${h(X.noms((r.manque.length ? r.manque : N.att).map(m => ({ midi: m })), passageNote(c)))}.</p>`; }
    if (r.juste) avancer();
  }
  const passageNote = c => Idees.accord(morceau(c).a[S.essai.i]);
  function avancer() {
    const N = S.essai, n = morceau(X.chant()).a.length; N.i++; if (N.i >= n) { N.i = 0; N.tour++; if (N.tour >= 2) return finSeul(n); N.passe = N.fautes; N.fautes = {}; } preparer(); dessiner();
  }
  function finSeul(n) { const N = S.essai, mal = Object.keys(N.fautes).length, a = morceau(X.chant()).a, ok = mal <= n * .25, m = ETAPES[S.e][1]; S.bilan[m] = { ok, a: ok ? '' : a[Object.keys(N.fautes)[0]] }; N.juge = null; if (ok) { dire(mal ? 'Bien. Presque tout était juste.' : 'Tout était juste.'); return reussir(); } dire(`À refaire : ${a[Object.keys(N.fautes)[0]]}. Joue plus lentement.`); demarrerSeul(); dessiner(true); }
  function demarrerSeul() { S.essai = { i: 0, tour: 0, fautes: {}, att: null }; preparer(); }
  Ecoute.suivre(entendre, () => { if (!ici()) return; if (S.page === 'etape' && S.mode === 'seul' && Ecoute.etat.actif && !S.essai?.juge && !S.fini) demarrerSeul(); if (!Ecoute.etat.actif) S.essai = null; dessiner(); });

  /* Suite des étapes */
  function noter(n) { const c = X.chant(), v = suivi(S.k); D.noterTechnique(S.k, { ...v, n: Math.max(v.n, n), c: E.ouvert, s: Idees.memo(passage(c).a) }); }
  function ouvrirEtape(e) { Jeu.arreter(); Object.assign(S, { page: 'etape', e, i: 0, bpm: 0, fini: false, essai: null }); if (S.mode === 'seul' && Ecoute.etat.actif && e) demarrerSeul(); dessiner(true); }
  function reussir() { noter(S.e + 1); if (S.e < 5) return ouvrirEtape(S.e + 1); const v = suivi(S.k), j = DELAIS[Math.min(DELAIS.length - 1, v.fois)], mal = Object.values(S.bilan).some(x => !x.ok); D.noterTechnique(S.k, { ...v, n: 6, fois: v.fois + 1, revoir: D.plus(D.jour(), mal ? 1 : j) }); couper(); S.page = 'bilan'; dessiner(true); }
  function bilan(c) {
    const x = tech(), v = suivi(x.id), rang = (m, nom) => { const b = S.bilan[m]; return `<div class="lb"><span><b>${nom}</b>${b && !b.ok ? `<br>${X.nom(c, b.a)} à revoir` : ''}</span><span class="etiq" style="background:${!b ? 'var(--clair)' : b.ok ? 'var(--citron)' : 'var(--orange)'}">${!b ? 'Pas vérifié' : b.ok ? 'Bien' : 'À revoir'}</span></div>`; }, garde = X.technique(c, passage(c).a) === x.id, l = T.LISTE, suiv = l.slice(l.findIndex(y => y.id === x.id) + 1).find(y => suivi(y.id).n < 6);
    return `${retour('Retour à l’idée', 'tvoir', x.id)}${titre('Idée réussie')}<p style="font-weight:650">${x.nom}</p><div class="carte" style="margin-top:12px">${rang('G', 'Main gauche')}${rang('D', 'Main droite')}${rang('GD', 'Deux mains')}</div><div class="carte" style="background:var(--citron)"><p><b>${h(o.quand(v.revoir).replace(/^./, s => s.toUpperCase()))}.</b> Elle viendra dans ta séance.</p><button class="b large" data-a="tgarder" aria-pressed="${garde}">${garde ? 'Gardée dans mon chant ✓' : 'Garder dans mon chant'}</button></div>${suiv ? `<button class="b large" data-a="tvoir" data-v="${suiv.id}">Idée suivante : ${suiv.nom.toLowerCase()}</button>` : ''}`;
  }
  const couper = () => { if (Ecoute.etat.type) Ecoute.arreter(); S.essai = null; };

  function vueIdees() { const c = X.chant(); if (!c || !X.passages(c).length) { W.sous = 'liste'; return versListe(); } return ({ niveaux, liste, fiche, entrainement, etape, bilan })[S.page](c); }
  const aller2 = n => { Jeu.arreter(); if (n.page !== 'etape') couper(); Object.assign(S, { t: null, ...n }); dessiner(true); };
  const actions = {
    tniveaux: () => aller2({ page: 'niveaux' }), tniveau: v => aller2({ page: 'liste', niv: +v }), tvoir: v => { const x = T.lire(v); aller2({ page: 'fiche', k: v, niv: x.niveau }); }, tchant: () => { Jeu.arreter(); const k = S.k; W.sous = 'passages'; o.morceau().essayer(passage(X.chant()).a, S.i, k); dessiner(true); },
    taccord: v => { Jeu.arreter(); S.i = +v; dessiner(); }, tvit: v => { Jeu.arreter(); S.lent = +v === 1; dessiner(); },
    tjouer: v => { const c = X.chant(), p = entier(c); x = depuis(p, S.i); jouer(v, T.uneMain(x, v), vitesse(c), { de: x.de }); },
    tgarder: () => { const c = X.chant(), a = passage(c).a, oui = X.technique(c, a) === S.k; X.garder(c, a, oui ? '' : S.k); dessiner(); dire(oui ? 'Idée retirée du chant' : 'Gardée pour ce passage du chant'); },
    tentrainer: () => { S.bilan = {}; aller2({ page: 'entrainement' }); }, tetape: v => ouvrirEtape(+v), tquitter: () => aller2({ page: 'entrainement' }),
    tmode: v => { Jeu.arreter(); S.mode = v; if (v === 'avec') couper(); else if (Ecoute.etat.actif) demarrerSeul(); dessiner(); }, tbpm: v => { Jeu.arreter(); S.bpm = Math.min(200, Math.max(30, bpmEtape(X.chant()) + +v)); dessiner(); },
    tlancer: () => { const c = X.chant(), { p } = morceau(c), [, mains, , tours] = ETAPES[S.e]; jouer('etape', T.uneMain(p, mains), bpmEtape(c), { fois: tours, decompte: S.e ? 4 : 0, fin: () => { S.fini = true; } }); },
    tavis: v => { S.fini = false; if (v === 'bien') { if (S.e) S.bilan[ETAPES[S.e][1]] ??= { ok: true, a: '' }; return reussir(); } if (S.e) S.bpm = Math.max(30, bpmEtape(X.chant()) - 8); dessiner(true); if (S.e) dire(`Refais-la à ${S.bpm} par minute.`); }, tpasser: () => S.e < 5 ? ouvrirEtape(S.e + 1) : aller2({ page: 'entrainement' }),
    tsource: async v => { silence(); Jeu.arreter(); Metro.audio(); S.essai = null; await (v === 'micro' ? Ecoute.micro() : Ecoute.midi()); }, tsauter: () => { S.essai.fautes[S.essai.i] = 1; avancer(); }
  };
  function change(t) { if (t.id !== 't-passage') return false; Jeu.arreter(); Object.assign(S, { s: +t.value, i: 0 }); dessiner(); return true; }
  // Suite de l'adresse, pour le bouton Retour du téléphone : /n2, /calme, /calme-t.
  const suite = () => ({ niveaux: '', liste: '/n' + (S.niv + 1), fiche: '/' + S.k })[S.page] ?? `/${S.k}-t`;
  function lireSuite(x) { Jeu.arreter(); const n = /^n([1-5])$/.exec(x || ''), k = (x || '').replace(/-t$/, ''); if (n) Object.assign(S, { page: 'liste', niv: n[1] - 1 }); else if (T.lire(k)) { const t = x.endsWith('-t'); if (!(t && S.k === k && ['entrainement', 'etape', 'bilan'].includes(S.page))) Object.assign(S, { page: t ? 'entrainement' : 'fiche', k, niv: T.lire(k).niveau }); } else S.page = 'niveaux'; if (S.page !== 'etape') couper(); }
  function apres() { if (!ici()) { if (S.joue) Jeu.arreter(); if (S.essai || (Ecoute.etat.type && W.sous !== 'ecoute' && !E.ecouteDoigts)) couper(); S.fini = false; if (S.page === 'etape') S.page = 'entrainement'; } }
  // Carte de la séance : les idées à revoir aujourd'hui.
  function carteJour() { const j = D.jour(), l = Object.entries(D.techniques()).filter(([k, v]) => T.lire(k) && v.revoir && v.revoir <= j && X.passagesDe(v.c)).slice(0, 5); return l.length ? `<h2>Idées à revoir</h2>${l.map(([k, v]) => `<button class="act" data-a="trevoir" data-v="${k}"><span><b>${T.lire(k).nom}</b></span><span class="petit">${h(D.lire(v.c).titre)}</span></button>`).join('')}` : ''; }
  actions.trevoir = k => { const v = suivi(k); E.ouvert = v.c; S.s = Math.max(0, X.passagesDe(v.c).findIndex(p => Idees.memo(p.a) === v.s)); Object.assign(S, { page: 'etape', k, niv: T.lire(k).niveau, e: 4, i: 0, bpm: 0, fini: false, bilan: {}, mode: 'avec' }); W.sous = 'idees'; o.aller('chants'); };
  return { vue: vueIdees, actions, change, apres, suite, lireSuite, carteJour, ouvrir: s => { Object.assign(S, { page: 'niveaux', s, i: 0, t: null }); }, voir: (s, k) => { Object.assign(S, { page: 'fiche', s, i: 0, k, niv: T.lire(k).niveau, t: null }); }, cacher: () => { if (ici()) { Jeu.arreter(); if (Ecoute.etat.type) { couper(); dessiner(); } } } };
};
