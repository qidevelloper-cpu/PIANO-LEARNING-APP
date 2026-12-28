// Mes doigts : Hanon pas à pas, une seule chose à la fois. Voir doigts.js pour les notes.
const EcransDoigts = o => {
  const { D, E, h, $, jauge, dessiner, dire, ouvrirBoite, eveil, silence } = o, X = Doigts;
  const ETAPES = ['Poser', 'Droite', 'Gauche', 'Deux mains', 'Plus vite'], MAINS = ['D', 'D', 'G', 'DG', 'DG'], NOM = { D: 'droite', G: 'gauche', DG: 'deux mains' };
  const VERT = '#D3FF3D', VIOLET = '#DCC2FF', ORANGE = '#FFCB96';
  // i : note en cours. a : mesure en cours. bout : nombre de notes gardées. faibles : petit jeu des doigts 4 et 5.
  const S = { n: 0, etape: 0, mode: 'note', i: 0, a: 0, bout: 8, etendue: 3, boucle: true, clic: true, bpm: 60, joue: false, tour: 0, voix: false, ecoute: false, vus: 0, faibles: false, faux: '' }; let L = [];

  const suivi = n => D.doigts()[n] || { e: 0, v: 20, b: 0 }, noter = (n, x) => D.noterDoigt(n, { ...suivi(n), ...x, vu: D.jour() });
  const mains = () => MAINS[S.etape], notes = () => S.faibles ? X.FAIBLES[mains() === 'G' ? 'G' : 'D'] : L[S.a].n, vite = () => S.etape === 4;

  /* Dessins */
  // Une ou deux mains sur le clavier. actif : seule la touche à jouer s'allume. sinon, les 5 touches de la main.
  function dessin(quoi, actif = true) {
    const l = notes(), deux = quoi === 'DG', bas = Math.min(...l.map(x => x.p)) - (quoi === 'D' ? 0 : 7), nb = deux ? 13 : 7, w = 350 / nb, H = deux ? 150 : 170, r = deux ? 11.5 : 15, x = p => (p - bas + .5) * w; let s = '';
    const ici = [...quoi].map(c => { const dec = c === 'G' ? 7 : 0, pl = X.main(l, S.i, c); return { c, p: l[S.i].p - dec, f: l[S.i][c], pl: Object.fromEntries(Object.entries(pl).map(([f, p]) => [f, p - dec])) }; });
    const couleur = p => { for (const m of ici) if (actif ? m.p === p : Object.values(m.pl).includes(p)) return actif ? VERT : m.c === 'D' ? VIOLET : ORANGE; return ''; };
    for (let k = 0; k < nb; k++) { const c = couleur(bas + k); s += `<rect x="${k * w}" width="${w}" height="${H}" rx="5" fill="${c || '#fff'}" stroke="#141216" stroke-width="2"/><text x="${(k + .5) * w}" y="${deux ? 92 : 103}" font-size="${deux ? 12.5 : 17}" font-weight="${c ? 900 : 600}" fill="${c ? '#141216' : '#5C5863'}" text-anchor="middle">${X.nom(bas + k)}</text>`; }
    for (let k = 0; k < nb - 1; k++) if (![2, 6].includes((bas + k) % 7)) s += `<rect x="${(k + 1) * w - w * .3}" width="${w * .6}" height="${H * .47}" rx="3" fill="#141216"/>`;
    for (const m of ici) {
      const e = deux ? 18 : 31, g = deux ? 20.5 : 34, bords = [r, 350 - r], ordre = m.c === 'D' ? [1, 2, 3, 4, 5] : [5, 4, 3, 2, 1], pts = ordre.map(f => [Math.min(bords[1], Math.max(bords[0], x(m.pl[f]))), (deux ? 122 : 132) + (f === 1 ? 16 : f === 5 ? 4 : 0) + (actif && f === m.f ? 5 : 0)]), px = Math.min(350 - e * 2.8, Math.max(e * 2.8, pts.reduce((t, q) => t + q[0], 0) / 5)), py = deux ? 206 : 235, base = ordre.map((_, k) => [px + (k - 2) * e, py]);
      for (const [ep, c] of [[g + (deux ? 4.5 : 6), '#141216'], [g, '#FFE7CF']]) { const q = (ep - g) / 2; s += pts.map(([a, b], k) => `<path d="M${a} ${b}L${base[k][0]} ${base[k][1]}" stroke="${c}" stroke-width="${ep}" stroke-linecap="round"/>`).join('') + `<rect x="${px - e * 2.75 - q}" y="${py - 12 - q}" width="${e * 5.5 + 2 * q}" height="${(deux ? 66 : 76) + 2 * q}" rx="${g * .9}" fill="${c}"/>`; }
      s += pts.map(([a, b], k) => { const on = !actif || ordre[k] === m.f; return `<circle cx="${a}" cy="${b}" r="${r}" fill="${on ? '#141216' : '#fff'}" stroke="#141216" stroke-width="2"/><text x="${a}" y="${b + r * .42}" font-size="${deux ? 15.5 : 19}" font-weight="900" fill="${on ? VERT : '#141216'}" text-anchor="middle">${ordre[k]}</text>`; }).join('') + `<text x="${px}" y="${py + (deux ? 38 : 42)}" font-size="17" font-weight="850" fill="#141216" text-anchor="middle">${m.c === 'D' ? 'Droite' : 'Gauche'}</text>`;
    }
    const dit = ici.map(m => `main ${NOM[m.c]}, doigt ${m.f} sur ${X.nom(m.p)}`).join(' ; '); return `<svg class="h-dessin" viewBox="-2 -2 354 ${deux ? 270 : 308}" role="img" aria-label="${dit}">${s}</svg>`;
  }
  // Le dessin des 8 notes : il monte et descend comme la main.
  function colline(actif = S.i) {
    const l = notes(), haut = Math.max(...l.map(x => x.p)), bas = Math.min(...l.map(x => x.p)), y = p => 24 + (haut - p) * 104 / (haut - bas || 1), quoi = mains();
    const rang = c => l.map((x, i) => `<text x="${i * 43 + 22}" y="${c === 'D' ? 176 : quoi === 'DG' ? 208 : 176}" font-size="17" font-weight="900" text-anchor="middle" fill="#141216">${x[c]}</text>`).join('');
    return `<svg class="h-dessin" viewBox="0 0 346 ${quoi === 'DG' ? 218 : 186}" role="img" aria-label="${l.map(x => X.nom(x.p)).join(', ')}"><path d="M${l.map((x, i) => `${i * 43 + 22} ${y(x.p)}`).join('L')}" fill="none" stroke="#141216" stroke-width="3"/>${l.map((x, i) => `<g${i >= S.bout ? ' opacity=".25"' : ''}><circle cx="${i * 43 + 22}" cy="${y(x.p)}" r="20" fill="${i === actif ? '#141216' : i < actif ? VERT : '#fff'}" stroke="#141216" stroke-width="2.5"/><text x="${i * 43 + 22}" y="${y(x.p) + 5}" font-size="14" font-weight="850" text-anchor="middle" fill="${i === actif ? VERT : '#141216'}">${X.nom(x.p)}</text></g>`).join('')}${quoi === 'DG' ? `<rect y="190" width="346" height="25" rx="9" fill="${ORANGE}"/>` : ''}${quoi !== 'G' ? rang('D') : ''}${quoi !== 'D' ? rang('G') : ''}</svg><p class="petit" style="text-align:center;font-weight:650">${quoi === 'DG' ? 'Doigts : droite en haut, gauche en orange' : 'En bas : le numéro du doigt'}</p>`;
  }

  /* Liste */
  const texteSuivi = x => x.e >= 5 ? x.v >= 108 ? 'But atteint : 108' : `Acquis, vitesse ${x.v}` : x.e ? `Étape : ${ETAPES[x.e].toLowerCase()}` : 'Pas commencé';
  function vueListe() {
    const l = Array.from({ length: X.NOMBRE }, (_, i) => i + 1), suite = l.find(n => suivi(n).e < 5) || l.reduce((a, b) => suivi(b).v < suivi(a).v ? b : a), acquis = l.filter(n => suivi(n).e >= 5).length;
    return `<button class="b c" data-a="apage" data-v="">Accueil</button><h1 style="margin-top:14px">Mes doigts</h1><p style="margin-top:6px;font-size:17px">Environ 10 minutes par jour, avant tes chants.</p>
    <div class="gros-j"><p><b>${acquis}</b> sur ${X.NOMBRE} acquis</p><div style="display:flex">${jauge(Math.round(100 * acquis / X.NOMBRE), 'Exercices acquis')}</div></div>
    <button class="b v large" data-a="houvrir" data-v="${suite}">${suivi(suite).e ? 'Continuer' : 'Commencer'} : Hanon nº ${suite}</button><button class="b c large" data-a="hquoi">C’est quoi, Hanon ?</button>
    <h2>Les ${X.NOMBRE} premiers</h2>${l.map(n => { const x = suivi(n), e = X.ex(n); return `<button class="ob h-ex" style="background:${x.e >= 5 ? VERT : x.e ? VIOLET : '#fff'}" data-a="houvrir" data-v="${n}"><b class="h-n">${n}</b><span><b class="ob-t">${e.t}</b><span class="petit">${texteSuivi(x)}</span></span><b aria-hidden="true">›</b></button>`; }).join('')}
    <p style="margin-top:14px">Une main fatiguée s’arrête. Ne joue jamais avec une douleur.</p>`;
  }
  function vueQuoi() {
    L = X.mesures(1); S.a = S.i = 0; S.faibles = false;
    return `<button class="b c" data-a="hliste">Mes doigts</button><h1 style="font-size:35px;margin-top:14px">C’est quoi, Hanon ?</h1><div class="carte" style="background:var(--citron);margin-top:14px"><h3>En une phrase</h3>${o.avecVoix('h-un', 'la phrase', '<p style="font-size:18px">Un petit dessin de 8 notes que tes doigts répètent en montant le clavier.</p>')}</div>
    <div class="carte" style="background:#8FD3FF"><h3>Comme à 10 ans</h3>${o.avecVoix('h-dix', 'l’image', '<p>C’est la gymnastique des doigts. Le footballeur court avant le match. Toi, tu fais marcher tes doigts avant le chant.</p>')}</div>
    <div class="carte"><h3>Un seul code à retenir</h3><p style="margin-top:4px">Chaque doigt a un numéro. Le <b>pouce</b> est le <b>1</b>, le <b>petit doigt</b> est le <b>5</b>. C’est pareil aux deux mains.</p>${dessin('DG', false)}</div><button class="b v large" data-a="hcompris">J’ai compris, on commence</button>`;
  }

  /* Un exercice */
  const tete = () => `<div class="l e h-tete"><button class="b c" data-a="hliste">Quitter</button><b>Hanon nº ${S.n}</b><button class="b" style="background:var(--orange);color:var(--noir)" data-a="hdur">C’est dur</button></div>
    <div class="h-pas" role="group" aria-label="Étapes">${ETAPES.map((t, i) => `<button data-a="hetape" data-v="${i}"${i === S.etape ? ' aria-current="step"' : ''} class="${suivi(S.n).e > i ? 'ok' : ''}">${suivi(S.n).e > i ? '✓ ' : ''}${t}</button>`).join('')}</div>`;
  const ouPoser = () => `<p style="margin-top:10px;font-weight:650">${mains() === 'G' ? 'Commence deux Do plus bas que le Do du milieu.' : mains() === 'D' ? 'Commence un Do plus bas que le Do du milieu.' : 'Droite : un Do plus bas que le Do du milieu. Gauche : encore un Do plus bas.'}</p>`;
  function vuePoser() {
    const q = mains(), deux = q === 'DG'; return `${tete()}<h1 style="font-size:33px">${deux ? 'Pose les deux mains' : `Pose ta main ${NOM[q]}`}</h1><p style="margin-top:6px;font-size:18px">${deux ? 'Les mêmes notes, l’une plus bas, l’autre plus haut. Les deux pouces se regardent.' : 'Un doigt sur chaque touche colorée. Un trou entre deux doigts, c’est normal.'}</p><div class="carte" style="margin-top:12px">${dessin(q, false)}</div>${deux ? '<div class="carte" style="background:#8FD3FF"><h3>Comme à 10 ans</h3><p style="margin-top:4px">Tes mains sont comme dans un miroir. La gauche commence par le petit doigt, la droite par le pouce.</p></div>' : ''}${ouPoser()}<button class="b v large" data-a="hpose">${deux ? 'Mes mains sont posées' : 'Ma main est posée'}</button>`;
  }
  const consigne = () => { const x = notes()[S.i], q = mains(); return q === 'DG' ? `<p style="text-align:center;font-size:20px;font-weight:700">Joue ensemble, sur <b style="font-size:30px">${X.nom(x.p)}</b></p><div class="h-deux"><div style="background:${ORANGE}"><b>Gauche</b><b class="h-gros">${x.G}</b>${X.DOIGT[x.G]}</div><div style="background:${VIOLET}"><b>Droite</b><b class="h-gros">${x.D}</b>${X.DOIGT[x.D]}</div></div>` : `<div style="text-align:center"><p style="font-size:20px;font-weight:700">Appuie avec le doigt</p><b class="h-gros grand">${x[q]}</b><p style="font-size:23px;font-weight:850">${X.DOIGT[x[q]]}, sur ${X.nom(x.p)}</p></div>`; };
  function vueNote() {
    const e = Ecoute.etat; return `${tete()}${S.faibles ? `<p class="petit" style="text-align:center;font-weight:750">Petit jeu pour les doigts 4 et 5. La main reste sur Do Ré Mi Fa Sol.</p>` : ''}${consigne()}<div class="carte" style="margin-top:10px">${dessin(mains())}</div><div class="deux"><button class="b c" data-a="hson">Réécouter</button><button class="b v" data-a="hsuivante">${S.i + 1 < S.bout ? 'Note suivante' : 'Fini, la suite'}</button></div>
    <div class="carte" style="margin-top:10px"><p style="font-weight:750">Note ${S.i + 1} sur ${S.bout}</p>${colline()}</div>
    <div class="carte">${S.ecoute && e.actif ? `<p style="font-weight:750" role="status" id="h-dit">${S.faux || 'Je t’écoute. J’avance quand c’est juste.'}</p>${S.etape === 3 && e.type === 'micro' ? '<p class="petit doux" style="margin-top:4px">Au micro, je vérifie la note, pas chaque main.</p>' : ''}<button class="b c" style="margin-top:10px" data-a="hsourd">Ne plus m’écouter</button>` : `<h3>L’appli peut écouter ton piano</h3>${e.erreur && S.ecoute ? `<p role="alert" style="margin-top:4px">${e.erreur}</p>` : '<p style="margin-top:4px">Elle avance toute seule quand tu joues la bonne note.</p>'}<div class="deux"><button class="b" data-a="hecoute" data-v="micro">Avec le micro</button><button class="b c" data-a="hecoute" data-v="midi">Avec le câble</button></div>`}</div>`;
  }
  const trois = () => [0, 1, 2].map(k => `<div class="h-marche" style="margin-left:${22 * k}px"><b style="background:${[VIOLET, VERT, ORANGE][k]}">${X.nom(L[k].n[0].p)}</b><span>${L[k].n.slice(1, 5).map(x => X.nom(x.p)).join(' ')}…</span></div>`).join('');
  function vueSuite() {
    return `${tete()}<h1 style="font-size:33px">${vite() ? 'Plus vite, mais propre' : 'Retiens le dessin'}</h1><p style="margin-top:6px;font-weight:650" id="h-mesure">${mesure()}</p><div class="carte" style="margin-top:10px" id="h-main">${dessin(mains())}</div><div class="carte" id="h-col">${colline()}</div>
    ${vite() ? echelle() : `<div class="carte"><h3>Puis le dessin avance</h3><p style="margin-top:4px">Tu refais la même chose, une touche plus haut.</p>${trois()}</div>`}
    <p style="margin:14px 0 6px;font-weight:650">Jouer</p><div class="seg" role="group" aria-label="Longueur">${[[1, 'Un dessin'], [3, 'Trois'], [99, 'Tout']].map(([v, t]) => `<button data-a="hetendue" data-v="${v}" aria-pressed="${S.etendue === v}">${t}</button>`).join('')}</div>
    <label class="choix" style="margin-top:8px"><input type="checkbox" data-c="hclic" id="h-clic"${S.clic ? ' checked' : ''}><span>Avec le clic du métronome</span></label>
    <button class="b c large" data-a="hnotes">Revoir une note à la fois</button>${barre()}`;
  }
  const mesure = () => S.joue ? `Dessin ${S.a + 1}, ${L[S.a].sens === 'm' ? 'on monte' : 'on descend'}` : vite() ? '4 notes par clic. 3 fois propre, tu montes d’une marche.' : 'Écoute, puis joue en même temps. Une note par clic.';
  const echelle = () => { const x = suivi(S.n); return `<div class="carte"><div class="h-esc">${X.MARCHES.map((v, i) => `<span class="${v === x.v ? 'ici' : v < x.v ? 'ok' : ''}" style="height:${44 + i * 12}px">${v}</span>`).join('')}</div><p style="margin-top:10px;font-weight:750">Tu es à ${x.v}. Bien joué ${x.b} fois sur 3.</p><p style="margin-top:4px">${x.v < 60 ? 'À 60, l’exercice est acquis.' : 'Acquis. Le but de Hanon est 108, sans te presser.'}</p><button class="b c" style="margin-top:10px" data-a="hmarche"${x.v === X.MARCHES[0] ? ' disabled' : ''}>Descendre d’une marche</button></div>`; };
  const barre = () => `<div class="x-place"></div><div class="x-lecteur"><div class="m-tete2"><p><b>Hanon nº ${S.n}</b><span id="h-tour">${tour()}</span></p><button data-a="hvite" data-v="-4" aria-label="Plus lent">−</button><p class="m-val"><b id="h-bpm">${S.bpm}</b><span>vitesse</span></p><button data-a="hvite" data-v="4" aria-label="Plus vite">+</button></div><div class="m-bt"><button class="b v" data-a="hjouer">${S.joue ? 'Arrêter' : 'Écouter'}</button><button data-a="hboucle" aria-pressed="${S.boucle}">En boucle</button><button data-a="hbien" class="x-ok">${vite() ? 'Bien joué' : 'Je sais'}<small>${vite() ? `${suivi(S.n).b} sur 3` : 'étape finie'}</small></button></div></div>`;
  const tour = () => S.joue ? `Tour ${S.tour + 1}` : `Main${mains() === 'DG' ? 's : les deux' : ` ${NOM[mains()]}`}`;
  function vue() { if (S.quoi) return vueQuoi(); if (!S.n) return vueListe(); return S.mode === 'poser' ? vuePoser() : S.mode === 'note' ? vueNote() : vueSuite(); }

  /* Jouer */
  const son = () => { const x = notes()[S.i], q = mains(); Metro.audio(); if (q !== 'G') Metro.note(X.midi(x.p), 0, 1.4, .26); if (q !== 'D') Metro.note(X.midi(x.p - 7), 0, 1.4, .24); };
  function parler() { if (!S.voix || S.mode !== 'note' || !window.speechSynthesis) return; const x = notes()[S.i], q = mains(), t = q === 'DG' ? `gauche ${x.G}, droite ${x.D}` : `doigt ${x[q]}, ${X.nom(x.p)}`; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; speechSynthesis.speak(u); }
  function stop() { if (S.joue) Jeu.arreter(); }
  function jouer() {
    if (S.joue) return stop(); sourd(); silence(); const l = L.slice(0, S.etendue), part = X.partition(l, mains(), vite() ? 4 : 1, S.clic);
    Jeu.lancer(part, S.bpm, (k, t) => { Object.assign(S, { a: part.pas[k].a, i: part.pas[k].b, tour: t }); if ($('#h-main')) { $('#h-main').innerHTML = dessin(mains()); $('#h-col').innerHTML = colline(); $('#h-mesure').textContent = mesure(); $('#h-tour').textContent = tour(); } }, () => { S.joue = false; S.a = S.i = 0; eveil(false); if (ici()) dessiner(); }, { boucle: S.boucle });
    S.joue = true; S.tour = 0; eveil(true); dessiner();
  }
  const relancer = () => { if (S.joue) { stop(); jouer(); } else dessiner(); };

  /* Écouter le piano : on avance quand la note attendue sonne. */
  function entendre(l) {
    if (!S.ecoute || !ici() || S.mode !== 'note') return; const x = notes()[S.i], pc = X.midi(x.p) % 12, midi = Ecoute.etat.type === 'midi';
    if (S.attend) { if (midi ? l.length : l[0]?.midi % 12 === S.attend.pc && performance.now() - S.attend.t < 1200) return; S.attend = null; }
    const juste = midi ? l.filter(n => n.midi % 12 === pc).length >= (mains() === 'DG' ? 2 : 1) : l[0]?.midi % 12 === pc; S.vus = juste ? S.vus + 1 : 0; if (S.vus >= (midi ? 1 : 2)) { S.attend = { pc, t: performance.now() }; S.vus = 0; S.faux = 'Juste.'; avancer(false); }
  }
  function sourd() { if (!S.ecoute) return; S.ecoute = E.ecouteDoigts = false; S.attend = null; Ecoute.arreter(); eveil(false); }
  Ecoute.suivre(entendre, () => { if (S.ecoute && ici()) dessiner(); });

  function avancer(sonner = true) {
    if (++S.i < S.bout) { if (sonner) son(); parler(); return dessiner(); } S.i = 0;
    if (S.faibles) { S.faibles = false; sourd(); dire('Bien. On reprend Hanon.'); return dessiner(true); }
    if (S.bout < 8) { S.bout++; dire(`${S.bout} notes maintenant`); return dessiner(true); } S.mode = 'suite'; S.bpm = 60; S.etendue = 3; sourd(); dessiner(true);
  }
  function allerEtape(e) { stop(); sourd(); Object.assign(S, { etape: e, mode: e === 4 ? 'suite' : e === 1 ? 'note' : 'poser', i: 0, a: 0, bout: 8, faibles: false, faux: '', bpm: e === 4 ? suivi(S.n).v : 60, etendue: e === 4 ? 99 : 3 }); dessiner(true); }
  function ouvrir(n) { S.n = n; S.quoi = false; L = X.mesures(n); E.doigt = n; allerEtape(Math.min(4, suivi(n).e)); }
  function finEtape() { const e = S.etape + 1; noter(S.n, { e: Math.max(suivi(S.n).e, e) }); dire(`Étape finie : ${ETAPES[S.etape].toLowerCase()}`); allerEtape(e); }
  function bien() {
    if (!vite()) return finEtape(); const x = suivi(S.n), b = x.b + 1, k = X.MARCHES.indexOf(x.v); if (b < 3) { noter(S.n, { b }); return dessiner(); }
    const v = X.MARCHES[Math.min(X.MARCHES.length - 1, k + 1)], acquis = x.v >= 60 && x.e < 5; noter(S.n, { b: 0, v, ...(x.v >= 60 ? { e: 5 } : {}) }); S.bpm = v; dire(acquis ? `Hanon nº ${S.n} est acquis. Bravo !` : x.v === 108 ? 'But de Hanon atteint. Bravo !' : `Tu montes à ${v}`); relancer();
  }

  /* C'est dur : chaque problème a son remède. */
  const DUR = [['note', '♪', 'Je me trompe de note', 'On garde 2 notes, puis 3, puis 4…', VIOLET], ['faibles', '5', 'Mes doigts 4 et 5 sont faibles', 'Un petit jeu pour eux, sans vitesse', ORANGE], ['doigt', '1', 'J’oublie quel doigt', S.voix ? '' : 'L’appli dit le numéro à voix haute', VERT], ['vite', '−', 'C’est trop rapide', 'On ralentit de moitié', '#8FD3FF'], ['mal', '!', 'J’ai mal ou je suis crispé', 'On arrête. On reprend demain', '#FFB3D7']];
  const boiteDur = () => { stop(); ouvrirBoite(`<div class="l e" style="flex-wrap:nowrap"><h2 style="margin:0;font-size:24px">Où est-ce que ça bloque ?</h2><button class="b c" data-a="fermer">Fermer</button></div>${DUR.map(([v, s, t, d, c]) => `<button class="ob h-ex" style="background:${c}" data-a="hremede" data-v="${v}"><b class="h-n">${s}</b><span><b class="ob-t" style="font-size:18px">${t}</b><span class="petit">${v === 'doigt' && S.voix ? 'La voix est allumée. Touche pour l’éteindre' : d}</span></span><b aria-hidden="true">›</b></button>`).join('')}`); };
  const REMEDES = {
    note: () => { stop(); if (S.etape === 0 || vite()) S.etape = vite() ? 3 : 1; Object.assign(S, { mode: 'note', bout: 2, i: 0, a: 0, faibles: false }); son(); },
    faibles: () => { stop(); if (S.etape !== 2) S.etape = 1; Object.assign(S, { mode: 'note', bout: 8, i: 0, a: 0, faibles: true }); son(); },
    doigt: () => { S.voix = !S.voix; if (S.voix && S.mode !== 'note') { stop(); if (S.etape === 0) S.etape = 1; if (vite()) S.etape = 3; Object.assign(S, { mode: 'note', bout: 8, i: 0, a: 0 }); } parler(); },
    vite: () => { if (S.mode !== 'suite') { dire('Ici, il n’y a pas de vitesse. Prends ton temps.'); return; } S.bpm = Math.max(16, Math.round(S.bpm / 2)); dire(`Vitesse ${S.bpm}`); },
    mal: () => { sourd(); Object.assign(S, { n: 0 }); E.doigt = 0; dire('Secoue les mains et repose-toi. Si la douleur revient, montre-la à un soignant.'); }
  };

  const ici = () => E.vue === 'jour' && E.page === 'doigts';
  const actions = {
    hliste: () => { stop(); sourd(); S.n = 0; S.quoi = false; E.doigt = 0; dessiner(true); }, houvrir: v => { if (!D.doigts()[0]) { S.quoi = true; S.voulu = +v; return dessiner(true); } ouvrir(+v); }, hquoi: () => { S.quoi = true; S.voulu = 0; dessiner(true); },
    hcompris: () => { D.noterDoigt(0, { e: 1, v: 20, b: 0, vu: D.jour() }); S.quoi = false; if (S.voulu) ouvrir(S.voulu); else dessiner(true); }, hetape: v => allerEtape(+v), hpose: () => { if (S.etape === 0) return finEtape(); S.mode = 'note'; S.i = 0; dessiner(true); son(); parler(); },
    hsuivante: () => { S.faux = ''; avancer(); }, hson: () => { son(); parler(); }, hnotes: () => { stop(); if (vite()) S.etape = 3; Object.assign(S, { mode: 'note', bout: 8, i: 0, a: 0 }); dessiner(true); }, hjouer: jouer, hboucle: () => { S.boucle = !S.boucle; relancer(); }, hetendue: v => { S.etendue = +v; relancer(); },
    hvite: v => { S.bpm = Math.min(132, Math.max(16, S.bpm + +v)); Jeu.vitesse(S.bpm); $('#h-bpm').textContent = S.bpm; }, hbien: bien, hmarche: () => { const x = suivi(S.n), v = X.MARCHES[Math.max(0, X.MARCHES.indexOf(x.v) - 1)]; noter(S.n, { v, b: 0 }); S.bpm = v; relancer(); },
    hecoute: async v => { silence(); S.ecoute = E.ecouteDoigts = true; S.vus = 0; S.faux = ''; Metro.audio(); const oui = await (v === 'midi' ? Ecoute.midi() : Ecoute.micro()); if (!ici()) return sourd(); eveil(!!oui); dessiner(); }, hsourd: () => { sourd(); dessiner(); }, hdur: boiteDur, hremede: v => { $('#boite').close(); REMEDES[v](); dessiner(true); }
  };
  const change = t => { if (t.dataset.c !== 'hclic') return false; S.clic = t.checked; relancer(); return true; };
  // Écran quitté : la musique et le micro s'arrêtent.
  const apres = () => { if (!ici()) { stop(); sourd(); S.n = 0; S.quoi = false; } };
  const lireSuite = x => { const n = +x; if (n >= 1 && n <= X.NOMBRE && Number.isInteger(n) && D.doigts()[0]) { if (S.n !== n) { S.n = n; S.quoi = false; L = X.mesures(n); E.doigt = n; Object.assign(S, { etape: Math.min(4, suivi(n).e) }); const e = S.etape; Object.assign(S, { mode: e === 4 ? 'suite' : e === 1 ? 'note' : 'poser', i: 0, a: 0, bout: 8, faibles: false, bpm: e === 4 ? suivi(n).v : 60, etendue: e === 4 ? 99 : 3 }); } } else { stop(); sourd(); S.n = 0; S.quoi = false; E.doigt = 0; } };
  const resume = () => { const l = Object.entries(D.doigts()).filter(([k]) => +k), a = l.filter(([, x]) => x.e >= 5).length; return a ? `${a} Hanon acquis sur ${X.NOMBRE}` : l.length ? 'Continue ton Hanon' : 'Hanon, pas à pas'; };
  return { vue, actions, change, apres, lireSuite, resume, joue: () => S.joue, cacher: () => { stop(); if (S.ecoute) { sourd(); if (ici()) dessiner(); } } };
};
