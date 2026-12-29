// Écran « Les touches » d'une partie de vidéo : reconnaître, écouter, changer de gamme, corriger. Voir touches.js.
const EcransTouches = o => {
  const { M, h, $, seg, options, dire, ouvrirBoite, silence, eveil, maj, film, partie, ecrirePartie, capter, lecteur } = o, X = Touches;
  const S = { ouvert: false, part: -1, vers: -1, mains: 'DG', vit: 100, boucle: true, joue: false, tour: 0, pas: null, g: 0, seul: -1, jeton: {}, edit: null };
  const LIM = 90, GAUCHE = '#FFCB96', DROITE = '#DCC2FF', DIESES = ['Do', 'Do♯', 'Ré', 'Ré♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'], BEMOLS = ['Do', 'Ré♭', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
  const donnees = () => partie()?.touches, mod = x => ((x % 12) + 12) % 12;

  /* Le moteur pèse 2 Mo : il est chargé la première fois, puis gardé hors ligne par sw.js. */
  let moteur = null; const script = u => new Promise((ok, non) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { s.remove(); non(new Error('moteur')); }; document.head.append(s); });
  const charger = () => moteur ??= (async () => {
    if (!window.tf) await script('notes/tf.js'); if (!window.MODELE_NOTES) await script('notes/modele.js'); const { t, s, b } = window.MODELE_NOTES, w = Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer; try { await tf.setBackend('webgl'); } catch { await tf.setBackend('cpu'); } await tf.ready();
    const m = await tf.loadGraphModel({ load: async () => ({ modelTopology: t, weightSpecs: s, weightData: w }) });
    return async son => { const x = tf.tensor(son, [1, son.length, 1]), [f, q] = m.execute(x, ['Identity_1', 'Identity_2']), r = { f: await f.data(), o: await q.data() }; tf.dispose([x, f, q]); await new Promise(ok => setTimeout(ok)); return r; };
  })().catch(e => { moteur = null; throw e; });

  const avance = (t, part) => { S.dit = t; S.part = part; const e = $('#n-avance'); if (e) { e.textContent = t; $('#n-jauge').style.width = Math.round(100 * part) + '%'; } };
  async function reconnaitre() {
    const p = partie(), moi = S.jeton = {}, ici = () => S.jeton === moi; if (p.b - p.a > LIM) return dire(`Cette partie dure plus de ${LIM} secondes. Coupe-la en deux, puis réessaie.`); stop(); silence(); avance('Je prépare l’oreille…', 0); maj();
    try {
      const modele = await charger(); if (!ici()) return; const c = await capter(p, x => { if (ici()) avance('J’écoute la partie…', .5 * x); return ici(); }); if (!ici()) return; if (!c) { S.part = -1; return maj(); }
      const F = await X.images(c.son, modele, x => { if (ici()) avance('Je cherche les touches…', .5 + .45 * x); return ici(); }); if (!F || !ici()) return;
      const l = X.enNotes(X.notes(F), c.debut).filter(x => x[0] >= p.a - .1 && x[0] < p.b); S.part = -1; if (l.length < 3) { maj(); return dire('Je n’entends pas de piano ici. Monte le son, ou essaie une autre partie.'); }
      const demi = Float32Array.from({ length: c.son.length >> 1 }, (_, i) => (c.son[2 * i] + c.son[2 * i + 1]) / 2), ac = Analyse.accords(await Analyse.fichier(demi, Analyse.FREQ)).map(x => [x.a + c.debut, x.b + c.debut, x.pc, x.m ? 1 : 0]);
      if (!ici()) return; ecrirePartie({ touches: X.propre({ ...X.gamme(l), l, ac, su: [] }) }); S.vers = -1; S.g = 0; S.pas = null; maj(); dire(`${l.length} touches trouvées`);
    } catch (e) { if (!ici()) return; S.part = -1; maj(); dire(e?.message === 'moteur' ? 'Il faut internet la première fois, pour charger l’outil d’écoute.' : 'Le son de cette vidéo ne se lit pas.'); }
  }
  const annuler = () => { S.jeton = {}; S.part = -1; o.annulerCapture(); };

  /* Noms : bémols ou dièses selon la gamme jouée. */
  const vers = () => S.vers < 0 ? donnees().k : S.vers, dec = () => X.decalage(donnees().k, vers());
  const majeur = (k, m) => mod(k + (m ? 3 : 0)); // Gamme mineure : mêmes touches que sa gamme majeure, 3 touches plus haut.
  function noms(k, m) { const ton = M.TONS.find(t => t.pc === majeur(k, m)), r = [...(ton.a < 0 || /bémol/.test(ton.armure) ? BEMOLS : DIESES)]; for (const n of M.gamme(ton, 'majeure')) r[n.midi % 12] = n.nom; return r; }
  const nomGamme = (k, m) => `${noms(k, m)[k]} ${m ? 'mineur' : 'majeur'}`;
  const nomAccord = (q, d, N) => q.pc < 0 ? 'Notes' : N[mod(q.pc + d)] + (q.m ? 'm' : '');

  /* Dessins */
  function clavier(allume, bas, haut, clic = '') {
    bas -= bas % 12; haut += 11 - haut % 12; while (haut - bas < 23) haut + 12 <= 107 ? haut += 12 : bas -= 12; const bl = [], noir = m => [1, 3, 6, 8, 10].includes(m % 12); for (let m = bas; m <= haut; m++) if (!noir(m)) bl.push(m);
    const w = 350 / bl.length, N = noms(vers(), donnees().m), a = m => clic ? ` data-a="${clic}" data-v="${m}" role="button" aria-label="${N[m % 12]}" style="cursor:pointer"` : ''; let s = '', n = '';
    bl.forEach((m, i) => { const c = allume.get(m); s += `<rect${a(m)} x="${i * w}" width="${w}" height="124" rx="4" fill="${c || '#fff'}" stroke="#141216" stroke-width="2"/>${c ? `<text x="${(i + .5) * w}" y="112" font-size="${Math.min(14, w * .56)}" font-weight="900" text-anchor="middle" fill="#141216" pointer-events="none">${N[m % 12]}</text>` : ''}`;
      if (m < haut && noir(m + 1)) { const k = m + 1, d = allume.get(k); n += `<rect${a(k)} x="${(i + 1) * w - w * .34}" width="${w * .68}" height="76" rx="3" fill="${d || '#141216'}" stroke="#141216" stroke-width="2"/>${d ? `<text x="${(i + 1) * w}" y="66" font-size="${Math.min(12, w * .46)}" font-weight="900" text-anchor="middle" fill="#141216" pointer-events="none">${N[k % 12]}</text>` : ''}`; } });
    return `<svg class="h-dessin" viewBox="-1 -1 352 126" role="${clic ? 'group' : 'img'}" aria-label="${[...allume.keys()].map(m => N[m % 12]).join(', ') || 'Clavier'}">${s}${n}</svg>`;
  }
  // Un clavier, ou un par main quand les touches sont trop loin.
  function claviers(l, joues) {
    const T = donnees(), d = dec(), tout = l.map(x => x[2] + d), m = new Map(joues.map(x => [x[2] + d, x[2] < T.sep ? GAUCHE : DROITE])); if (!tout.length) return ''; const min = Math.min(...tout), max = Math.max(...tout), rang = x => Math.floor(x / 12);
    if (rang(max) - rang(min) < 2) return clavier(m, min, max); const G = tout.filter(x => x - d < T.sep), D = tout.filter(x => x - d >= T.sep); if (!G.length || !D.length) return clavier(m, min, max);
    const un = (t, L, c) => { const a = Math.min(...L), b = Math.max(...L), dans = new Map([...m].filter(([, v]) => v === c)); return `<p class="petit" style="font-weight:750;margin-top:8px">${t}</p>${clavier(dans, a, b)}`; }; return un('Main droite', D, DROITE) + un('Main gauche', G, GAUCHE);
  }
  function rouleau(l) {
    const T = donnees(), p = partie(), m = l.map(x => x[2]), bas = Math.min(...m), haut = Math.max(...m), k = 346 / (p.b - p.a), e = 150 / (haut - bas + 1); return `<svg class="h-dessin" viewBox="0 0 346 166" role="img" aria-label="Toutes les notes de la partie">${l.map(x => `<rect x="${(x[0] - p.a) * k}" y="${(haut - x[2]) * e + 4}" width="${Math.max(4, Math.min(x[1], p.b - x[0]) * k - 1)}" height="${Math.max(6, Math.min(12, e))}" rx="3" fill="${x[2] < T.sep ? GAUCHE : DROITE}" stroke="#141216"/>`).join('')}<path id="n-curseur" d="M0 0V166" stroke="#141216" stroke-width="3"/></svg>`;
  }
  const puces = (q, N, d, joues = [], clic = '') => { const c = X.coups(q.l); return `<div class="n-puces">${c.map(l => { const t = l.map(x => N[mod(x[2] + d)]).filter((x, i, a) => a.indexOf(x) === i).join(' '), on = l.some(x => joues.includes(x)), doute = l.some(x => !x[3]); return clic ? l.map(x => `<button data-a="${clic}" data-v="${donnees().l.indexOf(x)}" class="${x[3] ? '' : 'q'}">${N[mod(x[2] + d)]}${x[3] ? '' : ' ?'}</button>`).join('') : `<span class="${on ? 'on' : ''}${doute ? ' q' : ''}">${t}</span>`; }).join('')}</div>`; };

  /* Vue */
  const groupes = () => { const T = donnees(), p = partie(); return X.groupes(T.l, T.ac, p.a, p.b); };
  const onglets = () => seg('nvue', [['0', 'La vidéo'], ['1', 'Les touches']], S.ouvert ? '1' : '0', 'Que veux-tu voir ?');
  function vue() {
    if (S.part >= 0) return `<div class="carte" style="margin-top:12px"><h3 role="status" id="n-avance">${h(S.dit || '')}</h3><div style="display:flex;margin-top:12px"><span class="jg" style="--j:var(--noir)"><i id="n-jauge" style="width:${Math.round(100 * S.part)}%"></i></span></div><button class="b c" style="margin-top:14px" data-a="nannuler">Arrêter</button></div>`;
    const T = donnees(), v = film(); if (!T) return `<div class="carte" style="margin-top:12px"><h3>Quelles touches sont jouées ici ?</h3><p style="margin-top:4px">L’appli écoute cette partie, puis te montre les accords, les notes et la gamme.</p><button class="b v large" data-a="nchercher"${lecteur() ? '' : ' disabled'}>Reconnaître les touches</button></div><div class="carte"><p>${v.yt ? 'YouTube ne donne pas le son à l’appli. La vidéo joue à voix haute et le micro l’écoute. Mets le volume fort, dans une pièce calme, sans écouteurs.' : 'L’appli lit le son du fichier directement. Rien ne sort de ton appareil.'}</p><p style="margin-top:8px">Un piano seul donne le meilleur résultat. Une voix ou une batterie ajoute des erreurs.</p></div>`;
    const G = groupes(); if (!G.length) return '<div class="carte" style="margin-top:12px"><p>Les bords de cette partie ont changé. Cherche les touches encore une fois.</p><button class="b v large" data-a="nchercher">Reconnaître les touches</button></div>';
    const l = G.flatMap(q => q.l), d = dec(), N = noms(vers(), T.m), N0 = noms(T.k, T.m), doutes = l.filter(x => !x[3]).length; S.g = Math.min(S.g, G.length - 1);
    return `<div class="ob" style="background:#fff;margin-top:12px"><p class="petit">${d ? `La vidéo est en ${nomGamme(T.k, T.m)}. Tu joues en` : 'Gamme trouvée'}</p><b class="ob-t" style="font-size:28px">${nomGamme(vers(), T.m)}</b><p>${gammeEcrite(vers(), T.m, N)}</p></div>
    <div class="carte" id="n-jeu" style="margin-top:10px">${jeu(G, l, N, d)}</div><div class="carte"><h3>Toute la partie</h3>${rouleau(l)}<p class="petit">Orange : main gauche. Violet : main droite.</p></div>
    <div style="margin-top:10px">${seg('nmains', [['G', 'Gauche'], ['D', 'Droite'], ['DG', 'Les deux']], S.mains, 'Main à écouter')}</div>
    <h2>Dans quelle gamme ?</h2><p>${T.su.length} sur 12 sues</p><div class="n-gammes">${M.TONS.map(t => { const k = mod(t.pc - (T.m ? 3 : 0)), su = T.su.includes(k); return `<button data-a="ngamme" data-v="${k}" aria-pressed="${k === vers()}" class="${su ? 'su' : ''}"><b>${noms(k, T.m)[k]}</b><small>${su ? '✓ Sue' : k === T.k ? 'La vidéo' : ''}</small></button>`; }).join('')}</div><button class="b c large" data-a="nhasard">Une gamme au hasard</button>
    ${d ? `<div class="carte" style="margin-top:12px"><h3>Le même dessin, ${Math.abs(d)} touche${Math.abs(d) > 1 ? 's' : ''} plus ${d > 0 ? 'haut' : 'bas'}</h3><p class="petit doux">Compte les touches blanches et noires.</p><p style="font-weight:750;margin-top:10px">En ${N0[T.k]}, comme la vidéo</p>${puces(G[0], N0, 0)}<p style="font-weight:750;margin-top:10px">En ${N[vers()]}</p>${puces(G[0], N, d)}</div>` : ''}
    <h2>Accord par accord</h2>${G.map((q, i) => `<button class="ob n-acc" data-a="nseul" data-v="${i}" aria-label="Écouter ${nomAccord(q, d, N)}"><span class="l e" style="flex-wrap:nowrap"><b class="ob-t" style="font-size:24px">${nomAccord(q, d, N)}</b><span class="n-type">${q.type}</span></span>${puces(q, N, d)}</button>`).join('')}
    ${doutes ? `<p style="margin-top:12px;font-weight:650">En pointillé : ${doutes} note${doutes > 1 ? 's' : ''} dont je ne suis pas sûre.</p>` : ''}<button class="b c large" data-a="ncorriger">Corriger</button><button class="b c large" data-a="nchercher">Écouter encore la vidéo</button>${barre(N)}`;
  }
  const gammeEcrite = (k, m, N) => (m ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(x => N[mod(k + x)]).join(' ');
  const jeu = (G, l, N, d) => { const q = G[S.g], j = S.pas ? S.pas.l : [], tient = S.pas ? S.pas.tient : []; return `<div class="l e" style="flex-wrap:nowrap"><h3 style="font-size:28px">${nomAccord(q, d, N)}</h3><span class="n-type">${q.type}</span></div>${claviers(l, S.pas ? [...j, ...tient] : q.l)}${puces(q, N, d, j)}`; };
  const barre = N => `<div class="x-place"></div><div class="x-lecteur"><div class="m-tete2"><p><b>En ${N[vers()]}</b><span id="n-tour">${tour()}</span></p><button data-a="nvite" data-v="-10" aria-label="Plus lent">−</button><p class="m-val"><b id="n-vit">${S.vit} %</b><span>vitesse</span></p><button data-a="nvite" data-v="10" aria-label="Plus vite">+</button></div><div class="m-bt"><button class="b v" data-a="njouer">${S.joue ? 'Arrêter' : 'Écouter'}</button><button data-a="nboucle" aria-pressed="${S.boucle}">En boucle</button><button data-a="nsu" class="x-ok">${donnees().su.includes(vers()) ? 'À revoir' : 'Je sais'}<small>en ${N[vers()]}</small></button></div></div>`;
  const tour = () => S.joue ? S.seul >= 0 ? 'Un seul accord' : `Tour ${S.tour + 1}` : 'Piano de l’appli';

  /* Jouer */
  function stop() { if (S.joue) Jeu.arreter(); }
  function jouer(seul = -1) {
    stop(); silence(); lecteur()?.pause(); const p = partie(), T = donnees(), G = groupes(), q = G[seul], gr = q ? G.map((x, i) => i === seul ? x : { ...x, l: [] }) : G, d = dec(), l = G.flatMap(x => x.l), N = noms(vers(), T.m), a = q ? Math.max(p.a, q.a) : p.a, b = q ? q.b : p.b, part = X.partition(gr, a, b, { mains: S.mains, sep: T.sep, dec: d });
    if (!part.ev.length) return dire('Cette main ne joue pas ici.'); if (q) S.g = seul;
    Jeu.lancer(part, .6 * S.vit, (k, t) => { S.pas = part.pas[k]; S.g = S.pas.g; S.tour = t; const z = $('#n-jeu'); if (!z) return; z.innerHTML = jeu(G, l, N, d); $('#n-tour').textContent = tour(); $('#n-curseur').setAttribute('transform', `translate(${(a - p.a + S.pas.t) * 346 / (p.b - p.a)} 0)`); }, () => { S.joue = false; S.pas = null; S.seul = -1; eveil(false); maj(); }, { boucle: S.boucle && !q });
    Object.assign(S, { joue: true, seul, tour: 0 }); eveil(true); maj();
  }
  const relancer = () => { if (S.joue) jouer(S.seul); else maj(); };
  const choisirGamme = k => { S.vers = k; relancer(); };

  /* Corriger : toujours dans la gamme de la vidéo. */
  const changerTouches = f => { const T = JSON.parse(JSON.stringify(donnees())); f(T); ecrirePartie({ touches: X.propre(T) || undefined }); };
  const tete = (t, r) => `<div class="l e" style="flex-wrap:nowrap;align-items:flex-start"><h2 style="margin:6px 0 0;font-size:24px">${t}</h2><button class="b c" data-a="${r ? 'ncorriger' : 'fermer'}">${r ? 'Retour' : 'Fermer'}</button></div>`;
  function boiteCorriger() {
    stop(); S.vers = -1; if (!donnees()) return $('#boite').close(); const T = donnees(), N = noms(T.k, T.m); ouvrirBoite(`${tete('Corriger')}<p>Touche une note fausse. En pointillé : je ne suis pas sûre.</p>${groupes().map(q => `<div class="ob" style="background:var(--clair)"><b class="ob-t">${nomAccord(q, 0, N)}</b>${puces(q, N, 0, [], 'nnote')}</div>`).join('')}
    <label class="champ">La gamme de la vidéo<select id="n-gamme">${options(M.TONS.flatMap(t => [[`${t.pc}@0`, nomGamme(t.pc, 0)], [`${mod(t.pc - 3)}@1`, nomGamme(mod(t.pc - 3), 1)]]), `${T.k}@${T.m}`)}</select></label>
    <div class="v-regle"><p>La main droite commence à<br><b>${N[T.sep % 12]}</b></p><button data-a="nsep" data-v="-1" aria-label="Une touche plus bas">−</button><button data-a="nsep" data-v="1" aria-label="Une touche plus haut">+</button></div><button class="b v large" data-a="fermer">Terminé</button>`); maj();
  }
  function boiteEncore() { stop(); ouvrirBoite(`${tete('Écouter encore ?')}<p>Les notes seront cherchées de nouveau. Tes corrections et tes gammes sues dans cette partie seront effacées.</p><button class="b v large" data-a="nchercher" data-v="oui">Écouter encore</button><button class="b c large" data-a="fermer">Garder mes touches</button>`); }
  function boiteNote() {
    const T = donnees(), N = noms(T.k, T.m), { m } = S.edit; ouvrirBoite(`${tete(S.edit.i < 0 ? 'Quelle note ajouter ?' : 'Quelle est cette note ?', true)}<p>Écoute la vidéo, puis touche la bonne touche.</p>${clavier(new Map([[m, GAUCHE]]), Math.max(24, m - 7), Math.min(107, m + 7), 'nchoix')}<div class="deux"><button class="b c" data-a="nvideo"${lecteur() ? '' : ' disabled'}>La vidéo</button><button class="b c" data-a="nson">Cette note</button></div>
    ${S.edit.i < 0 ? '' : '<div class="deux"><button class="b c" data-a="nenlever">Enlever</button><button class="b c" data-a="najouter">Ajouter une autre</button></div>'}<button class="b v large" data-a="nvalider">C’est ${N[m % 12]}</button>`);
  }
  const son = m => { Metro.audio(); Metro.note(m, 0, 1.4, .28); };
  const actions = {
    nvue: v => { S.ouvert = v === '1'; if (S.ouvert) lecteur()?.pause(); else { stop(); annuler(); } maj(); }, nchercher: v => donnees() && v !== 'oui' ? boiteEncore() : ($('#boite').close(), reconnaitre()), nannuler: () => { annuler(); maj(); }, njouer: () => { if (S.joue) stop(); else jouer(); }, nseul: v => jouer(+v), nboucle: () => { S.boucle = !S.boucle; relancer(); }, nmains: v => { S.mains = v; relancer(); },
    nvite: v => { S.vit = Math.min(150, Math.max(20, S.vit + +v)); Jeu.vitesse(.6 * S.vit); $('#n-vit').textContent = S.vit + ' %'; }, ngamme: v => choisirGamme(+v), nhasard: () => { const T = donnees(), l = Array.from({ length: 12 }, (_, k) => k).filter(k => k !== vers()), r = l.filter(k => !T.su.includes(k)), c = r.length ? r : l; choisirGamme(c[Math.floor(Math.random() * c.length)]); dire(`Joue en ${nomGamme(S.vers, T.m)}`); },
    nsu: () => { const k = vers(), T = donnees(), su = T.su.includes(k); changerTouches(t => { t.su = su ? t.su.filter(x => x !== k) : [...t.su, k]; }); maj(); if (!su) dire(T.su.length === 11 ? 'Tu sais cette partie dans les 12 gammes. Bravo !' : `Sue en ${nomGamme(k, T.m)}. Choisis la suivante.`); },
    ncorriger: boiteCorriger, nnote: v => { const x = donnees().l[v]; S.edit = { i: +v, m: x[2], t: x[0], d: x[1] }; boiteNote(); son(x[2]); }, nchoix: v => { S.edit.m = +v; son(+v); boiteNote(); }, nson: () => son(S.edit.m), najouter: () => { S.edit = { ...S.edit, i: -1 }; boiteNote(); }, nenlever: () => { changerTouches(t => t.l.splice(S.edit.i, 1)); boiteCorriger(); },
    nvalider: () => { const { i, m, t, d } = S.edit; changerTouches(T => { if (i < 0) T.l.push([t, d, m, 1]); else T.l[i] = [t, d, m, 1]; }); boiteCorriger(); }, nsep: v => { changerTouches(t => { t.sep = Math.min(84, Math.max(36, t.sep + +v)); }); boiteCorriger(); },
    nvideo: () => { const L = lecteur(); if (!L) return; o.extrait(Math.max(0, S.edit.t - .3), 2); }
  };
  const change = t => { if (t.id !== 'n-gamme') return false; const [k, m] = t.value.split('@').map(Number); changerTouches(T => { T.k = k; T.m = m; T.su = []; }); boiteCorriger(); return true; };
  return { onglets, vue, actions, change, stop, ouvert: () => S.ouvert, quitter: () => { stop(); if (S.part >= 0) annuler(); S.vers = -1; S.g = 0; S.pas = null; }, fermer: () => { S.ouvert = false; } };
};
