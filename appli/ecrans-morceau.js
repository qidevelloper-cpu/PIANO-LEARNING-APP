// Le chant avec ses idées : tous les accords à l'écran. Un accord touché change de façon de jouer, un « + » ajoute un accord entre deux.
// L'idée s'entend à sa place et la musique avance. chant : outils de ecrans-chant.js.
const EcransMorceau = o => {
  const { D, E, W, h, $, seg, dessiner, dire, eveil, silence, quand, chant: X, versListe, idees } = o, T = Techniques, I = Idees;
  const COULEURS = ['#D3FF3D', '#8FD3FF', '#FF9F45', '#FF8CC3', '#141216'], COURTS = ['Simple', 'Moyen', 'Interm.', 'Avancé', 'Pro'], MG = '#FF9F45', MD = '#8FD3FF';
  // Ces idées ajoutent un accord : elles vont entre deux accords, pas sur un accord.
  const ENTRE = ['dominante', 'diminue', 'deuxcinq', 'triton', 'changerton', 'bassemarche'], FINALES = ['silence', 'penta', 'gruppetto', 'descente', 'trille', 'cascade', 'solo'], DEDANS = ['basseaccord', 'calme', 'syncope', 'walking', 'blocs'];
  const PORTEES = [['autour', 'Autour'], ['ligne', 'La ligne'], ['chant', 'Le chant']], PALIERS = [['L’idée seule, très lente', 'seule', .5], ['L’accord d’avant, l’idée, l’accord d’après', 'autour', .6], ['Toute la ligne', 'ligne', .75], ['Dans le chant, au tempo', 'chant', 1]];
  const S = { place: null, niv: 0, portee: 'autour', avec: true, essai: null, lent: false, ou: null, travail: false, palier: 0, tour: 0, part: null };

  /* Places et idées. place : { t: 'a' accord ou 'e' entre deux, p: passage, i: accord }. */
  const lignes = c => X.passages(c), memo = p => I.memo(p.a), tempo = c => Math.max(30, Math.round(X.tempo(c) * (S.travail ? PALIERS[S.palier][2] : S.lent ? .6 : 1)));
  const surAccords = (c, p) => X.placees(c, p.a), entre = (c, p) => X.gardees(c, p.a);
  const cle = x => x ? `${x.t}${x.p}.${x.i}` : '', lirePlace = v => { const m = /^([ae])(\d+)\.(\d+)$/.exec(v || ''); return m ? { t: m[1], p: +m[2], i: +m[3] } : null; };
  // Accords possibles entre a et b, par niveau : [niveau, titre, symbole, raison].
  function entreDeux(c, a, b) {
    const [ton] = X.ton(c), l = I.passages(a, b, ton), x = I.accord(a), y = I.accord(b), r = [], nom = (pc, q) => Accords.faire((pc + 24) % 12, q).nom, mineur = /^m(?!aj)/.test(y.q) || y.q === 'd';
    const NIV = { Suspendu: 0, Retard: 0, Septième: 1, 'Aller et retour': 1, 'Basse qui monte': 1, 'Basse qui descend': 1, 'Basse douce': 1, Dominante: 2, Glissé: 2, Diminué: 3 };
    const ajoute = (niv, titre, s, dit) => { if (s.split(' ').every(z => I.accord(z)) && s !== x.s && s !== y.s && !r.some(z => z.s === s)) r.push({ niv, titre, s, dit, bon: false }); };
    l.forEach(z => ajoute(NIV[z.titre] ?? 2, z.titre, z.s, z.dit)); if (r[0]) r[0].bon = true;
    ajoute(0, 'Suspendu', nom(x.pc, 'sus'), `${nom(x.pc, 'sus')} : une touche monte, puis l’accord suivant la libère.`); ajoute(0, 'Neuvième douce', nom(x.pc, /^m(?!aj)/.test(x.q) ? 'm2' : 'add2'), 'Le même accord avec une note de plus. Très facile.');
    ajoute(1, 'Sixte', nom(x.pc, /^m(?!aj)/.test(x.q) ? 'm6' : '6'), 'Le même accord, plus joyeux. Une touche à ajouter.'); ajoute(2, 'Dominante', nom(y.pc + 7, '7'), `${nom(y.pc + 7, '7')} appelle ${y.s}. Couleur gospel.`);
    ajoute(3, 'Diminué', nom(y.pc - 1, 'd7'), `La basse est une touche sous ${y.s}. Tendu, puis détendu.`); ajoute(3, 'ii V vers l’accord', `${nom(y.pc + 2, mineur ? 'm7b5' : 'm7')} ${nom(y.pc + 7, '7')}`, 'Deux accords, un temps chacun. Le chemin du jazz et du gospel.');
    ajoute(4, 'Substitution de triton', nom(y.pc + 1, '7'), `La basse glisse d’une seule touche vers ${y.s}.`); ajoute(4, 'Dominante tendue', nom(y.pc + 7, '7b9'), 'Le V7 avec une note qui frotte. À jouer court.'); ajoute(4, 'Triton après le V7', `${nom(y.pc + 7, '7')} ${nom(y.pc + 1, '7')}`, 'Le V7, puis son voisin de triton. Deux accords rapides.');
    return r;
  }
  function choix(c, x) {
    const p = lignes(c)[x.p]; if (x.t === 'e') return entreDeux(c, p.a[x.i], p.a[x.i + 1]).map(z => ({ ...z, id: z.s, nom: z.titre }));
    const fin = x.i === p.a.length - 1; return T.LISTE.filter(z => !ENTRE.includes(z.id)).map(z => ({ niv: z.niveau, id: z.id, nom: z.nom, dit: z.dit, bon: (fin ? FINALES : DEDANS).includes(z.id) }));
  }
  const mise = (c, x) => { const p = lignes(c)[x.p]; return (x.t === 'e' ? entre(c, p) : surAccords(c, p))[x.i] || ''; };
  function mettre(c, x, id) {
    const p = lignes(c)[x.p], s = memo(p), n = { ...c.idees }; if (x.t === 'e') n.pa = [...n.pa.filter(y => !(y.s === s && y.i === x.i)), ...(id ? [{ s, i: x.i, a: id }] : [])];
    else { const tout = surAccords(c, p); n.te = n.te.filter(y => y.s !== s); n.pl = n.pl.filter(y => y.s !== s); if (id) tout[x.i] = id; else delete tout[x.i]; n.pl = [...n.pl, ...Object.entries(tout).map(([i, k]) => ({ s, i: +i, k }))]; }
    D.ecrire(E.ouvert, { ...c, idees: n });
  }

  /* Partitions. L'idée essayée remplace celle qui est gardée, seulement pour l'oreille. */
  function jouerLigne(c, k) {
    const p = lignes(c)[k], [ton, mineur] = X.ton(c), par = S.avec ? { ...surAccords(c, p) } : {}, id = S.avec ? { ...entre(c, p) } : {}, x = S.place;
    if (S.avec && x?.p === k && S.essai !== null) { const d = x.t === 'e' ? id : par; if (S.essai) d[x.i] = S.essai; else delete d[x.i]; }
    const r = T.partition(p.a, 'renverse', { temps: Math.max(2, c.temps), ton, mineur, par, idees: id }), pas = r.fins.map(f => ({ t: f.t, p: k, i: f.i, idee: r.ev.some(e => Math.abs(e.t - f.t) < .002 && e.idee) })); return { ev: r.ev.map(e => ({ ...e, p: k })), pas, duree: r.duree };
  }
  const coller = l => { const r = { ev: [], pas: [], duree: 0 }; for (const p of l) { const de = r.duree; r.ev.push(...p.ev.map(e => ({ ...e, t: e.t + de }))); r.pas.push(...p.pas.map(e => ({ ...e, t: e.t + de }))); r.duree += p.duree; } return r; };
  function morceau(c) {
    const l = lignes(c), x = S.place, portee = !x ? 'chant' : S.travail ? PALIERS[S.palier][1] : S.portee;
    if (portee === 'chant') { const vus = new Map(l.map((p, i) => [memo(p), i])), ordre = X.lignes(c.notes).map(a => vus.get(I.memo(a))).filter(i => i !== undefined), fait = new Map(); return coller((ordre.length ? ordre : l.map((_, i) => i)).map(i => { if (!fait.has(i)) fait.set(i, jouerLigne(c, i)); return fait.get(i); })); }
    const p = jouerLigne(c, x.p); if (portee === 'ligne') return p; const n = l[x.p].a.length, T0 = Math.max(2, c.temps), seule = portee === 'seule', de = Math.max(0, x.i - (seule || x.t === 'e' ? 0 : 1)), fin = Math.min(n - 1, x.i + (seule && x.t === 'a' ? 0 : 1)), dans = e => e.t >= de * T0 - .001 && e.t < (fin + 1) * T0 - .001;
    return { ev: p.ev.filter(dans).map(e => ({ ...e, t: e.t - de * T0 })), pas: p.pas.filter(dans).map(e => ({ ...e, t: e.t - de * T0 })), duree: (fin - de + 1) * T0 };
  }

  /* Lecture : en boucle, sans trou. Un changement d'idée s'entend au son suivant. */
  const ici = () => E.vue === 'chants' && W.sous === 'passages';
  function lancer() {
    const c = X.chant(); silence(); S.part = morceau(c); S.tour = 0; eveil(true);
    Jeu.lancer(S.part, tempo(c), (k, tour) => { S.ou = S.part.pas[k]; if (tour !== S.tour) { S.tour = tour; if (S.travail && tour >= 5) return Jeu.arreter(); const b = $('#m-tour'); if (b) b.textContent = texteTour(); } allumer(); }, () => { const fini = S.travail && S.tour >= 5; S.ou = null; S.marche = false; S.fini = fini; eveil(false); if (ici()) dessiner(); }, { boucle: true });
    S.marche = true; dessiner();
  }
  function rejouer() { if (S.marche && Jeu.joue) { S.part = morceau(X.chant()); Jeu.changer(S.part); } }
  const texteTour = () => S.travail ? `Tour ${Math.min(5, S.tour + 1)} sur 5` : '';
  function allumer() {
    if (!ici()) return; document.querySelectorAll('.m-joue').forEach(e => e.classList.remove('m-joue')); const x = S.ou; if (!x) return;
    const e = document.querySelector(`[data-pl="${x.idee ? 'e' : 'a'}${x.p}.${x.i}"]`) || document.querySelector(`[data-pl="a${x.p}.${x.i}"]`); e?.classList.add('m-joue');
    if (S.vu !== x.p) { S.vu = x.p; if (!S.place) e?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    const b = $('#m-av'); if (b) b.style.width = 100 * x.t / S.part.duree + '%'; const z = $('#m-mains'); if (z) z.innerHTML = mains(X.chant());
  }
  // Ce que joue chaque main sur l'accord en cours, ou sur la place ouverte.
  function mains(c) {
    const x = S.ou || S.place && { p: S.place.p, i: S.place.i, idee: S.place.t === 'e' }; if (!x) return ''; const part = S.ou ? S.part : jouerLigne(c, x.p), t = S.ou ? S.ou.t : null, T0 = Math.max(2, c.temps), tous = part.ev.filter(e => e.p === x.p && e.i === x.i && !!e.idee === !!x.idee), l = t === null ? tous : tous.filter(e => Math.abs(e.t - t) < T0);
    return ['G', 'D'].map((m, k) => { const col = k ? MD : MG, vus = new Map(); l.filter(e => e.h === m).forEach(e => { const on = t === null || e.t <= t + .001 && e.t + e.d > t + .001; vus.set(e.m, [e.m, e.nom, on || vus.get(e.m)?.[2] === col ? col : k ? '#DCF1FF' : '#FFDDBD', e.doigt || vus.get(e.m)?.[3] || '']); }); const n = [...vus.values()].sort((a, b) => a[0] - b[0]); if (!n.length) return ''; const blocs = []; n.forEach(y => { const g = blocs.at(-1); if (g && y[0] - g.at(-1)[0] <= 14) g.push(y); else blocs.push([y]); }); return `<div class="t-main"><b style="background:${col}">Main ${k ? 'droite' : 'gauche'}</b></div>${blocs.map(g => X.touches(g, Math.max(36, g[0][0] - g[0][0] % 12 % 7), 10)).join('')}`; }).join('');
  }

  /* Écrans */
  const court = s => s.split(' ').map(z => h(I.propre(z)).replace(/(sus|maj|m7♭5|m7b5|°7|7♭9)/, '<wbr>$1')).join('<br>'), nomD = (c, s) => s.split(' ').map(z => X.nom(c, z)).join(' ');
  function rangee(c, k, seule) {
    const p = lignes(c)[k], par = surAccords(c, p), id = entre(c, p), x = S.place, blocs = []; const par4 = innerWidth < 360 ? 3 : 4; for (let i = 0; i < p.a.length; i += par4) blocs.push(p.a.slice(i, i + par4).map((s, j) => [s, i + j]));
    const e = i => i < p.a.length - 1 ? (() => { const v = x?.t === 'e' && x.p === k && x.i === i ? S.essai ?? id[i] : id[i], z = v && entreDeux(c, p.a[i], p.a[i + 1]).find(y => y.s === v), n = z ? z.niv : 2, on = x?.t === 'e' && x.p === k && x.i === i; return `<button class="m-e${v ? ' plein' : ''}${on ? ' ici' : ''}" data-a="mplace" data-v="e${k}.${i}" data-pl="e${k}.${i}" aria-label="${v ? 'Accord ajouté ' + h(v) : 'Ajouter un accord'} entre ${h(I.propre(p.a[i]))} et ${h(I.propre(p.a[i + 1]))}"${v ? ` style="background:${COULEURS[n]};color:${n === 4 ? '#D3FF3D' : '#141216'}"` : ''}>${v ? court(v) : on ? '?' : '+'}</button>`; })() : '';
    const a = (s, i) => { const on = x?.t === 'a' && x.p === k && x.i === i, v = T.lire(on ? S.essai ?? par[i] : par[i]), n = I.propre(s); return `<button class="m-a${on ? ' ici' : ''}${n.length > 4 ? ' long' : ''}" data-a="mplace" data-v="a${k}.${i}" data-pl="a${k}.${i}" aria-label="${h(n)}${v ? ', ' + h(v.nom) : ''}"><b>${X.nom(c, s)}</b>${v ? `<i style="background:${COULEURS[v.niveau]};color:${v.niveau === 4 ? '#D3FF3D' : '#141216'}">♪ ${v.niveau + 1}</i>` : ''}</button>`; };
    const dit = seule ? [] : [...Object.entries(par).map(([i, y]) => `${I.propre(p.a[i])} : ${T.lire(y).nom.toLowerCase()}`)];
    return `<div class="m-lig">${blocs.map(b => `<div class="m-rang">${b.map(([s, i]) => a(s, i) + e(i)).join('')}</div>`).join('')}</div>${dit.length ? `<p class="petit" style="margin-top:5px;font-weight:650">${h([...new Set(dit)].join('. '))}.</p>` : ''}`;
  }
  const lecteur = (t, c) => `<div id="m-lecteur"><div class="l e" style="flex-wrap:nowrap"><b style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t}</b><span id="m-tour" style="white-space:nowrap">${texteTour()}</span><button data-a="mlent" aria-pressed="${S.lent}"${S.travail ? ' hidden' : ''}>${S.lent ? 'Lent' : 'Normal'}, ${tempo(c)}</button></div><div class="pb"><i id="m-av"></i></div><div class="m-bt"><button class="b v" data-a="mjouer">${S.marche ? 'Arrêter' : 'Écouter'}</button><button data-a="mavec" data-v="0" aria-pressed="${!S.avec}">Sans idée</button><button data-a="mavec" data-v="1" aria-pressed="${S.avec}">Avec</button></div></div>`;
  function vue() {
    const c = X.chant(), l = c ? lignes(c) : []; if (!l.length) { W.sous = 'liste'; return versListe(); } if (S.place && (!l[S.place.p] || S.place.i >= l[S.place.p].a.length - (S.place.t === 'e' ? 1 : 0))) S.place = null;
    if (S.place) return S.travail ? travail(c) : ouverte(c); const fois = new Map(); X.lignes(c.notes).forEach(a => fois.set(I.memo(a), (fois.get(I.memo(a)) || 0) + 1));
    return `<button class="b c" data-a="chretour">Retour au chant</button><h1 style="font-size:28px;margin-top:14px">Le chant avec mes idées</h1><p style="font-weight:650;overflow-wrap:anywhere">${h(c.titre)}, ton de ${h(X.ton(c)[0])}${X.ton(c)[1] ? ' mineur' : ''}</p>
    <div class="carte" style="margin-top:12px"><p><b>Touche un accord</b> pour changer sa façon de jouer. <b>Touche un +</b> pour ajouter un accord entre deux.</p></div>
    ${l.map((p, k) => `<p style="font-weight:750;margin-top:16px;overflow-wrap:anywhere">${h(p.n)}${fois.get(memo(p)) > 1 ? ` <span class="petit">${fois.get(memo(p))} fois</span>` : ''}</p>${rangee(c, k)}`).join('')}
    <div class="carte" style="margin-top:16px"><h3>Les deux mains</h3><div id="m-mains">${mains(c) || '<p style="margin-top:4px">Touche « Écouter » : les touches s’allument ici.</p>'}</div></div><button class="b large" data-a="mniveaux">Apprendre une technique, par niveau</button>${lecteur('Tout le chant', c)}`;
  }
  const titrePlace = c => { const x = S.place, a = lignes(c)[x.p].a; return x.t === 'e' ? `Entre ${X.nom(c, a[x.i])} et ${X.nom(c, a[x.i + 1])}` : `Façon de jouer ${X.nom(c, a[x.i])}`; };
  function ouverte(c) {
    const x = S.place, tous = choix(c, x), l = tous.filter(z => z.niv === S.niv), m = mise(c, x), cours = S.essai ?? m, p = lignes(c)[x.p];
    const ligne = z => { const on = z.id === cours, garde = z.id === m; return `<div class="m-id${on ? ' on' : ''}"><button class="m-ec" data-a="messai" data-v="${h(z.id)}" aria-label="Écouter ${h(z.nom)} dans le chant">${on && S.marche ? '❚❚' : '▶'}</button><div><b>${h(z.nom)}</b>${z.bon ? ' <span class="etiq" style="background:var(--citron);padding:2px 8px">Conseillé</span>' : ''}<br><span>${x.t === 'e' ? `<b>${nomD(c, z.s)}</b> ` : ''}${h(z.dit)}</span></div><button class="b ${garde ? 'v' : 'c'}" data-a="mmettre" data-v="${h(z.id)}" aria-pressed="${garde}" aria-label="${garde ? 'Retirer' : 'Mettre'} ${h(z.nom)}">${garde ? 'Mise ✓' : 'Mettre'}</button></div>`; };
    const nom = tous.find(z => z.id === cours)?.nom;
    return `<button class="b c" data-a="mfermer">Tout le chant</button><h1 style="font-size:26px;margin-top:12px">${titrePlace(c)}</h1><p class="petit" style="overflow-wrap:anywhere">${h(p.n)}</p>${rangee(c, x.p, true)}
    ${cours ? `<div class="carte" style="background:var(--citron);margin-top:12px"><p><b>Tu entends : ${h(nom || cours)}.</b> ${S.marche ? 'La musique ne s’arrête pas quand tu changes d’idée.' : ''}</p><div class="deux"><button class="b" data-a="mautre" data-v="-1">Idée d’avant</button><button class="b" data-a="mautre" data-v="1">Idée suivante</button></div><div class="deux">${x.t === 'a' ? '<button class="b c" data-a="mligne">Sur toute la ligne</button>' : ''}<button class="b c" data-a="mtravail">Travailler cette idée</button></div></div>` : ''}
    <div class="m-niv" role="group" aria-label="Niveau">${COURTS.map((n, k) => `<button data-a="mniv" data-v="${k}" aria-pressed="${k === S.niv}" style="background:${k === 4 ? '#fff' : COULEURS[k]}">${n}</button>`).join('')}</div>
    <div class="carte" style="margin-top:10px;padding:4px 14px 10px">${l.map(ligne).join('') || '<p style="padding:12px 0">Pas d’idée de ce niveau ici.</p>'}</div>
    <p style="font-weight:750;margin-top:14px">Ce que tu entends en boucle</p><div style="margin-top:8px">${seg('mportee', PORTEES, S.portee, 'Ce que tu entends')}</div><div class="carte" style="margin-top:12px"><h3>Les deux mains</h3><div id="m-mains">${mains(c)}</div></div>${lecteur(nom ? h(nom) : 'Le chant normal', c)}`;
  }
  function travail(c) {
    const x = S.place, id = S.essai ?? mise(c, x), z = choix(c, x).find(y => y.id === id);
    return `<div class="l e"><button class="b c" data-a="mfinir">Quitter</button><b>Palier ${S.palier + 1} sur 4</b></div><h1 style="font-size:26px;margin-top:12px">${h(z?.nom || id)}</h1><p style="font-weight:650">${titrePlace(c)}</p>
    <div class="carte" style="margin-top:12px">${PALIERS.map(([t], k) => `<div class="lb"><span><b>${k + 1}. ${t}</b></span><button class="b ${k === S.palier ? '' : 'c'}" data-a="mpalier" data-v="${k}" aria-label="Palier ${k + 1}">${k < S.palier ? 'Refaire' : k === S.palier ? 'Maintenant' : 'Ouvrir'}</button></div>`).join('')}</div>${rangee(c, x.p, true)}
    ${S.fini ? `<div class="carte" style="margin-top:12px;background:var(--citron)" role="status"><h2 style="margin:0;font-size:22px">Tu l’as jouée ?</h2><div class="deux"><button class="b" style="background:var(--orange);color:var(--noir)" data-a="mavis" data-v="0">Encore 5 fois</button><button class="b" data-a="mavis" data-v="1">${S.palier < 3 ? 'Bien, palier suivant' : 'Bien, j’ai fini'}</button></div></div>` : '<p style="font-weight:650;margin-top:12px">Touche « Écouter » et joue en même temps que l’appli, 5 fois.</p>'}
    <div class="carte" style="margin-top:12px"><h3>Les deux mains</h3><div id="m-mains">${mains(c)}</div></div>${x.t === 'a' ? `<button class="b large" data-a="mseul" data-v="${h(id)}">Main par main, et l’appli m’écoute</button>` : ''}${lecteur(PALIERS[S.palier][0], c)}`;
  }

  const ouvrir = (x, niv) => { const c = X.chant(); Jeu.arreter(); Object.assign(S, { place: x, essai: null, travail: false, fini: false, avec: true }); const m = mise(c, x), l = choix(c, x), v = l.find(z => z.id === m) || l.find(z => z.bon); S.niv = niv ?? (v ? v.niv : 0); dessiner(true); };
  const essayer = id => { S.essai = id; S.avec = true; if (S.marche) { rejouer(); dessiner(); } else lancer(); };
  const actions = {
    mplace: v => ouvrir(lirePlace(v)), mfermer: () => { Jeu.arreter(); Object.assign(S, { place: null, essai: null }); dessiner(true); }, mniv: v => { S.niv = +v; dessiner(); }, mniveaux: () => { Jeu.arreter(); W.sous = 'idees'; idees().ouvrir(0); dessiner(true); },
    mjouer: () => { if (S.marche) Jeu.arreter(); else { S.fini = false; lancer(); } }, mavec: v => { S.avec = +v === 1; rejouer(); dessiner(); }, mlent: () => { const j = S.marche; Jeu.arreter(); S.lent = !S.lent; if (j) lancer(); else dessiner(); },
    messai: v => { if (S.marche && (S.essai ?? mise(X.chant(), S.place)) === v) return Jeu.arreter(); essayer(v); }, mportee: v => { const j = S.marche; Jeu.arreter(); S.portee = v; if (j) lancer(); else dessiner(); },
    mautre: v => { const c = X.chant(), l = choix(c, S.place), i = l.map(z => z.id).indexOf(S.essai ?? mise(c, S.place)), ordre = [...l].sort((a, b) => a.niv - b.niv), k = ordre.findIndex(z => z === l[i]), z = ordre[(k + +v + ordre.length) % ordre.length]; S.niv = z.niv; essayer(z.id); },
    mmettre: v => { const c = X.chant(), x = S.place, oui = mise(c, x) === v; mettre(c, x, oui ? '' : v); S.essai = null; rejouer(); dessiner(); dire(oui ? 'Idée retirée' : 'Mise dans le chant'); },
    mligne: () => { const c = X.chant(), p = lignes(c)[S.place.p], s = memo(p), k = S.essai ?? mise(c, S.place); D.ecrire(E.ouvert, { ...c, idees: { ...c.idees, pl: c.idees.pl.filter(y => y.s !== s), te: [...c.idees.te.filter(y => y.s !== s), { s, k }] } }); S.essai = null; rejouer(); dessiner(); dire('Mise sur toute la ligne'); },
    mtravail: () => { Jeu.arreter(); Object.assign(S, { travail: true, palier: 0, fini: false, avec: true }); S.essai = S.essai ?? mise(X.chant(), S.place); dessiner(true); }, mfinir: () => { Jeu.arreter(); S.travail = S.fini = false; dessiner(true); }, mpalier: v => { Jeu.arreter(); Object.assign(S, { palier: +v, fini: false }); dessiner(true); },
    mavis: v => { S.fini = false; if (+v && S.palier < 3) { S.palier++; return dessiner(true); } if (!+v) return lancer(); const c = X.chant(), x = S.place, id = S.essai; mettre(c, x, id); if (x.t === 'a') { const s = D.techniques()[id] || { n: 0, fois: 0 }, j = D.plus(D.jour(), [1, 3, 7, 14, 30][Math.min(4, s.fois)]); D.noterTechnique(id, { ...s, n: 6, fois: s.fois + 1, revoir: j, c: E.ouvert, s: memo(lignes(c)[x.p]) }); dire(`Bravo. ${quand(j).replace(/^./, y => y.toUpperCase())}.`); } else dire('Bravo. L’idée est dans ton chant.'); S.travail = false; S.essai = null; dessiner(true); },
    mseul: v => { Jeu.arreter(); const s = S.place.p; W.sous = 'idees'; idees().voir(s, v); dessiner(true); }
  };
  function apres() { const la = ici(); document.body.classList.toggle('mus', la); if (!la) { if (S.marche) Jeu.arreter(); } else if (S.ou) allumer(); }
  return { vue, actions, apres, suite: () => S.place ? '/' + cle(S.place) + (S.travail ? 't' : '') : '',
    lireSuite: x => { const p = lirePlace((x || '').replace(/t$/, '')); if (cle(p) !== cle(S.place) || S.travail !== /t$/.test(x || '')) Jeu.arreter(); const meme = cle(p) === cle(S.place); Object.assign(S, { place: p, travail: !!p && /t$/.test(x || ''), essai: meme ? S.essai : null, fini: false }); if (p && !meme) S.niv = 0; if (S.travail && S.essai === null) S.travail = !!mise(X.chant(), p); },
    essayer: (p, i, k) => { S.place = { t: 'a', p, i }; Object.assign(S, { essai: k, niv: T.lire(k).niveau, travail: false, avec: true, portee: 'ligne' }); }, tout: () => Object.assign(S, { place: null, essai: null, travail: false }) };
};
