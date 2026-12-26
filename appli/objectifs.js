// Objectifs des 6 semestres : ce qui remplit chaque jauge. Aucun accès à la page, testable avec Node.
// Un objectif = une liste d'éléments { t, g, n, sur, go, coche }. La jauge = somme des n sur somme des sur.
const Objectifs = (() => {
  const N = typeof module !== 'undefined' && typeof Musique === 'undefined', M = N ? require('./musique.js') : Musique, A = N ? require('./accords.js') : Accords, C = N ? require('./cahier.js') : Cahier, Me = N ? require('./methode.js') : Methode, P = N ? require('./programme.js') : Programme;
  const REUSSITES = 2; // Une position ou une note est sue après 2 bonnes réponses.
  const SOL = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79], FA = [41, 43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60];
  const NOM_NOTE = { 0: 'Do', 2: 'Ré', 4: 'Mi', 5: 'Fa', 7: 'Sol', 9: 'La', 11: 'Si' };
  const fois = (x, sur) => Math.min(sur, x || 0);

  /* Fabriques : chacune rend { u: unité, lance: bouton principal, faire: consigne, liste(e) } */
  const positions = (genres, pcs, ks) => ({ u: 'réussites', lance: 'dico', faire: 'Pose chaque accord 2 fois sans faute. Un rond plein est une réussite.', liste: e => genres().flatMap(q => pcs.flatMap(pc => (ks || Array.from({ length: A.nbPos(q) }, (_, k) => k)).map(k => {
    const cle = A.cle(pc, q, k); return { cle, pc, q, k, t: A.faire(pc, q).nom, g: M.QUALITES[q].n, n: fois(e.dico[cle]?.j, REUSSITES), sur: REUSSITES }; }))) });
  const TOUS12 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], genresDe = s => () => A.GENRES.filter(q => A.G[q].s === s);
  const cahier = s => ({ u: 'exercices', lance: 'cahier', faire: 'Réussis chaque exercice une fois.', liste: e => C.TOUS.filter(x => x.f.s === s).map(x => ({ cle: x.cle, t: 'Exercice ' + x.num, g: x.f.t, n: fois(e.cahier[x.cle]?.j, 1), sur: 1 })) });
  const gestes = s => ({ u: 'mains', faire: 'Fais le test de chaque geste, une main après l’autre.', liste: e => Me.GESTES.filter(g => g.s === s).flatMap(g => ['G', 'D'].map(m => ({ t: g.t + (m === 'G' ? ', main gauche' : ', main droite'), n: (e.gestes[Me.cleGeste(g.id, m)]?.b || 0) >= g.but ? 1 : 0, sur: 1, go: ['ogeste', g.id + '-' + m] }))) });
  // Chants : les plus avancés comptent, jusqu'au nombre demandé. Les places vides restent à 0.
  const chants = (nb, valeur, faire) => ({ u: 'chants', faire, chants: true, liste: e => {
    const l = e.chants.filter(c => c.type === 'Culte').map(c => ({ t: c.titre, n: valeur(c, e), sur: 1, go: ['atelier', c.id] })).sort((a, b) => b.n - a.n).slice(0, nb);
    return l.concat(Array.from({ length: nb - l.length }, () => ({ t: '', n: 0, sur: 1, vide: true }))); } });
  const filage = nb => chants(nb, c => c.sa ? 1 : 0, 'Ouvre un chant, puis « Jouer sans arrêt ». Il compte quand tu dis 0 arrêt.');
  const passages = (nb, marche, faire) => chants(nb, c => c.parties.length ? c.parties.filter(p => p.e >= marche).length / c.parties.length : 0, faire);
  // Morceau classique : retrouvé par son titre dans la liste, ou ajouté d'un geste.
  const morceau = (titre, motif, mesures) => ({ u: 'passages', faire: 'Coupe le morceau en passages, puis monte chaque passage jusqu’à « deux mains, au tempo ». Il te faut la partition.', morceau: { titre, mesures }, liste: e => {
    const c = e.chants.filter(x => motif.test(x.titre)).sort((a, b) => b.parties.length - a.parties.length)[0];
    if (!c) return [{ t: 'Ajouter ' + titre, n: 0, sur: 1, go: ['omorceau', ''] }];
    return c.parties.length ? c.parties.map(p => ({ t: p.n, n: p.e >= 5 ? 1 : 0, sur: 1, go: ['atelier', c.id] })) : [{ t: 'Couper en passages', n: 0, sur: 1, go: ['atelier', c.id] }]; } });
  // Gammes : même case « je sais » que dans le cercle.
  const gammes = (tons, gamme, k) => ({ u: 'gammes', faire: 'Joue la gamme avec le métronome, sans faute, puis coche.', liste: e => tons.map(i => ({ t: M.TONS[i].nom, n: e.acquis[`ton${i}-${k}`] ? 1 : 0, sur: 1, go: ['ogamme', i + ' ' + gamme], coche: ['acquis', `ton${i}-${k}`] })) });
  const etapes = (faire, l, u = 'étapes') => ({ u, faire, pas: l, etapes: true });
  const troisFois = faire => etapes(faire, ['1re fois', '2e fois', '3e fois'].map(t => [t]), 'fois');
  const suite = (id, ton, reste = {}) => ['osuite', JSON.stringify({ id, ton, ...reste })], clic = (silenceJoue, silenceMuet) => ['oclic', JSON.stringify({ silence: true, silenceJoue, silenceMuet })];
  const oreille = (jeu, faire) => ({ u: jeu === 'melodie' ? 'notes' : 'justes', lance: 'oreille', jeu, faire, liste: e => [{ t: '', n: fois(e.essais['oreille-' + jeu]?.n, 8), sur: 8 }] });
  const notes = { u: 'réussites', lance: 'notes', faire: 'Lis chaque note 2 fois sans faute.', liste: e => [['sol', SOL], ['fa', FA]].flatMap(([c, l]) => l.map(m => ({ cle: `note-${c}-${m}`, clef: c, midi: m, t: NOM_NOTE[m % 12], g: 'Clé de ' + c, n: fois(e.essais[`note-${c}-${m}`]?.n, REUSSITES), sur: REUSSITES }))) };
  const tons = (l, id, avant = '') => l.map(i => [avant + M.TONS[i].nom, suite(id, i)]);

  const LISTE = [
    [filage(5), etapes('Lance le clic et joue Do, Fa, Sol, Do. Le clic se coupe : continue. À son retour, tu dois tomber dessus.', [['Le clic se tait 1 mesure sur 3', clic(2, 1)], ['Le clic se tait 2 mesures sur 4', clic(2, 2)], ['Le clic se tait 4 mesures sur 6', clic(2, 4)], ['Fais une faute exprès, puis continue', clic(2, 2)]]),
      morceau('Menuet en sol, Petzold', /menuet/i, 32), gammes([0, 1, 11, 2], 'pentaM', 4), notes, positions(() => ['M'], [0, 5, 7, 2, 9]), oreille('mm', 'Écoute un accord : majeur ou mineur ? But : 8 justes dans tes 10 dernières réponses.'),
      cahier(0), positions(genresDe(0), TOUS12), passages(5, 6, 'Coupe 5 chants en passages. Un passage compte quand il est relié au suivant.'), gestes(0)],
    [filage(15), troisFois('Joue pendant qu’une personne chante. Suis sa voix : c’est elle qui mène. Coche après chaque fois.'), morceau('Prélude en do majeur, Bach', /pr[ée]lude en do\b/i, 35),
      etapes('Joue l’accord entre les temps, court et régulier, pendant 2 minutes.', [['Reggae à 70', suite('reggae', 0, { jeu: 'reggae', bpm: 70 })], ['Reggae à 80', suite('reggae', 0, { jeu: 'reggae', bpm: 80 })]]), positions(() => ['M', 'm'], TOUS12, [0]),
      etapes('Avec « Doux », chaque accord reste près du précédent. Joue sans regarder tes mains.', [['I IV V I en Do', suite('base', 0, { pos: 'doux' })], ['I IV V I en Sol', suite('base', 1, { pos: 'doux' })], ['I V vi IV en Fa', suite('louange', 11, { pos: 'doux' })], ['Un chant entier de ma liste']]),
      oreille('basse', 'Tu entends l’accord du ton, puis un autre accord. Quelle est sa basse ? But : 8 justes dans tes 10 dernières réponses.'), cahier(1), positions(genresDe(1), TOUS12), passages(5, 7, 'Un passage compte quand tu sais le jouer dans ta tête et partir directement dessus.'), gestes(1)],
    [{ u: 'chants', faire: 'Prépare la liste du prochain culte dans Chants, Culte. Un chant compte quand tu le joues sans arrêt.', liste: e => { const l = e.culte.map(id => e.chants.find(c => c.id === id)).filter(Boolean).map(c => ({ t: c.titre, n: c.sa ? 1 : 0, sur: 1, go: ['atelier', c.id] })); return l.length ? l : [{ t: 'Choisir les chants du culte', n: 0, sur: 1, go: ['versculte', ''] }]; } },
      etapes('Prends un chant que tu sais. Change son ton dans sa fiche, avec les boutons + et −.', [['Un demi-ton plus haut'], ['Un ton plus haut'], ['Pendant que quelqu’un chante']]), morceau('Lettre à Élise, Beethoven', /[ée]lise/i, 0),
      etapes('Joue les 12 mesures 3 fois de suite, sans arrêt.', tons([0, 11, 1], 'blues', 'Blues en ')), gammes(TOUS12, 'majeure', 3), oreille('degre', 'Tu entends I IV V I, puis un accord seul. Lequel est-ce ? But : 8 justes dans tes 10 dernières réponses.'), cahier(2), positions(genresDe(2), TOUS12),
      troisFois('Note la date du culte dans Chants, Culte, puis suis le conseil de chaque jour. Coche après chaque culte.'), { ...gestes(2), faire: 'Fais les 2 gestes à chaque main, puis les 12 gammes majeures avec les bons doigts.', liste: e => [...gestes(2).liste(e), ...gammes(TOUS12, 'majeure', 3).liste(e).map(x => ({ ...x, t: 'Gamme de ' + x.t }))] }],
    [etapes('Écoute le chant, cherche la basse, puis l’accord. L’onglet Ton du cercle t’aide. Coche quand tu le joues en entier.', [['1er chant trouvé'], ['2e chant trouvé'], ['3e chant trouvé']], 'chants'), etapes('Joue 4 mesures avant le chant, dans son ton et à son tempo.', [['Intro I IV V I', suite('base', 1)], ['Intro I vi ii V', suite('tour', 1)], ['Une intro sur un de mes chants']]), morceau('Prélude en mi mineur, Chopin', /pr[ée]lude en mi/i, 25),
      etapes('Joue la suite 4 fois sans arrêt dans chaque ton.', tons([0, 11, 10, 9, 1, 2], 'jazz', 'ii V I en ')), positions(() => ['7', 'm7', 'maj7'], TOUS12), oreille('sept', 'Écoute un accord : majeur, mineur ou septième ? But : 8 justes dans tes 10 dernières réponses.'), cahier(3), positions(genresDe(3), TOUS12),
      passages(10, 7, 'Loin du piano, joue le chant dans ta tête. Un passage compte à la marche « Joué dans la tête ».'), gestes(3)],
    [troisFois('Garde le dernier accord du premier chant, puis glisse vers le ton du suivant. Aucun silence.'), troisFois('Joue très doucement, accords tenus, sans couvrir la voix. Coche après chaque prière.'), morceau('Valse en la mineur, Chopin', /valse en la/i, 0),
      etapes('Main gauche : les accords. Main droite : la gamme blues, avec des silences.', tons([0, 11, 1], 'blues', '12 mesures en ')), etapes('Joue la suite 4 fois sans arrêt dans chaque ton.', tons(TOUS12, 'jazz', 'ii V I en ')), oreille('melodie', 'Écoute une mélodie, puis rejoue-la ici. Elle s’allonge à chaque réussite, jusqu’à 8 notes.'), cahier(4), positions(genresDe(4), TOUS12),
      etapes('Choisis un chant nouveau et compte 7 jours.', [['Jour 1 : coupé en passages'], ['Jour 4 : à deux mains'], ['Jour 7 : joué sans arrêt']]), etapes('Joue chaque gamme avec les bons doigts, une main puis l’autre.', TOUS12.map(i => ['Gamme mineure harmonique de ' + M.TONS[i].nom, ['ogamme', i + ' mineureH']]), 'gammes')],
    [filage(40), troisFois('Quelqu’un annonce un chant au dernier moment : tu joues tout de suite.'), morceau('Clair de lune, Beethoven', /clair de lune/i, 69), etapes('Prends un chant que tu sais. Change seulement les accords et le rythme.', [['Version jazz, avec des septièmes', suite('tour', 0)], ['Version reggae', suite('reggae', 0, { jeu: 'reggae' })]]),
      etapes('Choisis un chant et écris ton arrangement dans sa fiche.', [['Une intro de 4 mesures'], ['Un couplet doux, un refrain plus plein'], ['Une fin préparée']]), troisFois('Un chant que tu n’as jamais joué : trouve le ton, la basse, puis les accords.'), cahier(5), positions(genresDe(5), TOUS12),
      chants(40, (c, e) => c.statut === 'Su' && (!c.revoir || c.revoir >= e.jour) ? 1 : 0, 'Un chant compte s’il est su et si sa révision n’est pas en retard.')]
  ];
  // Étapes à cocher : la clé d'enregistrement dépend de la place de l'objectif, qui ne change pas.
  function lire(id) {
    const m = /^s([0-5])-(\d{1,2})$/.exec(id || ''), o = m && LISTE[+m[1]]?.[+m[2]]; if (!o) return null;
    const [genre, nom] = P.semestres[+m[1]].buts[+m[2]], liste = o.etapes ? e => o.pas.map(([t, go], i) => ({ t, go, n: e.essais[`e-${id}-${i}`]?.n ? 1 : 0, sur: 1, coche: ['etape', `e-${id}-${i}`] })) : o.liste;
    return { ...o, id, s: +m[1], k: +m[2], genre, nom, liste };
  }
  // La jauge n'affiche 100 que si tout est fait, et 0 que si rien n'est fait.
  const pour = (n, sur) => n >= sur ? 100 : n > 0 ? Math.max(1, Math.min(99, Math.round(100 * n / sur))) : 0;
  function mesure(id, e) { const o = lire(id), l = o.liste(e), n = l.reduce((s, x) => s + x.n, 0), sur = l.reduce((s, x) => s + x.sur, 0); return { n: Math.floor(n + 1e-9), sur, u: o.u, pc: pour(n + 1e-9 >= sur ? sur : n, sur), liste: l }; }
  const ids = s => LISTE[s].map((_, k) => `s${s}-${k}`);
  const semestre = (s, e) => { const l = ids(s).map(id => mesure(id, e).pc), t = l.reduce((a, b) => a + b, 0); return pour(t, 100 * l.length); };
  // Dix dernières réponses : la meilleure série reste acquise.
  const suiteRep = (x, juste) => { const d = ((x?.d || '') + (juste ? '1' : '0')).slice(-10); return { d, n: Math.max(x?.n || 0, [...d].filter(c => c === '1').length) }; };

  /* Questions */
  const tirer = l => l[Math.floor(Math.random() * l.length)];
  const OREILLE = { mm: [['M', 'Majeur'], ['m', 'Mineur']], sept: [['M', 'Majeur'], ['m', 'Mineur'], ['7', 'Septième']], degre: [[0, 'I'], [3, 'IV'], [4, 'V']] };
  function questionOreille(jeu, deja = 0) {
    if (jeu === 'melodie') { const L = Math.min(8, Math.max(3, deja + 1)), G = [60, 62, 64, 65, 67, 69, 71, 72], l = [tirer([0, 2, 4])]; while (l.length < L) { const x = l.at(-1) + tirer([-2, -1, 1, 2]); if (x >= 0 && x < 8) l.push(x); } return { jeu, melodie: l.map(i => G[i]) }; }
    if (jeu === 'mm' || jeu === 'sept') { const rep = tirer(OREILLE[jeu])[0], acc = M.accord(tirer(M.TONS), 0, rep); return { jeu, rep, options: OREILLE[jeu], acc, son: [acc] }; }
    const ton = tirer(jeu === 'basse' ? [0, 1, 11, 2].map(i => M.TONS[i]) : M.TONS), d = tirer(jeu === 'basse' ? [0, 3, 4, 5] : [0, 3, 4]), acc = M.accord(ton, d, d === 5 ? 'm' : 'M'), un = M.accord(ton, 0, 'M');
    return { jeu, rep: d, ton, acc, basse: jeu === 'basse', options: jeu === 'basse' ? [0, 3, 4, 5].map(x => [x, M.degre(ton, x).nom]) : OREILLE.degre, son: jeu === 'basse' ? [un, acc] : [un, M.accord(ton, 3, 'M'), M.accord(ton, 4, 'M'), un, acc] };
  }
  // Notes à lire : les 6 premières pas encore sues, puis toutes.
  function questionNote(e, avant) { const l = notes.liste(e), r = l.filter(x => x.n < x.sur).slice(0, 6), c = (r.length > 1 ? r : l).filter(x => x.cle !== avant); return tirer(c); }
  // Place sur la portée, en demi-lignes au-dessus de la ligne du bas.
  const place = (clef, midi) => { const d = m => Math.floor(m / 12) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][m % 12]; return d(midi) - d(clef === 'sol' ? 64 : 43); };
  return { LISTE, REUSSITES, NOM_NOTE, lire, mesure, semestre, ids, suiteRep, questionOreille, questionNote, place };
})();
if (typeof module !== 'undefined') module.exports = Objectifs;
