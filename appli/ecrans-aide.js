// Ne pas se perdre : accueil, recherche, mots expliqués, passages difficiles, mode simple.
const EcransAide = o => {
  const { D, E, W, h, $, dessiner, ouvrirBoite, aller, films } = o, X = Explications, S = { q: '', pile: [], tout: '' };
  const sansAccent = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/♯/g, '#').replace(/♭/g, 'b').toLowerCase();
  const carte = (signe, t, d, fond, a, v = '') => `<button class="a-carte" style="background:${fond}" data-a="${a}" data-v="${h(v)}"><b class="a-signe" aria-hidden="true">${signe}</b><span><b>${t}</b><small>${d}</small></span><b aria-hidden="true">›</b></button>`;

  /* Où l'élève s'est arrêté : gardé sur cet appareil. */
  function retenir() { if (E.vue !== 'chants' || !['atelier', 'films', 'video', 'passages', 'idees'].includes(W.sous)) return; const c = D.lire(E.ouvert), p = W.sous === 'video' && films().partieOuverte(); if (c && !c.supprime) try { localStorage.setItem('touche-reprise', JSON.stringify({ a: location.hash, id: E.ouvert, t: c.titre + (p ? ' : ' + p : '') })); } catch { /* mémoire pleine */ } }
  function reprise() { try { const r = JSON.parse(localStorage.getItem('touche-reprise')), c = r && D.lire(r.id); return c && !c.supprime && /^#chants\/[a-z]+\/(chant|video)-[a-z0-9]+(\/[\w.]+)?$/.test(r.a) ? r : null; } catch { return null; } }

  function difficiles() { return [...films().difficiles(), ...D.chants().flatMap(c => c.parties.map((p, i) => p.d ? { t: p.n, d: c.titre, a: 'apassage', v: `${i}@${c.id}` } : null).filter(Boolean))]; }
  function vue() {
    if (E.page) return { difficiles: vueDifficiles, jouer: vueJouer, mots: vueMots }[E.page]();
    const r = reprise(), n = difficiles().length, fait = D.auJournal(D.jour()).fait.length, revoir = D.aRevoir(D.jour()).length;
    return `<h1>Que veux-tu faire ?</h1><input id="a-cherche" type="search" placeholder="Chercher : un chant, un accord, un mot" aria-label="Chercher dans l’appli" autocomplete="off" value="${h(S.q)}" style="margin-top:14px;min-height:52px"><div id="a-resultats" role="status">${resultats()}</div>
    ${r ? `<div class="carte" style="background:var(--citron);margin-top:12px"><b>Reprendre où tu étais</b><p style="font-size:20px;font-weight:850;line-height:1.2;margin-top:3px;overflow-wrap:anywhere">${h(r.t)}</p><button class="b large" data-a="areprendre">Continuer</button></div>` : ''}${o.objectifs().bientot()}
    ${carte('1', 'Ma séance du jour', fait ? `${fait} étape${fait > 1 ? 's' : ''} faite${fait > 1 ? 's' : ''} aujourd’hui` : 'L’appli choisit, tu suis', '#fff', 'apage', 'seance')}${carte('5', 'Mes doigts', o.doigts().resume(), 'var(--citron)', 'apage', 'doigts')}${carte('♪', 'Apprendre un chant', revoir ? `${revoir} à revoir aujourd’hui` : 'Accords, vidéo, idées, paroles', 'var(--violet)', 'vue', 'chants')}${carte('★', 'Mes passages difficiles', n ? `${n} à travailler` : 'Marque-les en travaillant', 'var(--rose)', 'apage', 'difficiles')}${carte('♫', 'Jouer et écouter', 'Rythme, oreille, suites d’accords', 'var(--orange)', 'apage', 'jouer')}${carte('?', 'Comprendre un mot', 'Sus4, trille, tierce, degré…', '#8FD3FF', 'apage', 'mots')}
    <div class="a-simple"><label class="choix"><input type="checkbox" data-c="simple" id="a-simple"${D.reglages().simple ? ' checked' : ''}><span><b>Mode simple</b></span></label><p>Il cache les réglages avancés. Un bouton en bas de chaque écran les montre. Rien n’est supprimé.</p></div>`;
  }
  const retour = '<button class="b c" data-a="apage" data-v="">Accueil</button>';
  function vueDifficiles() { const l = difficiles(); return `${retour}<h1 style="margin-top:14px">Mes passages difficiles</h1>${l.length ? l.map(x => carte('★', h(x.t), h(x.d), 'var(--rose)', x.a, x.v)).join('') : '<p style="margin-top:12px">Aucun pour le moment. Pendant une vidéo, touche « C’est difficile ici ». Dans un chant, coche « Passage difficile ».</p>'}`; }
  const vueJouer = () => `${retour}<h1 style="margin-top:14px">Jouer et écouter</h1>${carte('♩', 'Le rythme', 'Le métronome', 'var(--citron)', 'vue', 'metronome')}${carte('♪', 'L’oreille', 'Quel accord entends-tu ?', 'var(--rose)', 'aonglet', 'oreille')}${carte('♫', 'Les suites d’accords', 'Écoute et joue dans tous les tons', 'var(--orange)', 'aonglet', 'accords')}${carte('5', 'Les gammes', 'Dont les gammes de 5 notes', '#8FD3FF', 'aonglet', 'gammes')}${carte('A', 'Les accords', 'Comment les jouer', 'var(--violet)', 'aonglet', 'dico')}<p style="margin-top:14px">L’appli peut aussi t’écouter : ouvre un chant, puis « M’écouter jouer ».</p>`;
  const vueMots = () => `${retour}<h1 style="margin-top:14px">Comprendre un mot</h1><p style="margin-top:6px">Une image simple, puis les vrais mots.</p><h2>Les mots</h2><div class="a-mots">${Object.entries(X.MOTS).sort((a, b) => a[1][0].localeCompare(b[1][0], 'fr')).map(([k, m]) => `<button data-a="aexpliquer" data-v="m:${k}">${m[0]}</button>`).join('')}</div>${Techniques.NIVEAUX.map(([n], k) => `<h2>Techniques, ${n.toLowerCase()}</h2><div class="a-mots">${Techniques.LISTE.filter(x => x.niveau === k).map(x => `<button data-a="aexpliquer" data-v="t:${x.id}">${x.nom}</button>`).join('')}</div>`).join('')}`;

  /* Recherche */
  const ECRANS = [['Métronome, rythme, tempo', 'vue', 'metronome'], ['Ma séance du jour', 'apage', 'seance'], ['Mes doigts, Hanon, exercices, flexibilité', 'apage', 'doigts'], ['Mes chants et mes vidéos', 'vue', 'chants'], ['Minuteur, alarme, chronomètre', 'minuteur', ''], ['Oreille', 'aonglet', 'oreille'], ['Suites d’accords, progressions', 'aonglet', 'accords'], ['Gammes', 'aonglet', 'gammes'], ['Cahier d’exercices', 'aonglet', 'cahier'], ['Cours', 'aonglet', 'cours'], ['Ma sauvegarde, version, mise à jour', 'vue', 'parcours'], ['Mes objectifs, parcours', 'vue', 'parcours'], ['Ajouter un chant depuis un PDF', 'pdfchoisir', ''], ['Ajouter une vidéo à découper', 'vajout', '']];
  function chercher(q) {
    const x = sansAccent(q.trim()); if (x.length < 2) return []; const r = [], va = t => sansAccent(t).split(/[^a-z0-9#]+/).some(m => m.startsWith(x)) || sansAccent(t).includes(x) && x.length > 3, plus = (t, d, a, v) => r.push({ t, d, a, v });
    D.chants().filter(c => va(c.titre)).forEach(c => plus(c.titre, 'Chant', 'ouvrir', c.id)); D.videos().filter(v => va(v.titre)).forEach(v => plus(v.titre, 'Vidéo', 'vouvrir', v.id)); const a = Accords.lire(q.trim()); if (a) plus(q.trim(), 'Accord : comment le jouer', 'voiraccord', q.trim());
    Object.entries(X.MOTS).filter(([, m]) => va(m[0])).forEach(([k, m]) => plus(m[0], 'Mot expliqué', 'aexpliquer', 'm:' + k)); r.push(...o.objectifs().chercher(va)); Techniques.LISTE.filter(t => va(t.nom)).forEach(t => plus(t.nom, 'Technique expliquée', 'aexpliquer', 't:' + t.id)); D.cours().flatMap(l => l.lecons).filter(l => va(l.t)).forEach(l => plus(l.t, 'Cours', 'lecon', l.id)); ECRANS.filter(e => va(e[0])).forEach(e => plus(e[0], 'Écran', e[1], e[2])); return r.slice(0, 14);
  }
  const resultats = () => { const l = chercher(S.q); return S.q.trim().length < 2 ? '' : l.length ? l.map(x => `<button class="act" data-a="${x.a}" data-v="${h(x.v)}"><span><b style="overflow-wrap:anywhere">${h(x.t)}</b></span><span class="petit">${x.d}</span></button>`).join('') : '<p style="margin-top:10px">Rien trouvé. Essaie un mot plus court.</p>'; };

  /* Une explication. v : t:technique, m:mot, ou p:titre|accord d'avant|accord ajouté|accord d'après */
  function lire(v) {
    const [genre, reste] = [v[0], v.slice(2)]; if (genre === 'm') return X.mot(reste); if (genre === 't') { const t = Techniques.lire(reste); return t && { ...X.technique(reste, t.nom), faire: [t.mains, t.dit] }; }
    const [titre, a, s, b] = reste.split('|'), n = y => { const c = Idees.accord(y); return c ? `<b>${h(Idees.propre(y))}</b> : ${c.notes.map(z => h(z.nom)).join(', ')}` : ''; }; const e = X.passage(titre, s ? s.split(' ').map(Idees.propre).join(' ') : titre); return e && { ...e, sous: titre, ordre: s ? [a, ...s.split(' '), b].map(n).filter(Boolean) : null };
  }
  function expliquer(v, garde = false) {
    const x = lire(v); if (!x) return; if (!garde) S.pile = []; S.pile.push(v); const cours = D.cours().flatMap(l => l.lecons).find(l => l.id === x.cours), ici = W.sous === 'passages' && E.vue === 'chants' && 'tp'.includes(S.pile[0][0]);
    ouvrirBoite(`<div class="l e" style="align-items:flex-start;flex-wrap:nowrap"><h2 style="margin:6px 0 0;font-size:26px;overflow-wrap:anywhere">C’est quoi, ${h(x.nom)} ?</h2><button class="b c" data-a="fermer">Fermer</button></div>${S.pile.length > 1 ? '<button class="b c" style="margin-top:8px" data-a="aretour">Retour</button>' : ''}
    <div class="carte" style="background:var(--citron);margin-top:12px"><h3>En une phrase</h3>${o.avecVoix('ex-un', 'la phrase', `<p style="font-size:18px">${h(x.simple)}</p>`)}</div><div class="carte" style="background:#8FD3FF"><h3>Comme à 10 ans</h3>${o.avecVoix('ex-dix', 'l’image', `<p>${h(x.image)}</p>`)}</div>
    ${x.ordre ? `<div class="carte" style="background:var(--clair)"><h3>Fais-le sur ton piano</h3><ol class="regle">${x.ordre.map(y => `<li>${y}</li>`).join('')}</ol></div>` : x.faire ? `<div class="carte" style="background:var(--clair)"><h3>Fais-le sur ton piano</h3><p>${h(x.faire[0])}</p><p style="margin-top:6px">${h(x.faire[1])}</p></div>` : ''}
    <div class="carte" style="background:var(--orange)"><h3>Les vrais mots</h3>${o.avecVoix('ex-vrai', 'les vrais mots', `<p>${x.sous ? `<b>${h(x.sous)}.</b> ` : ''}${h(x.vrai)}</p>`)}${x.mots.length ? `<p style="margin-top:10px;font-weight:700">Un mot difficile ? Touche-le.</p><div class="a-mots">${x.mots.map(m => `<button data-a="amot" data-v="m:${m}">${X.MOTS[m][0]}</button>`).join('')}</div>` : ''}</div>
    ${cours ? `<div class="carte" style="background:var(--violet)"><h3>Tu as ce cours dans l’appli</h3><button class="b large" data-a="acours" data-v="${cours.id}">Lire « ${h(cours.t)} »</button></div>` : ''}${ici ? '<button class="b v large" data-a="fermer">Retour aux idées, pour l’écouter</button>' : ''}`); $('#boite').scrollTop = 0;
  }
  const point = (v, nom) => `<button class="a-point" data-a="aexpliquer" data-v="${h(v)}" aria-label="C’est quoi, ${h(nom)} ?">?</button>`;

  /* Mode simple : les réglages avancés portent la classe « plus ». */
  function simplifier() {
    const cle = location.hash, simple = !!D.reglages().simple; if (S.tout !== cle) S.tout = ''; document.body.classList.toggle('simple', simple && !S.tout); const n = simple && !S.tout ? document.querySelectorAll('#page .plus').length : 0;
    if (n) $('#page').insertAdjacentHTML('beforeend', `<button class="b c large" data-a="atout">Mode simple : ${n} réglage${n > 1 ? 's' : ''} caché${n > 1 ? 's' : ''}. Tout montrer</button>`);
  }
  const page = v => { E.page = v; aller('jour'); };
  const actions = {
    apage: page, areprendre: () => { const r = reprise(); if (r) location.hash = r.a; }, aonglet: v => { aller('cercle'); o.onglet(v); }, apassage: v => { const [i, id] = v.split('@'); E.ouvert = id; W.sel = +i; W.sous = 'atelier'; aller('chants'); },
    aexpliquer: v => expliquer(v), amot: v => expliquer(v, true), aretour: () => { S.pile.pop(); expliquer(S.pile.pop(), true); }, acours: v => { $('#boite').close(); o.lecon(v); }, atout: () => { S.tout = location.hash; dessiner(); }
  };
  const saisie = t => { if (t.id !== 'a-cherche') return false; S.q = t.value; $('#a-resultats').innerHTML = resultats(); return true; };
  const change = t => { if (t.dataset.c !== 'simple') return false; D.ecrire('reglages', { ...D.reglages(), simple: t.checked }); dessiner(); return true; };
  return { vue, actions, saisie, change, retenir, simplifier, point, oublier: () => { S.q = ''; } };
};
