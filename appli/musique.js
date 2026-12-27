// Théorie musicale pure : aucun accès à la page, testable avec Node.
const Musique = (() => {
  const LETTRES = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
  const NATUREL = [0, 2, 4, 5, 7, 9, 11];
  const MAJEURE = [0, 2, 4, 5, 7, 9, 11];
  // Ordre du cercle des quintes : [lettre, altération, armure].
  const TONS = [[0, 0, 'aucune altération'], [4, 0, '1 dièse'], [1, 0, '2 dièses'], [5, 0, '3 dièses'], [2, 0, '4 dièses'], [6, 0, '5 dièses'],
    [3, 1, '6 dièses'], [1, -1, '5 bémols'], [5, -1, '4 bémols'], [2, -1, '3 bémols'], [6, -1, '2 bémols'], [3, 0, '1 bémol']]
    .map(([l, a, armure], i) => ({ i, l, a, armure, pc: (NATUREL[l] + a + 12) % 12, nom: nom(l, a) }));

  function nom(l, a) { return LETTRES[l] + (a > 0 ? '♯'.repeat(a) : '♭'.repeat(-a)); }
  // Écrit la hauteur pc avec la lettre l : fa♯ ou sol♭ selon le contexte.
  // Une double altération devient son nom pratique : si♭♭ s'écrit la.
  function ecrire(l, pc) {
    pc = (pc % 12 + 12) % 12;
    let a = ((pc - NATUREL[l] + 18) % 12) - 6;
    if (Math.abs(a) > 1) { l = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6][pc]; a = ((pc - NATUREL[l] + 18) % 12) - 6; }
    return { l, a, pc: (pc + 12) % 12, nom: nom(l, a) };
  }
  const degre = (ton, d) => ecrire((ton.l + d) % 7, (ton.pc + MAJEURE[d]) % 12);

  const QUALITES = {
    M: { s: '', n: 'majeur', i: [0, 4, 7] }, m: { s: 'm', n: 'mineur', i: [0, 3, 7] }, d: { s: '°', n: 'diminué', i: [0, 3, 6] },
    7: { s: '7', n: 'septième', i: [0, 4, 7, 10] }, maj7: { s: 'maj7', n: 'majeur 7', i: [0, 4, 7, 11] },
    m7: { s: 'm7', n: 'mineur 7', i: [0, 3, 7, 10] }, m7b5: { s: 'm7♭5', n: 'demi-diminué', i: [0, 3, 6, 10] },
    d7: { s: '°7', n: 'septième diminuée', i: [0, 3, 6, 9] }, '7b9': { s: '7♭9', n: 'septième avec neuvième bémol', i: [0, 4, 7, 10, 13] },
    mM7: { s: 'm(maj7)', n: 'mineur, septième majeure', i: [0, 3, 7, 11] }, aug: { s: ' aug', n: 'augmenté', i: [0, 4, 8] }, maj75: { s: 'maj7♯5', n: 'majeur 7, quinte augmentée', i: [0, 4, 8, 11] },
    // l : lettre de chaque note, quand l'accord n'est pas un empilement de tierces.
    sus: { s: 'sus4', n: 'suspendu, quarte', i: [0, 5, 7], l: [0, 3, 4] }, sus2: { s: 'sus2', n: 'suspendu, seconde', i: [0, 2, 7], l: [0, 1, 4] },
    add2: { s: '2', n: 'majeur avec seconde', i: [0, 2, 4, 7], l: [0, 1, 2, 4] }, add4: { s: '4', n: 'majeur avec quarte', i: [0, 4, 5, 7], l: [0, 2, 3, 4] },
    m2: { s: 'm2', n: 'mineur avec seconde', i: [0, 2, 3, 7], l: [0, 1, 2, 4] }, m4: { s: 'm4', n: 'mineur avec quarte', i: [0, 3, 5, 7], l: [0, 2, 3, 4] },
    6: { s: '6', n: 'sixte', i: [0, 4, 7, 9], l: [0, 2, 4, 5] }, m6: { s: 'm6', n: 'mineur sixte', i: [0, 3, 7, 9], l: [0, 2, 4, 5] },
    '7sus': { s: '7sus4', n: 'septième suspendue', i: [0, 5, 7, 10], l: [0, 3, 4, 6] }, 5: { s: '5', n: 'quinte seule', i: [0, 7], l: [0, 4] },
    ms5: { s: 'm♯5', n: 'mineur, quinte augmentée', i: [0, 3, 8], l: [0, 2, 4] }, maj7b5: { s: 'maj7♭5', n: 'majeur 7, quinte diminuée', i: [0, 4, 6, 11] },
    '7b5': { s: '7♭5', n: 'septième, quinte diminuée', i: [0, 4, 6, 10] }, '7s5': { s: '7♯5', n: 'septième, quinte augmentée', i: [0, 4, 8, 10] },
    9: { s: '9', n: 'neuvième', i: [0, 4, 7, 10, 14] }, m9: { s: 'm9', n: 'mineur 9', i: [0, 3, 7, 10, 14] }, maj9: { s: 'maj9', n: 'majeur 9', i: [0, 4, 7, 11, 14] },
    69: { s: '6/9', n: 'sixte et neuvième', i: [0, 4, 7, 9, 14], l: [0, 2, 4, 5, 1] }, m69: { s: 'm6/9', n: 'mineur, sixte et neuvième', i: [0, 3, 7, 9, 14], l: [0, 2, 4, 5, 1] }, m46: { s: 'm4/6', n: 'mineur, quarte et sixte', i: [0, 3, 5, 7, 9], l: [0, 2, 3, 4, 5] }
  };
  const TRIADES = ['M', 'm', 'm', 'M', 'M', 'm', 'd'];
  const SEPTIEMES = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'];

  // alt déplace la fondamentale : accord(ton, 1, '7', -1) donne ♭II7.
  function accord(ton, d, q, alt = 0) {
    const n = degre(ton, d), r = alt ? ecrire(n.l, n.pc + alt) : n;
    return { ...bati(r, q), d };
  }
  function bati(r, q) {
    const Q = QUALITES[q];
    return { q, nom: r.nom + Q.s, qualite: Q.n, notes: Q.i.map((x, k) => ecrire((r.l + (Q.l ? Q.l[k] : 2 * k)) % 7, (r.pc + x) % 12)) };
  }
  // Position k : k = 0 fondamentale, 1 premier renversement, etc. La note la plus basse est entre sol3 et fa♯4.
  function position(acc, k) {
    // Accord de 5 notes renversé : la main gauche garde la fondamentale, il reste les 4 notes du haut.
    if (acc.notes.length === 5 && k > 0) return position({ notes: acc.notes.slice(1) }, k - 1);
    const pcs = acc.notes.map(n => n.pc), n = pcs.length;
    let bas = 55 + ((pcs[k % n] - 55) % 12 + 12) % 12;
    const p = pcs.map((_, j) => {
      const idx = (k + j) % n;
      if (j) bas += ((pcs[idx] - pcs[(k + j - 1) % n]) % 12 + 12) % 12;
      return { midi: bas, nom: acc.notes[idx].nom };
    });
    return p.at(-1).midi > 79 ? p.map(x => ({ ...x, midi: x.midi - 12 })) : p;
  }
  // Renversement qui bouge le moins les doigts depuis la position précédente.
  function plusProche(acc, avant) {
    let mieux = null;
    for (let k = 0; k < acc.notes.length; k++) for (const oct of [-12, 0, 12]) {
      const p = position(acc, k).map(n => ({ ...n, midi: n.midi + oct }));
      if (p[0].midi < 53 || p[p.length - 1].midi > 79) continue;
      const cout = p.reduce((s, n) => s + Math.min(...avant.map(a => Math.abs(a.midi - n.midi))), 0) + Math.abs(p[0].midi - avant[0].midi) / 10;
      if (!mieux || cout < mieux.cout) mieux = { k, p, cout };
    }
    return mieux;
  }

  const GAMMES = {
    majeure: { n: 'Majeure', i: [0, 2, 4, 5, 7, 9, 11], s: [0, 1, 2, 3, 4, 5, 6] },
    pentaM: { n: 'Pentatonique majeure', i: [0, 2, 4, 7, 9], s: [0, 1, 2, 4, 5] },
    pentam: { n: 'Pentatonique mineure', i: [0, 3, 5, 7, 10], s: [0, 2, 3, 4, 6] },
    blues: { n: 'Blues', i: [0, 3, 5, 6, 7, 10], s: [0, 2, 3, 4, 4, 6] },
    mineureH: { n: 'Mineure harmonique', i: [0, 2, 3, 5, 7, 8, 11], s: [0, 1, 2, 3, 4, 5, 6] },
    mineureN: { n: 'Mineure naturelle, éolien', i: [0, 2, 3, 5, 7, 8, 10], s: [0, 1, 2, 3, 4, 5, 6] },
    mineureM: { n: 'Mineure mélodique, jazz', i: [0, 2, 3, 5, 7, 9, 11], s: [0, 1, 2, 3, 4, 5, 6] },
    dorien: { n: 'Dorien', i: [0, 2, 3, 5, 7, 9, 10], s: [0, 1, 2, 3, 4, 5, 6] },
    mixolydien: { n: 'Mixolydien, pour un accord 7', i: [0, 2, 4, 5, 7, 9, 10], s: [0, 1, 2, 3, 4, 5, 6] },
    lydien: { n: 'Lydien', i: [0, 2, 4, 6, 7, 9, 11], s: [0, 1, 2, 3, 4, 5, 6] },
    phrygien: { n: 'Phrygien', i: [0, 1, 3, 5, 7, 8, 10], s: [0, 1, 2, 3, 4, 5, 6] },
    locrien: { n: 'Locrien', i: [0, 1, 3, 5, 6, 8, 10], s: [0, 1, 2, 3, 4, 5, 6] },
    tons: { n: 'Par tons entiers', i: [0, 2, 4, 6, 8, 10], s: [0, 1, 2, 3, 4, 5] },
    dimT: { n: 'Diminuée, ton puis demi-ton', i: [0, 2, 3, 5, 6, 8, 9, 11], s: [0, 1, 2, 3, 4, 5, 5, 6] },
    dimD: { n: 'Diminuée, demi-ton puis ton', i: [0, 1, 3, 4, 6, 7, 9, 10], s: [0, 1, 2, 2, 3, 4, 5, 6] },
    alteree: { n: 'Altérée', i: [0, 1, 3, 4, 6, 8, 10], s: [0, 1, 2, 2, 4, 5, 6] }
  };
  const gamme = (ton, g) => {
    const G = GAMMES[g], base = 55 + ((ton.pc - 55) % 12 + 12) % 12;
    return [...G.i.map((x, k) => ({ midi: base + x, nom: ecrire((ton.l + G.s[k]) % 7, (ton.pc + x) % 12).nom })), { midi: base + 12, nom: ton.nom }];
  };

  // Accords faits seulement avec les notes d'une gamme. quatre : accords de 4 notes.
  // Gamme de 7 notes : une tierce sur deux à partir de chaque note. Autres gammes : tous les accords usuels qui tiennent dedans.
  const chiffre = (g, k, q) => {
    const G = GAMMES[g], a = G.i[k] - MAJEURE[G.s[k]], r = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][G.s[k]], t = QUALITES[q].i;
    return (a > 0 ? '♯' : a < 0 ? '♭' : '') + (t.includes(3) ? r.toLowerCase() : r) + (t.includes(3) && t.includes(6) ? (q === 'm7b5' ? 'ø' : '°') : t.includes(4) && t.includes(8) ? '+' : '');
  };
  const LIBRES = { 3: ['M', 'm', 'd', 'aug'], 4: ['maj7', 'm7', '7', '6', 'm7b5', 'd7'], sus: ['sus2', 'sus'], tons: ['7b5', '7s5'] };
  function accordsGamme(ton, g, quatre) {
    const G = GAMMES[g], n = G.i.length, out = [], faire = (k, q) => out.push({ ...bati(ecrire((ton.l + G.s[k]) % 7, ton.pc + G.i[k]), q), pc: (ton.pc + G.i[k]) % 12, chiffre: chiffre(g, k, q) });
    if (n === 7) {
      const types = quatre ? ['maj7', 'm7', '7', 'm7b5', 'mM7', 'maj75', 'd7'] : ['M', 'm', 'd', 'aug'];
      G.i.forEach((x, k) => { const f = (quatre ? [0, 2, 4, 6] : [0, 2, 4]).map(e => (G.i[(k + e) % 7] - x + 12) % 12).join(); faire(k, types.find(q => QUALITES[q].i.join() === f)); });
      return out;
    }
    const types = quatre ? [...LIBRES[4], ...(g === 'tons' ? LIBRES.tons : [])] : [...LIBRES[3], ...(n < 7 && g !== 'tons' ? LIBRES.sus : [])];
    G.i.forEach((x, k) => types.forEach(q => { if (QUALITES[q].i.every(y => G.i.includes((x + y) % 12))) faire(k, q); }));
    return out;
  }
  // Sur quels accords jouer une gamme de 5 ou 6 notes : ceux du ton d'où elle vient.
  function accompagner(ton, g, quatre) {
    if (g === 'blues') return [0, 3, 4].map(d => ({ ...accord(ton, d, '7'), pc: (ton.pc + MAJEURE[d]) % 12, chiffre: ROMAINS[d] + '7' }));
    return g === 'pentaM' ? accordsGamme(ton, 'majeure', quatre) : g === 'pentam' ? accordsGamme(ton, 'mineureN', quatre) : [];
  }

  // Chaque accord : [degré 0-6, qualité]. Sans qualité, l'accord naturel de la gamme.
  const PROGRESSIONS = [
    { id: 'base', n: 'I IV V I', u: 'Cantiques', a: [[0], [3], [4], [0]] },
    { id: 'louange', n: 'I V vi IV', u: 'Louange moderne', a: [[0], [4], [5], [3]] },
    { id: 'ballade', n: 'I vi IV V', u: 'Chants lents', a: [[0], [5], [3], [4]] },
    { id: 'adoration', n: 'vi IV I V', u: 'Adoration', a: [[5], [3], [0], [4]] },
    { id: 'amen', n: 'I IV I V', u: 'Chœurs simples', a: [[0], [3], [0], [4]] },
    { id: 'gospel', n: 'I I7 IV V', u: 'Montée gospel', a: [[0], [0, '7'], [3], [4]] },
    { id: 'jazz', n: 'ii V I', u: 'Jazz', sept: true, a: [[1], [4], [0], [0]] },
    { id: 'tour', n: 'I vi ii V', u: 'Jazz et gospel', sept: true, a: [[0], [5], [1], [4]] },
    { id: 'reggae', n: 'I IV', u: 'Reggae', a: [[0], [3], [0], [3]] },
    { id: 'reggaem', n: 'vi V IV V', u: 'Reggae mineur', a: [[5], [4], [3], [4]] },
    { id: 'quintes', n: 'I IV vii iii vi ii V I', u: 'Tous les accords du ton', a: [[0], [3], [6], [2], [5], [1], [4], [0]] },
    { id: 'blues', n: 'Blues, 12 mesures', u: 'Blues et jazz', a: [0, 0, 0, 0, 3, 3, 0, 0, 4, 3, 0, 4].map(d => [d, '7']) },
    { id: 'long', n: 'iii vi ii V I', u: 'Descente de quintes', sept: true, a: [[2], [5], [1], [4], [0]] },
    { id: 'second', n: 'III7 VI7 II7 V7 I', u: 'Dominantes à la suite, gospel', a: [[2, '7'], [5, '7'], [1, '7'], [4, '7'], [0]] },
    { id: 'passage', n: 'I ♯I° ii V', u: 'Basse qui monte, gospel', a: [[0, 'maj7'], [0, 'd7', 1], [1, 'm7'], [4, '7']] },
    { id: 'triton', n: 'ii ♭II7 I', u: 'Substitution du triton, jazz', a: [[1, 'm7'], [1, '7', -1], [0, 'maj7'], [0, 'maj7']] },
    { id: 'chroma', n: 'iii ♭III7 ii ♭II7 I', u: 'Basse qui descend, jazz', a: [[2, 'm7'], [2, '7', -1], [1, 'm7'], [1, '7', -1], [0, 'maj7']] },
    { id: 'bartok', n: 'ii ♭VII7 I', u: 'Dominante de Bartók', a: [[1, 'm7'], [6, '7', -1], [0, 'maj7'], [0, 'maj7']] },
    { id: 'neuf', n: 'ii9 V9 I9', u: 'Neuvièmes, gospel et jazz', a: [[1, 'm9'], [4, '9'], [0, 'maj9'], [0, 'maj9']] },
    { id: 'six', n: 'vi ii V I', u: 'Tour complet, jazz et gospel', sept: true, a: [[5], [1], [4], [0]] },
    { id: 'parents', n: 'I vi', u: 'Un ton et son relatif mineur', a: [[0], [5], [0], [5]] },
    { id: 'augmente', n: 'I I+ IV', u: 'Quinte qui monte, gospel', a: [[0], [0, 'aug'], [3], [3]] },
    { id: 'mineur', n: 'ii V i mineur', u: 'Jazz et chants en mineur', a: [[1, 'm7b5'], [4, '7b9'], [0, 'm'], [0, 'm']] }
  ];
  const suite = (ton, prog, sept) => prog.a.map(([d, q, alt]) => accord(ton, d, q || (sept || prog.sept ? SEPTIEMES : TRIADES)[d], alt));

  const DIESES = ['Do', 'Do♯', 'Ré', 'Ré♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  const BEMOLS = ['Do', 'Ré♭', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
  const HAUTEUR = { do: 0, 'ré': 2, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11, c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const NOTE = /^(do|ré|re|mi|fa(?!dd|ug)|sol|la|si|[a-g])(♯|#|♭|b)?/i;
  function hauteur(t) {
    const m = NOTE.exec(t);
    return m && { pc: (HAUTEUR[m[1].toLowerCase()] + (/[♯#]/.test(m[2] || '') ? 1 : m[2] ? -1 : 0) + 12) % 12, reste: t.slice(m[0].length) };
  }
  function transposer(symbole, demi, bemols) {
    const T = bemols ? BEMOLS : DIESES;
    return symbole.split('/').map((p, i) => {
      const h = hauteur(p.trim());
      return h ? T[((h.pc + demi) % 12 + 12) % 12] + (i ? '' : h.reste) : p;
    }).join('/');
  }
  // Vrai si le ton s'écrit avec des bémols. Un ton mineur suit son relatif majeur.
  // Classe les tons majeurs qui expliquent une suite d'accords trouvée à l'oreille.
  const ROMAINS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii'];
  function lireAccord(s) {
    const h = hauteur(String(s).trim().split('/')[0]); if (!h) return null;
    const r = h.reste, dom = /^(7|9|11|13)/.test(r);
    return { pc: h.pc, dom, q: /^(dim|°|o|m7(♭|b)5|ø)/i.test(r) ? 'd' : /^(m(?!aj)|-|min)/.test(r) ? 'm' : 'M' };
  }
  /* Degré d'un accord dans un ton, en chiffres romains. Petites lettres : accord mineur ou diminué.
     Hors de la gamme, son rôle : « V7/V » est le V7 du V. de : nom de l'accord visé. */
  const CHIFFRES = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'], DIATONIQUES = { M: { 0: 'M', 2: 'm', 4: 'm', 5: 'M', 7: 'M', 9: 'm', 11: 'd' }, m: { 0: 'm', 2: 'd', 3: 'M', 5: 'm', 7: 'mM', 8: 'M', 10: 'M', 11: 'd' } };
  function degreDe(symbole, ton, mineur = false) {
    const a = lireAccord(symbole), t = ton && hauteur(ton); if (!a || !t) return null; const x = (a.pc - t.pc + 12) % 12, G = DIATONIQUES[mineur ? 'm' : 'M'], suite = hauteur(String(symbole).trim().split('/')[0]).reste, petit = c => c.toLowerCase(), chiffreDe = d => G[d] === 'm' ? petit(CHIFFRES[d]) : G[d] === 'd' ? petit(CHIFFRES[d]) + '°' : CHIFFRES[d];
    const sept = /^(m7(♭|b)5|ø)/.test(suite) ? 'ø7' : /^(dim7|°7|o7)/.test(suite) ? '°7' : a.q === 'd' ? '°' : /^(aug|\+)/.test(suite) ? '+' : /sus/.test(suite) ? 'sus' : (suite.match(/^m?(maj7|ma7|maj9|7|9|11|13|6)/)?.[1] || '').replace('ma7', 'maj7'), cible = (p, r) => { const v = (x + p) % 12; return G[v] && v !== 0 ? { r: r + '/' + chiffreDe(v), de: ecrireVise((t.pc + v) % 12, t.pc, mineur) + (G[v] === 'm' ? 'm' : G[v] === 'd' ? '°' : '') } : null; };
    const chezLui = !!G[x]?.includes(a.q) && (!a.dom || x === 7 || mineur && x === 10);
    if (!chezLui) { const v = a.q === 'M' && !/sus|maj|^6/.test(suite) && !(x === 5 && a.dom) ? cible(5, 'V' + (a.dom ? sept : '')) : a.q === 'd' && !G[x]?.includes('d') ? cible(1, 'vii' + sept) : null; if (v) return { ...v, hors: true }; }
    return { r: (a.q === 'M' ? CHIFFRES[x] : petit(CHIFFRES[x])) + sept, de: '', hors: !G[x]?.includes(a.q) };
  }
  const ecrireVise = (pc, ton, mineur) => (enBemols(ton, mineur) ? BEMOLS : DIESES)[pc];
  function tonProbable(symboles) {
    const A = symboles.map(lireAccord).filter(Boolean); if (!A.length) return [];
    return TONS.map(t => {
      let score = 0;
      const degres = A.map(a => {
        const d = MAJEURE.indexOf((a.pc - t.pc + 12) % 12);
        if (d < 0) return '?';
        if (TRIADES[d] === a.q) { score += a.dom && d !== 4 ? .7 : a.dom ? 1.4 : 1; return ROMAINS[d] + (a.dom ? '7' : ''); }
        if (a.dom || a.q === 'M') { score += .4; return ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][d] + (a.dom ? '7' : ''); }
        return '?';
      });
      for (const a of [A[0], A.at(-1)]) if (a.pc === t.pc && a.q === 'M') score += .5; else if ((a.pc - t.pc + 12) % 12 === 9 && a.q === 'm') score += .35;
      return { ton: t, score, degres, hors: degres.filter(x => x === '?').length };
    }).sort((a, b) => a.hors - b.hors || b.score - a.score).slice(0, 3);
  }
  function enBemols(pc, mineur) { return [5, 10, 3, 8, 1].includes((pc + (mineur ? 3 : 0)) % 12); }

  /* Expliquer le ton d'un chant */
  const triade = (t, d) => ({ pc: (t.pc + MAJEURE[d]) % 12, q: TRIADES[d], nom: degre(t, d).nom + (TRIADES[d] === 'm' ? 'm' : TRIADES[d] === 'd' ? '°' : '') });
  const dedans = (a, t) => { const d = MAJEURE.indexOf((a.pc - t.pc + 12) % 12); return d >= 0 && TRIADES[d] === a.q && (!a.dom || d === 4) ? d : -1; };
  const degreDans = (symbole, t) => { const d = dedans(lireAccord(symbole), t); return d < 0 ? '' : ROMAINS[d]; };
  // Tons majeurs qui contiennent tous les accords donnés.
  function tonsPossibles(symboles) { const A = symboles.map(lireAccord).filter(Boolean); return A.length ? TONS.filter(t => A.every(a => dedans(a, t) >= 0)) : []; }
  // Le ton retenu et les raisons, en phrases courtes : [titre, texte].
  function expliquerTon(symboles) {
    const A = symboles.map(lireAccord).filter(Boolean); if (!A.length) return null;
    // Le meilleur ton contient le plus d'accords ; le premier et le dernier accord départagent.
    const blues = (a, t) => a.dom && [0, 5].includes((a.pc - t.pc + 12) % 12); // Sol7 et Do7 en Sol : normal en blues.
    const bout = (a, t) => dedans(a, t) === 0 || (A.length > 2 && a.dom && a.pc === t.pc) ? 1 : dedans(a, t) === 5 && A.length > 2 ? .8 : 0;
    const R = TONS.map(t => ({ ton: t, note: A.reduce((n, a) => n + (dedans(a, t) >= 0 ? 1 : blues(a, t) ? .7 : 0), 0) + .3 * bout(A[0], t) + .5 * bout(A.at(-1), t) })).sort((a, b) => b.note - a.note);
    const noms = symboles.filter(x => lireAccord(x)), possibles = tonsPossibles(symboles), ton = R[0].ton, seuls = [...new Set(A.map(a => a.pc + a.q))].length;
    const bl = [...new Set(noms.filter((_, i) => dedans(A[i], ton) < 0 && blues(A[i], ton)))], D = A.map(a => blues(a, ton) && dedans(a, ton) < 0 ? a.pc === ton.pc ? 0 : 3 : dedans(a, ton)), a = d => D.includes(d), n = d => triade(ton, d).nom, dernier = A.at(-1), raisons = [], relatif = n(5);
    const mineur = dernier.q === 'm' && dernier.pc === triade(ton, 5).pc && A.length > 2;
    if (a(0) && a(3) && a(4)) raisons.push(['Les 3 accords majeurs sont voisins.', `${n(3)}, ${n(0)} et ${n(4)} se touchent sur le cercle. Celui du milieu est le ton : ${ton.nom}.`]);
    else if (a(0) && (a(3) || a(4))) raisons.push([`${n(0)} et ${n(a(3) ? 3 : 4)} sont voisins sur le cercle.`, `C'est le I et le ${a(3) ? 'IV' : 'V'} de ${ton.nom}. Cherche aussi ${n(a(3) ? 4 : 3)} pour en être sûr.`]);
    else if (a(3) && a(4)) raisons.push([`${n(3)} et ${n(4)} entourent ${ton.nom} sur le cercle.`, `C'est le IV et le V. Le ton est entre les deux : ${ton.nom}.`]);
    if (A.length > 1) {
      if (mineur) raisons.push([`Le chant finit sur ${relatif}.`, `Il se repose sur l'accord mineur. Le ton est donc ${degre(ton, 5).nom} mineur, le relatif de ${ton.nom}.`]);
      else if (D.at(-1) === 0) raisons.push([`Le chant se repose sur ${ton.nom}.`, D[0] === 0 ? 'C\'est le premier et le dernier accord.' : 'C\'est le dernier accord. Le dernier accord est souvent celui du ton.']);
      else raisons.push([`Tes accords ne finissent pas sur ${ton.nom}.`, 'Écoute la toute fin du chant. Le dernier accord est souvent celui du ton.']);
    }
    if (D.some((d, i) => d === 4 && D[i + 1] === 0)) raisons.push([`${n(4)} mène à ${ton.nom}.`, 'L\'accord V donne envie de rentrer à la maison.']);
    const min = [1, 2, 5].filter(a); if (min.length && !mineur) raisons.push([`${min.map(n).join(', ')} : de la famille.`, `${min.length > 1 ? 'Ces accords mineurs sont' : 'Cet accord mineur est'} dans le ton de ${ton.nom}.${a(5) ? ` Si le chant finissait sur ${relatif}, le ton serait ${degre(ton, 5).nom} mineur.` : ''}`]);
    if (bl.length) raisons.push([`${bl.join(', ')} : couleur blues.`, 'Un accord 7 sur le I ou le IV est courant en blues et en gospel.']);
    const hors = [...new Set(noms.filter((_, i) => D[i] < 0))]; if (hors.length) raisons.push([`${hors.join(', ')} : hors du ton.`, 'C\'est peut-être un accord de passage, ou un accord mal entendu. Écoute-le encore.']);
    // Pour trancher : les accords I, IV, V qui manquent dans chaque ton possible.
    const ont = new Set(A.map(x => x.pc + x.q)), choix = possibles.length > 1 ? R.map(x => x.ton).filter(t => possibles.includes(t)).concat(possibles).filter((t, i, l) => l.indexOf(t) === i).slice(0, 3).map(t => ({ ton: t, accords: [3, 0, 4].map(d => triade(t, d)).filter(x => !ont.has(x.pc + x.q)).map(x => x.nom) })).filter(x => x.accords.length) : [];
    return { ton, mineur, relatif: degre(ton, 5).nom, degres: D.map((d, i) => d < 0 ? 'hors du ton' : ROMAINS[d] + (A[i].dom ? '7' : '')), places: D, possibles, sur: possibles.length === 1, seuls, raisons, choix };
  }
  // Gamme du chant : ses notes, et les 2 notes à comparer avec les tons voisins.
  function verifierTon(ton) {
    const gauche = TONS[(ton.i + 11) % 12], droite = TONS[(ton.i + 1) % 12];
    return { gamme: gamme(ton, 'majeure'), penta: gamme(ton, 'pentaM').slice(0, 5), essais: [{ juste: degre(ton, 6), autre: ecrire((degre(ton, 6).l), degre(ton, 6).pc - 1), ton: gauche }, { juste: degre(ton, 3), autre: ecrire(degre(ton, 3).l, degre(ton, 3).pc + 1), ton: droite }] };
  }

  return { triade, degreDans, degreDe, tonsPossibles, expliquerTon, verifierTon, TONS, QUALITES, GAMMES, PROGRESSIONS, degre, accord, position, plusProche, gamme, accordsGamme, accompagner, suite, bati, ecrire, tonProbable, transposer, hauteur, enBemols, TRIADES, SEPTIEMES };
})();
if (typeof module !== 'undefined') module.exports = Musique;
