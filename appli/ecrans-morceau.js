// Idées pour un chant. Première vue : une section, ses accords, les idées par niveau, à deux mains, essayées à leur place.
// Deuxième vue, « Tout le chant » : tous les accords à l'écran. chant : outils de ecrans-chant.js.
const EcransMorceau = o => {
  const { D, E, W, h, $, dessiner, dire, eveil, silence, quand, chant: X, versListe, idees } = o, T = Techniques, I = Idees;
  const COULEURS = ['#D3FF3D', '#8FD3FF', '#FF9F45', '#FF8CC3', '#141216'], FEMININ = ['simple', 'moyenne', 'intermédiaire', 'avancée', 'professionnelle'], COURTS = ['Simple', 'Moyen', 'Interm.', 'Avancé', 'Pro'], MG = '#FF9F45', MD = '#8FD3FF';
  // Ces idées ajoutent un accord : elles vont entre deux accords, pas sur un accord.
  const ENTRE = ['dominante', 'diminue', 'deuxcinq', 'triton', 'changerton', 'bassemarche'], FINALES = ['silence', 'penta', 'gruppetto', 'descente', 'trille', 'cascade', 'solo'], DEDANS = ['basseaccord', 'calme', 'syncope', 'walking', 'blocs'];
  const PALIERS = [['L’idée seule, très lente', 'seule', .5], ['L’accord d’avant, l’idée, l’accord d’après', 'autour', .6], ['Toute la ligne', 'ligne', .75], ['Dans le chant, au tempo', 'chant', 1]];
  // Les quatre genres d'idées. Passage va entre deux accords, les autres sur un accord.
  const GENRES = [['passage', 'Passage'], ['arpege', 'Arpèges'], ['cinq', '5 notes'], ['technique', 'Technique']], PHRASES = ['phmonte', 'phdouce', 'phquestion', 'phtourne'], ARPEGES = ['calme', 'berceuse', 'brise', 'alberti', 'deuxoctaves', 'roule', 'croisees'], CINQ = [...PHRASES, 'penta', 'descente', 'cascade', 'solo'];
  // portee : ce qui tourne en boucle (autour, ligne, section, chant). adr : fin de l'adresse par laquelle on est arrivé.
  const S = { chant: '', place: null, tout: false, genre: 'passage', niv: 0, portee: 'autour', avec: true, essai: null, titre: '', garder: false, bpm: 0, ou: null, travail: false, palier: 0, tour: 0, part: null, adr: '' };

  /* Places et idées. place : { t: 'a' accord ou 'e' entre deux, p: passage, i: accord }. */
  const lignes = c => X.sections(c), memo = p => I.memo(p.a), voulu = c => S.bpm || X.tempo(c), tempo = c => Math.max(20, Math.round(voulu(c) * (S.travail ? PALIERS[S.palier][2] : 1)));
  const ditVitesse = c => { const d = voulu(c) - X.tempo(c); return !d ? 'du chant' : d > 0 ? 'plus vite' : 'plus lent'; };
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
    const fin = x.i === p.a.length - 1, du = { arpege: z => ARPEGES.includes(z.id), cinq: z => CINQ.includes(z.id), technique: z => !PHRASES.includes(z.id) }[S.genre] || (() => false);
    return T.LISTE.filter(z => !ENTRE.includes(z.id) && du(z)).map(z => ({ niv: z.niveau, id: z.id, nom: z.nom, dit: z.dit, bon: (fin ? FINALES : DEDANS).includes(z.id) }));
  }
  // Toutes les places d'une section, dans l'ordre : ses accords, ou ses passages d'un accord à l'autre.
  const placesDe = (c, zone, t) => lignes(c).flatMap((p, k) => p.z !== zone ? [] : p.a.slice(t === 'e' ? 1 : 0).map((_, i) => ({ t, p: k, i })));
  // L'idée essayée, adaptée à une autre place. Rend '' si elle n'existe pas là.
  const adapter = (c, x) => x.t === 'a' ? S.essai : entreDeux(c, lignes(c)[x.p].a[x.i], lignes(c)[x.p].a[x.i + 1]).find(z => z.titre === S.titre)?.s || '';
  const mise = (c, x) => { const p = lignes(c)[x.p]; return (x.t === 'e' ? entre(c, p) : surAccords(c, p))[x.i] || ''; };
  // Garde des idées : l = [{ t, p, i, id }]. Une idée n'est rangée par section que si les sections diffèrent.
  function poser(c, l) {
    const L = lignes(c), n = { ...c.idees };
    for (const x of l) {
      const s = memo(L[x.p]), k = x.t === 'e' ? 'pa' : 'pl', mot = x.t === 'e' ? 'a' : 'k';
      if (x.t === 'a') { const t = T.lire(n.te.find(y => y.s === s)?.k); if (t) n.pl = [...L[x.p].a.map((_, i) => ({ s, i, k: t.id })), ...n.pl]; n.te = n.te.filter(y => y.s !== s); }
      const val = L.filter(p => memo(p) === s).map(p => [p.z, p.z === L[x.p].z ? x.id : (x.t === 'e' ? entre : surAccords)({ ...c, idees: n }, p)[x.i] || '']);
      n[k] = [...n[k].filter(y => !(y.s === s && y.i === x.i)), ...(val.every(v => v[1] === x.id) ? id1(s, x, mot) : val.filter(v => v[1]).map(([z, id]) => ({ s, i: x.i, [mot]: id, z })))];
    }
    D.ecrire(E.ouvert, { ...c, idees: n });
  }
  const id1 = (s, x, mot) => x.id ? [{ s, i: x.i, [mot]: x.id }] : [];

  /* Partitions. L'idée essayée remplace celle qui est gardée, seulement pour l'oreille. */
  function jouerLigne(c, k) {
    const p = lignes(c)[k], [ton, mineur] = X.ton(c), par = S.avec ? { ...surAccords(c, p) } : {}, id = S.avec ? { ...entre(c, p) } : {}, x = S.place;
    if (S.avec && x && S.essai !== null) { const d = x.t === 'e' ? id : par, zone = S.portee === 'section' && !S.travail; for (const y of zone ? placesDe(c, lignes(c)[x.p].z, x.t).filter(y => y.p === k) : x.p === k ? [x] : []) { const v = zone ? adapter(c, y) : S.essai; if (v) d[y.i] = v; else if (!zone) delete d[y.i]; } }
    const r = T.partition(p.a, 'renverse', { temps: Math.max(2, c.temps), ton, mineur, par, idees: id }), pas = r.fins.map(f => ({ t: f.t, p: k, i: f.i, idee: r.ev.some(e => Math.abs(e.t - f.t) < .002 && e.idee) })); return { ev: r.ev.map(e => ({ ...e, p: k })), pas, duree: r.duree };
  }
  const coller = l => { const r = { ev: [], pas: [], duree: 0 }; for (const p of l) { const de = r.duree; r.ev.push(...p.ev.map(e => ({ ...e, t: e.t + de }))); r.pas.push(...p.pas.map(e => ({ ...e, t: e.t + de }))); r.duree += p.duree; } return r; };
  // Dans le chant, la boucle commence à la ligne de l'idée : on l'entend tout de suite à sa place.
  function morceau(c) {
    const l = lignes(c), x = S.tout ? null : S.place, portee = !x ? 'chant' : S.travail ? PALIERS[S.palier][1] : S.portee;
    if (portee === 'chant') { const cle2 = (z, m) => z + '|' + m, vus = new Map(l.map((p, i) => [cle2(p.z, memo(p)), i])), ordre = X.lignes(c.notes).map(a => vus.get(cle2(a.z, I.memo(a)))), fait = new Map(), de = x ? Math.max(0, ordre.indexOf(x.p)) : 0; return coller([...ordre.slice(de), ...ordre.slice(0, de)].map(i => { if (!fait.has(i)) fait.set(i, jouerLigne(c, i)); return fait.get(i); })); }
    if (portee === 'section') return coller(l.map((p, i) => [p, i]).filter(([p]) => p.z === l[x.p].z).map(([, i]) => jouerLigne(c, i)));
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
    const voir = q => document.querySelectorAll(`[data-pl="${q}${x.p}.${x.i}"]`), l = x.idee && voir('e').length ? voir('e') : voir('a'), e = l[0]; l.forEach(y => y.classList.add('m-joue'));
    if (S.vu !== x.p) { S.vu = x.p; if (S.tout) e?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    const q = $('#m-quoi'); if (q && !S.travail) q.innerHTML = ouJoue(X.chant(), x); const b = $('#m-av'); if (b) b.style.width = 100 * x.t / S.part.duree + '%'; const z = $('#m-mains'); if (z) z.innerHTML = mains(X.chant());
  }
  const ouJoue = (c, x) => { const p = lignes(c)[x.p]; return p ? `${h(p.n)} : ${h(I.propre(p.a[x.i]))}${x.idee ? ' ›' : ''}` : ''; };
  // Ce que joue chaque main sur l'accord en cours, ou sur la place ouverte.
  function mains(c) {
    const x = S.ou || S.place && !S.tout && { p: S.place.p, i: S.place.i, idee: S.place.t === 'e' }; if (!x) return ''; const part = S.ou ? S.part : jouerLigne(c, x.p), t = S.ou ? S.ou.t : null, T0 = Math.max(2, c.temps), tous = part.ev.filter(e => e.p === x.p && e.i === x.i && !!e.idee === !!x.idee), l = t === null ? tous : tous.filter(e => Math.abs(e.t - t) < T0);
    return ['G', 'D'].map((m, k) => { const col = k ? MD : MG, vus = new Map(); l.filter(e => e.h === m).forEach(e => { const on = t === null || e.t <= t + .001 && e.t + e.d > t + .001; vus.set(e.m, [e.m, e.nom, on || vus.get(e.m)?.[2] === col ? col : k ? '#DCF1FF' : '#FFDDBD', e.doigt || vus.get(e.m)?.[3] || '']); }); const n = [...vus.values()].sort((a, b) => a[0] - b[0]); if (!n.length) return ''; const blocs = []; n.forEach(y => { const g = blocs.at(-1); if (g && y[0] - g.at(-1)[0] <= 14) g.push(y); else blocs.push([y]); }); return `<div class="t-main"><b style="background:${col}">Main ${k ? 'droite' : 'gauche'}</b></div>${blocs.map(g => X.touches(g, Math.max(36, g[0][0] - g[0][0] % 12 % 7), 10)).join('')}`; }).join('');
  }

  /* Écrans */
  const court = s => s.split(' ').map(z => h(I.propre(z)).replace(/(sus|maj|m7♭5|m7b5|°7|7♭9)/, '<wbr>$1')).join('<br>');
  function rangee(c, k, seule) {
    const p = lignes(c)[k], par = surAccords(c, p), id = entre(c, p), x = S.tout ? null : S.place, blocs = []; const par4 = innerWidth < 360 ? 3 : 4; for (let i = 0; i < p.a.length; i += par4) blocs.push(p.a.slice(i, i + par4).map((s, j) => [s, i + j]));
    const e = i => i < p.a.length - 1 ? (() => { const v = x?.t === 'e' && x.p === k && x.i === i ? S.essai ?? id[i] : id[i], z = v && entreDeux(c, p.a[i], p.a[i + 1]).find(y => y.s === v), n = z ? z.niv : 2, on = x?.t === 'e' && x.p === k && x.i === i; return `<button class="m-e${v ? ' plein' : ''}${on ? ' ici' : ''}" data-a="mplace" data-v="e${k}.${i}" data-pl="e${k}.${i}" aria-label="${v ? 'Accord ajouté ' + h(v) : 'Ajouter un accord'} entre ${h(I.propre(p.a[i]))} et ${h(I.propre(p.a[i + 1]))}"${v ? ` style="background:${COULEURS[n]};color:${n === 4 ? '#D3FF3D' : '#141216'}"` : ''}>${v ? court(v) : on ? '?' : '+'}</button>`; })() : '';
    const a = (s, i) => { const on = x?.t === 'a' && x.p === k && x.i === i, v = T.lire(on ? S.essai ?? par[i] : par[i]), n = I.propre(s); return `<button class="m-a${on ? ' ici' : ''}${n.length > 4 ? ' long' : ''}" data-a="mplace" data-v="a${k}.${i}" data-pl="a${k}.${i}" aria-label="${h(n)}${v ? ', ' + h(v.nom) : ''}"><b>${X.nom(c, s)}</b>${v ? `<i style="background:${COULEURS[v.niveau]};color:${v.niveau === 4 ? '#D3FF3D' : '#141216'}">♪ ${v.niveau + 1}</i>` : ''}</button>`; };
    const dit = seule ? [] : [...Object.entries(par).map(([i, y]) => `${I.propre(p.a[i])} : ${T.lire(y).nom.toLowerCase()}`)];
    return `<div class="m-lig">${blocs.map(b => `<div class="m-rang">${b.map(([s, i]) => a(s, i) + e(i)).join('')}</div>`).join('')}</div>${dit.length ? `<p class="petit" style="margin-top:5px;font-weight:650">${h([...new Set(dit)].join('. '))}.</p>` : ''}`;
  }
  const lecteur = (t, c) => `<div id="m-lecteur"><div class="m-tete2"><p><b id="m-quoi">${t}</b><span id="m-tour">${texteTour()}</span></p><button data-a="mvite" data-v="-4" aria-label="Plus lent">−</button><button class="m-val" data-a="mvite" data-v="0" aria-label="Revenir au tempo du chant"><b id="m-bpm-idee">${tempo(c)}</b><span id="m-dit">${ditVitesse(c)}</span></button><button data-a="mvite" data-v="4" aria-label="Plus vite">+</button></div><div class="pb"><i id="m-av"></i></div><div class="m-bt"><button class="b v" data-a="mjouer">${S.marche ? 'Arrêter' : 'Écouter'}</button><button data-a="mavec" data-v="0" aria-pressed="${!S.avec}">Sans idée</button><button data-a="mavec" data-v="1" aria-pressed="${S.avec}">Avec</button></div></div>`;
  function vue() {
    const c = X.chant(), l = c ? lignes(c) : []; if (!l.length) { W.sous = 'liste'; return versListe(); }
    if (S.chant !== E.ouvert || !valable(l, S.place)) { if (S.chant !== E.ouvert) S.bpm = 0; const x = S.chant === E.ouvert ? null : S.place; Object.assign(S, { chant: E.ouvert, place: valable(l, x) ? x : premiere(c), essai: null, travail: false }); }
    return S.tout ? toutLeChant(c, l) : S.travail ? travail(c) : premiereVue(c, l);
  }
  const sousTitre = c => `<p style="font-weight:650;overflow-wrap:anywhere">${h(c.titre)}, ton de ${h(X.ton(c)[0])}${X.ton(c)[1] ? ' mineur' : ''}</p>`;
  const valable = (l, x) => !!x && !!l[x.p] && x.i < l[x.p].a.length - (x.t === 'e' ? 1 : 0);
  // Place de départ d'une section, selon le genre d'idée. Les phrases vont à la fin de la ligne, quand la voix se tait.
  function premiere(c, zone = lignes(c)[0].z) { const l = placesDe(c, zone, S.genre === 'passage' ? 'e' : 'a'); return (S.genre === 'cinq' ? l.filter(x => x.p === l[0].p).at(-1) : l[0]) || placesDe(c, zone, 'a')[0]; }

  /* Première vue */
  const symbole = (c, x, i = x.i) => lignes(c)[x.p].a[i], fleche = '<i aria-hidden="true">›</i>', nomPlace = (c, x) => x.t === 'e' ? `${X.nom(c, symbole(c, x))}${fleche}${X.nom(c, symbole(c, x, x.i + 1))}` : X.nom(c, symbole(c, x));
  const dit = (c, x) => x.t === 'e' ? `entre ${h(I.propre(symbole(c, x)))} et ${h(I.propre(symbole(c, x, x.i + 1)))}` : `sur ${h(I.propre(symbole(c, x)))}`;
  const puces = (cl, titre, l) => `<p class="m-t">${titre}</p><div class="m-puces ${cl}${l.length > 6 ? ' long' : ''}" role="group" aria-label="${titre}">${l.join('')}</div>`;
  function premiereVue(c, l) {
    const x = S.place, zone = l[x.p].z, zones = [...new Set(l.map(p => p.z))], g = S.genre, passage = g === 'passage', places = placesDe(c, zone, passage ? 'e' : 'a'), vide = passage && x.t !== 'e', tous = vide ? [] : choix(c, x), nb = COURTS.map((_, k) => tous.filter(z => z.niv === k).length);
    if (!nb[S.niv]) S.niv = Math.max(0, nb.findIndex(n => n)); const ici = tous.filter(z => z.niv === S.niv), m = vide ? '' : mise(c, x), ouverteIci = S.essai && ici.some(z => z.id === S.essai);
    const bouton = y => { const oui = cle(y) === cle(x), garde = mise(c, y); return `<button data-a="mvers" data-v="${cle(y)}" data-pl="${cle(y)}" aria-pressed="${oui}">${nomPlace(c, y)}${garde ? '<em title="Une idée est gardée ici">✓</em>' : ''}</button>`; };
    return `<button class="b c" data-a="chretour">Retour au chant</button><h1 style="font-size:29px;margin-top:12px">Idées pour ton chant</h1>${sousTitre(c)}
    ${zones.length > 1 ? puces('m-zones', 'Section du chant', zones.map((z, k) => `<button data-a="mzone" data-v="${k}" aria-pressed="${z === zone}">${h(z || 'Début')}</button>`)) : ''}
    <div class="m-genres" role="group" aria-label="Genre d’idée">${GENRES.map(([k, n]) => `<button data-a="mgenre" data-v="${k}" aria-pressed="${k === g}">${n}</button>`).join('')}</div>
    ${g === 'technique' ? '' : places.length ? puces('m-paires', passage ? 'Entre quels accords ?' : 'Sur quel accord ?', places.map(bouton)) : ''}
    ${vide ? '<div class="carte" style="margin-top:12px"><p><b>Un seul accord ici.</b> Il faut deux accords pour un passage. Essaie « Arpèges » ou « 5 notes ».</p></div>' : `<p class="m-t">Le niveau, et le nombre d’idées</p><div class="m-niv" role="group" aria-label="Niveau">${COURTS.map((n, k) => `<button data-a="mniv" data-v="${k}" aria-pressed="${k === S.niv}" aria-label="${T.NIVEAUX[k][0]}, ${nb[k]} idée${nb[k] > 1 ? 's' : ''}"${nb[k] ? '' : ' disabled'} style="background:${k === 4 ? '#fff' : COULEURS[k]}"><b>${nb[k]}</b>${n}</button>`).join('')}</div>
    <h2 style="font-size:20px;margin:14px 0 0">${nb[S.niv]} idée${nb[S.niv] > 1 ? 's' : ''} ${FEMININ[S.niv]}${nb[S.niv] > 1 ? 's' : ''} ${g === 'technique' ? 'pour ce chant' : dit(c, x)}</h2>${ici.map((z, k) => idee(c, x, z, k, m, places)).join('')}`}
    <div class="deux" style="margin-top:14px"><button class="b" data-a="mtout">Voir tout le chant</button><button class="b" data-a="mniveaux">Apprendre une technique</button></div>${lecteur(S.marche && S.ou ? ouJoue(c, S.ou) : ouverteIci ? h(ici.find(z => z.id === S.essai).nom) : h(l[x.p].n), c)}`;
  }
  // Une idée : ▶ la joue tout de suite, + l'ouvre avec ses deux mains et les accords où l'essayer.
  function idee(c, x, z, k, m, places) {
    const on = z.id === S.essai, garde = z.id === m, e = x.t === 'e', nom = e ? z.s.split(' ').map(y => h(I.propre(y))).join(' ') : h(z.nom);
    const carte = () => { const seg2 = (v, t) => `<button data-a="mou" data-v="${v}" aria-pressed="${S.portee === v}">${t}</button>`, fin = FINALES.includes(z.id) && !e;
      return `${e ? `<div class="m-ch"><span data-pl="a${x.p}.${x.i}">${X.nom(c, symbole(c, x))}</span>${fleche}${z.s.split(' ').map(y => `<span class="i" data-pl="${cle(x)}">${X.nom(c, y)}</span>`).join('')}${fleche}<span data-pl="a${x.p}.${x.i + 1}">${X.nom(c, symbole(c, x, x.i + 1))}</span></div>` : ''}${fin ? `<p style="margin-top:8px"><b>Sa place :</b> sur ${X.nom(c, lignes(c)[x.p].a.at(-1))}, à la fin de la ligne.</p>` : ''}
      <p class="m-t">Teste-la sur ces accords</p><div class="m-test${e ? '' : ' a'}">${places.map(y => { const la = !e || adapter(c, y); return `<button data-a="mtest" data-v="${cle(y)}" data-pl="${cle(y)}" aria-pressed="${cle(y) === cle(x) && S.portee === 'autour'}"${la ? '' : ' disabled aria-label="Cette idée n’existe pas entre ces accords"'}>${e ? `${h(I.propre(symbole(c, y)))}${fleche}<wbr>${h(I.propre(symbole(c, y, y.i + 1)))}` : h(I.propre(symbole(c, y)))}</button>`; }).join('')}</div>
      <div class="m-ou" role="group" aria-label="Écouter plus large">${seg2('section', 'Toute la section')}${seg2('chant', 'Dans le chant')}</div><div id="m-mains">${mains(c)}</div>
      ${S.garder ? `<p class="m-t" role="status">Où la garder ?</p><div class="m-garde"><button class="b" data-a="mposer" data-v="ici">Ici, ${dit(c, x)}</button>${places.length > 1 ? '<button class="b" data-a="mposer" data-v="section">Toute cette section</button>' : ''}<button class="b" data-a="mposer" data-v="partout">Partout où ${e ? 'ces accords reviennent' : 'cet accord revient'}</button></div>` : ''}
      <div class="deux"><button class="b ${garde ? 'v' : 'c'}" data-a="${garde ? 'mretirer' : 'mgarder'}" aria-pressed="${garde}">${garde ? 'Gardée ✓ Retirer' : S.garder ? 'Annuler' : 'Garder'}</button><button class="b v" data-a="mtravail">M’entraîner</button></div>`; };
    return `<div class="carte m-idee${on ? ' on' : ''}" style="border-color:${on ? '#141216' : S.niv === 4 ? '#fff' : COULEURS[S.niv]}"><div class="m-tete"><button class="m-ec" data-a="messai" data-v="${h(z.id)}" aria-label="${on && S.marche ? 'Arrêter' : 'Écouter'} ${nom}">${on && S.marche ? '❚❚' : '▶'}</button><button class="m-ouvre" data-a="mouvrir" data-v="${h(z.id)}" aria-expanded="${on}"><span><b>${k + 1}. ${nom}</b>${garde ? ' <span class="etiq" style="background:var(--citron);padding:2px 8px">Gardée</span>' : z.bon ? ' <span class="etiq" style="background:var(--clair);padding:2px 8px">Conseillé</span>' : ''}<br>${e ? h(z.nom) + '. ' : ''}${h(z.dit)}</span><b aria-hidden="true">${on ? '−' : '+'}</b></button>${o.point(e ? `p:${z.nom}|${symbole(c, x)}|${z.s}|${symbole(c, x, x.i + 1)}` : `t:${z.id}`, z.nom)}</div>${on ? carte() : ''}</div>`;
  }

  /* Tout le chant */
  const toutLeChant = (c, l) => `<button class="b c" data-a="mfermer">Retour aux idées</button><h1 style="font-size:28px;margin-top:14px">Tout le chant</h1>${sousTitre(c)}
    <div class="carte" style="margin-top:12px"><p><b>Touche un accord</b> pour changer sa façon de jouer. <b>Touche un +</b> pour ajouter un accord entre deux.</p></div>
    ${l.map((p, k) => `<p style="font-weight:750;margin-top:16px;overflow-wrap:anywhere">${h(p.n)}${p.x > 1 ? ` <span class="petit">${p.x} fois</span>` : ''}</p>${rangee(c, k)}`).join('')}
    <div class="carte" style="margin-top:16px"><h3>Les deux mains</h3><div id="m-mains">${mains(c) || '<p style="margin-top:4px">Touche « Écouter » : les touches s’allument ici.</p>'}</div></div>${lecteur('Tout le chant', c)}`;
  const titrePlace = c => { const x = S.place, a = lignes(c)[x.p].a; return x.t === 'e' ? `Entre ${X.nom(c, a[x.i])} et ${X.nom(c, a[x.i + 1])}` : `Façon de jouer ${X.nom(c, a[x.i])}`; };
  function travail(c) {
    const x = S.place, id = S.essai ?? mise(c, x), z = choix(c, x).find(y => y.id === id);
    return `<div class="l e"><button class="b c" data-a="mfinir">Quitter</button><b>Palier ${S.palier + 1} sur 4</b></div><h1 style="font-size:26px;margin-top:12px">${h(z?.nom || id)}</h1><p style="font-weight:650">${titrePlace(c)}</p>
    <div class="carte" style="margin-top:12px">${PALIERS.map(([t], k) => `<div class="lb"><span><b>${k + 1}. ${t}</b></span><button class="b ${k === S.palier ? '' : 'c'}" data-a="mpalier" data-v="${k}" aria-label="Palier ${k + 1}">${k < S.palier ? 'Refaire' : k === S.palier ? 'Maintenant' : 'Ouvrir'}</button></div>`).join('')}</div>${rangee(c, x.p, true)}
    ${S.fini ? `<div class="carte" style="margin-top:12px;background:var(--citron)" role="status"><h2 style="margin:0;font-size:22px">Tu l’as jouée ?</h2><div class="deux"><button class="b" style="background:var(--orange);color:var(--noir)" data-a="mavis" data-v="0">Encore 5 fois</button><button class="b" data-a="mavis" data-v="1">${S.palier < 3 ? 'Bien, palier suivant' : 'Bien, j’ai fini'}</button></div></div>` : '<p style="font-weight:650;margin-top:12px">Touche « Écouter » et joue en même temps que l’appli, 5 fois.</p>'}
    <div class="carte" style="margin-top:12px"><h3>Les deux mains</h3><div id="m-mains">${mains(c)}</div></div>${x.t === 'a' ? `<button class="b large" data-a="mseul" data-v="${h(id)}">Main par main, et l’appli m’écoute</button>` : ''}${lecteur(PALIERS[S.palier][0], c)}`;
  }

  // Arrêter, changer une valeur, puis reprendre si la musique jouait.
  const puis = (n, joue = S.marche) => { Jeu.arreter(); Object.assign(S, n); if (joue) lancer(); else dessiner(); };
  const essayer = (id, joue) => { const z = choix(X.chant(), S.place).find(y => y.id === id); puis({ essai: id, titre: z?.titre || '', avec: true, garder: false, portee: 'autour' }, joue); };
  // Ouvre une place de « Tout le chant » dans la première vue, avec l'idée gardée s'il y en a une.
  function ouvrir(x) {
    const c = X.chant(), m = mise(c, x); Jeu.arreter(); Object.assign(S, { place: x, tout: false, travail: false, fini: false, avec: true, garder: false, portee: 'autour', adr: '', genre: x.t === 'e' ? 'passage' : ARPEGES.includes(m) ? 'arpege' : CINQ.includes(m) ? 'cinq' : S.genre === 'passage' ? 'arpege' : S.genre });
    const l = choix(c, x), v = l.find(z => z.id === m) || l.find(z => z.bon) || l[0]; Object.assign(S, { niv: v ? v.niv : 0, essai: m || null, titre: v?.titre || '' }); dessiner(true);
  }
  const deplacer = (x, n = {}) => puis({ place: x, essai: null, garder: false, portee: 'section', ...n }, false);
  function garder(ou) {
    const c = X.chant(), x = S.place, L = lignes(c), meme = y => x.t === 'e' ? [0, 1].every(k => I.propre(symbole(c, y, y.i + k)) === I.propre(symbole(c, x, x.i + k))) : I.propre(symbole(c, y)) === I.propre(symbole(c, x));
    const l = ou === 'ici' ? [x] : ou === 'section' ? placesDe(c, L[x.p].z, x.t) : [...new Set(L.map(p => p.z))].flatMap(z => placesDe(c, z, x.t)).filter(meme);
    const mis = l.map(y => ({ ...y, id: adapter(c, y) })).filter(y => y.id); poser(c, mis); S.garder = false; rejouer(); dessiner(); dire(mis.length > 1 ? `Gardée à ${mis.length} endroits` : 'Gardée dans le chant');
  }
  const actions = {
    mplace: v => ouvrir(lirePlace(v)), mfermer: () => { Jeu.arreter(); Object.assign(S, { tout: false, adr: '' }); dessiner(true); }, mtout: () => { Jeu.arreter(); Object.assign(S, { tout: true, essai: null }); dessiner(true); }, mniv: v => { S.niv = +v; S.garder = false; dessiner(); }, mniveaux: () => { Jeu.arreter(); W.sous = 'idees'; idees().ouvrir(0); dessiner(true); },
    mzone: v => { const c = X.chant(), z = [...new Set(lignes(c).map(p => p.z))][v]; deplacer(premiere(c, z)); }, mgenre: v => { const c = X.chant(), z = lignes(c)[S.place.p].z; S.genre = v; deplacer(premiere(c, z), { niv: 0 }); }, mvers: v => deplacer(lirePlace(v)),
    mjouer: () => { if (S.marche) Jeu.arreter(); else { S.fini = false; if (S.essai === null && !S.travail) S.portee = 'section'; lancer(); } }, mavec: v => { S.avec = +v === 1; rejouer(); dessiner(); }, 
    // Vitesse d'écoute, sans arrêter la musique. Le tempo gardé avec le chant ne change pas.
    mvite: v => { const c = X.chant(); S.bpm = +v ? Math.min(220, Math.max(30, voulu(c) + +v)) : 0; Jeu.vitesse(tempo(c)); $('#m-bpm-idee').textContent = tempo(c); $('#m-dit').textContent = ditVitesse(c); },
    // Une phrase ou un trille s'entend d'abord à sa place conseillée : la fin de la ligne.
    messai: v => { if (S.marche && S.essai === v) return Jeu.arreter(); if (S.essai !== v && S.genre === 'technique') { const c = X.chant(), n = lignes(c)[S.place.p].a.length; Jeu.arreter(); S.place = { ...S.place, i: FINALES.includes(v) ? n - 1 : 0 }; } essayer(v, true); },
    mouvrir: v => { if (S.essai === v) return puis({ essai: null, garder: false }, false); const j = S.marche; if (S.genre === 'technique' && FINALES.includes(v)) { Jeu.arreter(); S.place = { ...S.place, i: lignes(X.chant())[S.place.p].a.length - 1 }; } essayer(v, j); },
    mtest: v => { const c = X.chant(), x = lirePlace(v), id = adapter(c, x); if (id) puis({ place: x, essai: id, garder: false, avec: true, portee: 'autour' }, true); }, mou: v => puis({ portee: v, avec: true }, true),
    mgarder: () => { S.garder = !S.garder; dessiner(); }, mposer: garder, mretirer: () => { poser(X.chant(), [{ ...S.place, id: '' }]); rejouer(); dessiner(); dire('Idée retirée d’ici'); },
    mtravail: () => { Jeu.arreter(); Object.assign(S, { travail: true, palier: 0, fini: false, avec: true, garder: false }); dessiner(true); }, mfinir: () => { Jeu.arreter(); S.travail = S.fini = false; dessiner(true); }, mpalier: v => { Jeu.arreter(); Object.assign(S, { palier: +v, fini: false }); dessiner(true); },
    mavis: v => { S.fini = false; if (+v && S.palier < 3) { S.palier++; return dessiner(true); } if (!+v) return lancer(); const c = X.chant(), x = S.place, id = S.essai; poser(c, [{ ...x, id }]); if (x.t === 'a') { const s = D.techniques()[id] || { n: 0, fois: 0 }, j = D.plus(D.jour(), [1, 3, 7, 14, 30][Math.min(4, s.fois)]); D.noterTechnique(id, { ...s, n: 6, fois: s.fois + 1, revoir: j, c: E.ouvert, s: memo(lignes(c)[x.p]) }); dire(`Bravo. ${quand(j).replace(/^./, y => y.toUpperCase())}.`); } else dire('Bravo. L’idée est dans ton chant.'); S.travail = false; dessiner(true); },
    mseul: v => { Jeu.arreter(); const c = X.chant(), s = X.passages(c).findIndex(p => I.memo(p.a) === memo(lignes(c)[S.place.p])); W.sous = 'idees'; idees().voir(Math.max(0, s), v); dessiner(true); }
  };
  // Après chaque dessin. Les puces choisies restent visibles quand la rangée défile.
  function apres() {
    const la = ici(); document.body.classList.toggle('mus', la); if (!la) { if (S.marche) Jeu.arreter(); return; } if (S.ou) allumer();
    document.querySelectorAll('.m-puces').forEach(z => { const e = z.querySelector('[aria-pressed=true]'); if (e) z.scrollLeft = e.offsetLeft - z.offsetLeft - 60; });
  }
  // Adresse : /tout, ou une place (a = accord, e = entre deux), avec t pendant l'entraînement. Les simples choix ne remplissent pas l'historique.
  function lireSuite(x = '') {
    const v = x.replace(/t$/, ''), p = lirePlace(v), tout = x === 'tout', t = !!p && x.endsWith('t'); if (tout !== S.tout || t !== S.travail || E.ouvert !== S.chant) Jeu.arreter();
    if (E.ouvert !== S.chant) Object.assign(S, { place: null, genre: 'passage', niv: 0 }); if (p && cle(p) !== cle(S.place)) Object.assign(S, { place: p, essai: null, genre: p.t === 'e' ? 'passage' : S.genre === 'passage' ? 'arpege' : S.genre }); if (p) S.chant = E.ouvert;
    Object.assign(S, { tout, travail: t && S.essai !== null, fini: false, garder: false, adr: p && !t ? '/' + x : '' });
  }
  return { vue, actions, apres, suite: () => S.tout ? '/tout' : S.travail && S.place ? `/${cle(S.place)}t` : S.adr, lireSuite,
    // Vient d'une technique : s est la ligne d'accords du passage.
    essayer: (a, i, k) => { const c = X.chant(), p = Math.max(0, lignes(c).findIndex(y => memo(y) === I.memo(a))), t = T.lire(k); Object.assign(S, { chant: E.ouvert, tout: false, place: { t: 'a', p, i }, genre: ARPEGES.includes(k) ? 'arpege' : PHRASES.includes(k) ? 'cinq' : 'technique', essai: k, titre: '', niv: t.niveau, travail: false, garder: false, avec: true, portee: 'chant', adr: '' }); },
    debut: () => Object.assign(S, { chant: '', place: null, tout: false, genre: 'passage', niv: 0, essai: null, travail: false, garder: false, portee: 'section', adr: '' }) };
};
