// 49 techniques d'accompagnement, en 5 niveaux. Chacune dit ce que joue chaque main, avec quels doigts et à quel moment.
// Logique pure. Main gauche sous le Do du milieu (60), main droite à partir de lui : tout tient sur 61 touches (36 à 96).
const Techniques = (() => {
  const N = typeof module !== 'undefined' && typeof Musique === 'undefined', M = N ? require('./musique.js') : Musique, A = N ? require('./accords.js') : Accords, I = N ? require('./idees.js') : Idees;
  const mod = x => ((x % 12) + 12) % 12, MESURE = 4;
  const NIVEAUX = [['Simple', 'Un geste facile, sans changer les accords.'], ['Moyen', 'Arpèges lents, petites notes ajoutées.'], ['Intermédiaire', 'Les deux mains font des choses différentes.'], ['Avancé', 'Trilles, gospel, accords de passage riches.'], ['Professionnel', 'Vitesse, grands écarts, harmonie jazz.']];

  /* Outils d'écriture. n(t, touches, durée) : une ou plusieurs touches à la fois. */
  const n = (t, m, d, x = {}) => ({ t, m: [].concat(m), d, ...x });
  const suite = (l, pas, t = 0) => l.map((m, i) => n(t + i * pas, m, pas));
  // Tierce, quinte… de l'accord au-dessus d'une touche.
  const auDessus = (pcs, m) => { do m++; while (!pcs.includes(mod(m))); return m; };
  // Accord serré dont la touche la plus grave est la première note permise à partir de « de ».
  const serre = (pcs, de) => { const r = [pcs.includes(mod(de)) ? de : auDessus(pcs, de)]; while (r.length < pcs.length) r.push(auDessus(pcs, r.at(-1))); return r; };
  const position = (a, k) => { const pcs = a.notes.map(x => x.pc); let m = 60 + pcs[k]; const r = [m]; while (r.length < pcs.length) r.push(m = auDessus(pcs, m)); return r; };
  // Main droite : le renversement le plus proche de l'accord d'avant.
  function proche(a, avant) { if (!avant) return position(a, 0).at(-1) > 74 ? serre(a.notes.map(x => x.pc), 60) : position(a, 0); let m = null; for (let de = 60; de < 72; de++) { const p = serre(a.notes.map(x => x.pc), de), c = p.reduce((s, x) => s + Math.min(...avant.map(y => Math.abs(x - y))), 0); if (!m || c < m.c) m = { p, c }; } return m.p; }

  // Tout ce qu'une technique peut utiliser pour un accord a, suivi de b.
  function contexte(a, b, o) {
    const t = M.hauteur(o.ton || 'Do'), gamme = (o.mineur ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(x => mod(x + t.pc)), penta = (o.mineur ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]).map(x => mod(x + t.pc)), pcs = a.notes.map(x => x.pc), B = 36 + a.basse;
    // Une note de la gamme, k marches plus haut ou plus bas.
    const marche = (m, k, g = gamme) => { const s = Math.sign(k); for (let i = 0; i < Math.abs(k); i++) do m += s; while (!g.includes(mod(m))); return m; };
    const G2 = auDessus(pcs, B + 5), G3 = B + 12, droite = o.avant ? proche(a, o.avant) : proche(a, null), base = position(a, 0).at(-1) > 76 ? serre(pcs, 60) : position(a, 0), suivant = b || a, B2 = 36 + suivant.basse, tierceB = pcs[1];
    const septieme = a.notes[3]?.pc ?? (a.q === 'M' ? (mod(a.pc - t.pc) === 7 ? mod(a.pc + 10) : mod(a.pc + 11)) : a.q === 'd' ? mod(a.pc + 9) : mod(a.pc + 10));
    const faire = (pc, q) => A.faire(mod(pc), q), voix = x => proche({ notes: x.notes }, droite);
    return { a, b: suivant, nomTon: o.ton || 'Do', seul: !b, T: o.duree, i: o.i, fin: o.fin, t, gamme, penta, pcs, marche, B, B2, G2, G3, D: droite, base, haut: droite.at(-1), septieme, tierceB, faire, voix, mineur: a.notes.some(x => x.pc === mod(a.pc + 3)) && !a.notes.some(x => x.pc === mod(a.pc + 4)) };
  }
  const tenue = (x, d = MESURE) => [n(0, [x.B, x.G2], d)], basse = (x, d = MESURE) => [n(0, x.B, d)], calme = x => suite([x.B, x.G2, x.G3, x.G2], 1);
  // Accord de passage sur les derniers temps : passe rend { basse, accord } ; avant, l'accord normal.
  const passer = (x, l) => { const c = l.length, T = x.T, u = T >= MESURE ? 1 : T / (c + 1), de = T - c * u; return { G: [n(0, x.B, de), ...l.map((y, k) => n(de + k * u, 36 + mod(y.pc), u))], D: [n(0, x.D, de), ...l.map((y, k) => n(de + k * u, x.voix(y), u))] }; };
  const dominante = x => x.faire(x.b.pc + 7, '7');

  // [niveau, nom, à quoi ça sert, conseil des mains, ce que jouent les mains]
  const T = {
    plaque: [0, 'Accord plaqué', 'Toutes les touches ensemble, puis tu tiens. La base de tout.', 'Une touche à gauche, l’accord à droite.', x => ({ G: basse(x), D: [n(0, x.base, 4)] })],
    repete: [0, 'Accord répété', 'L’accord revient à chaque temps. Bien pour porter le chant.', 'La gauche tient. La droite joue 4 fois, sans appuyer.', x => ({ G: basse(x), D: suite([x.base, x.base, x.base, x.base], 1) })],
    basseaccord: [0, 'Basse et accord', 'La basse d’abord, l’accord après. Le chant avance.', 'Gauche au temps 1. Droite aux temps 2, 3 et 4.', x => ({ G: [n(0, x.B, 4)], D: suite([x.base, x.base, x.base], 1, 1) })],
    octave: [0, 'Octave à gauche', 'La même note deux fois : le son est plus large.', 'Petit doigt et pouce de la main gauche.', x => ({ G: [n(0, [x.B, x.G3], 4)], D: [n(0, x.base, 2), n(2, x.base, 2)] })],
    quinte: [0, 'Quinte à gauche', 'Deux touches à gauche : plein, mais jamais lourd.', 'Petit doigt en bas, index ou pouce en haut.', x => ({ G: tenue(x), D: [n(0, x.base, 4)] })],
    renverse: [0, 'Renversement proche', 'La main droite bouge le moins possible d’un accord à l’autre.', 'Garde les notes communes sous tes doigts.', x => ({ G: basse(x), D: [n(0, x.D, 4)] })],
    tenu: [0, 'Accord tenu, basse qui bat', 'L’accord dure. La basse marque le temps, comme un cœur.', 'La droite ne bouge pas. La gauche joue aux temps 1 et 3.', x => ({ G: suite([x.B, x.B], 2), D: [n(0, x.base, 4)] })],
    silence: [0, 'Silence bien placé', 'Tu joues, puis tu laisses la place à la voix.', 'Lève les deux mains ensemble.', x => ({ G: [n(0, x.B, 1), n(2, x.B, 1)], D: [n(0, x.base, 1), n(2, x.base, 1)] })],

    calme: [1, 'Arpège calme', 'Une touche par temps à gauche. Bien pour la prière.', 'La droite tient. La gauche va et vient.', x => ({ G: calme(x), D: [n(0, x.D, 4)] })],
    berceuse: [1, 'Berceuse', 'Deux touches par temps à gauche, sans forcer. Bien pour un chant lent.', 'Garde le poignet gauche souple.', x => ({ G: suite([x.B, x.G2, x.G3, x.G2, x.B, x.G2, x.G3, x.G2], .5), D: [n(0, x.D, 4)] })],
    brise: [1, 'Accord brisé', 'Tu joues l’accord touche par touche : grave, milieu, aigu, milieu.', 'La gauche tient la basse.', x => ({ G: basse(x), D: suite([x.D[0], x.D[1], x.D[2], x.D[1]], 1) })],
    alberti: [1, 'Basse d’Alberti', 'Grave, aigu, milieu, aigu à gauche. Le son de Mozart.', 'La main gauche reste dans la même position.', x => { const p = serre(x.pcs.slice(0, 3), 47).slice(0, 3); return { G: suite([p[0], p[2], p[1], p[2], p[0], p[2], p[1], p[2]], .5), D: [n(0, x.D, 4)] }; }],
    pedale: [1, 'Pédale de droite', 'Le pied relie les accords. Lève-le quand l’accord change, puis appuie juste après.', 'Joue, appuie le pied, change d’accord, lève et appuie encore.', x => ({ G: [n(0, [x.B, x.G2], 4)], D: [n(0, x.D, 2), n(2, x.D, 2)] })],
    sus: [1, 'Suspendu puis repos', 'Une touche attend, puis se pose. Très utilisé en louange.', 'Un seul doigt bouge à droite.', x => { const s = x.D.map(m => mod(m) === x.pcs[1] ? 60 + mod(x.a.pc + 5) : m), f = s.map(m => { while (m < x.D[0] - 1) m += 12; return m; }).sort((a, b) => a - b); return x.pcs.length === 3 && !x.pcs.includes(mod(x.a.pc + 5)) ? { G: tenue(x), D: [n(0, f, 2), n(2, x.D, 2)] } : { G: tenue(x), D: [n(0, x.D, 2), n(2, x.D, 2)] }; }],
    add9: [1, 'Neuvième ajoutée', 'Une note de plus, douce et moderne. Bien pour l’adoration.', 'À droite, la 2e note du ton de l’accord remplace la 1re.', x => { const v = mod(x.a.pc + 2); return { G: [n(0, [x.B, x.G2], 4)], D: [n(0, serre([v, ...x.pcs.slice(1, 3)].sort((a, b) => a - b), Math.max(60, x.D[0] - 1)), 4)] }; }],
    bassemarche: [1, 'Basse qui va vers l’accord', 'Sur le dernier temps, la basse marche vers l’accord suivant.', 'La droite tient. La gauche prépare la suite.', x => { let m = x.B2 + (x.B2 > 36 && x.B <= x.B2 ? -1 : 1); if (!x.gamme.includes(mod(m))) m = x.B <= x.B2 && x.B2 > 37 ? x.marche(x.B2, -1) : x.marche(x.B2, 1); return { G: [n(0, x.B, x.T > 1 ? x.T - 1 : x.T / 2), n(x.T > 1 ? x.T - 1 : x.T / 2, x.seul ? x.G2 : m, x.T > 1 ? 1 : x.T / 2)], D: [n(0, x.D, x.T)], long: true }; }],
    noterepetee: [1, 'Note répétée', 'La note du haut chante, les autres touches restent en place.', 'Le petit doigt droit rejoue. Le pouce tient.', x => ({ G: tenue(x), D: [n(0, x.D.slice(0, -1), 4), ...suite([x.haut, x.haut, x.haut, x.haut], 1)] })],

    appoggiature: [2, 'Appoggiature', 'Tu poses la note voisine, puis la bonne note. Une petite émotion.', 'Appuie sur la première, relâche sur la deuxième.', x => { const v = x.marche(x.haut, 1); return { G: tenue(x), D: [n(0, x.D.slice(0, -1), 4), n(0, v, 1), n(1, x.haut, 3)] }; }],
    mordant: [2, 'Mordant', 'La note, sa voisine, la note : très vite, au début du temps.', 'Doigts courbés, main légère.', x => ({ G: tenue(x), D: [n(0, x.haut, .25), n(.25, x.marche(x.haut, -1), .25), n(.5, x.haut, 1.5), n(2, x.haut, .25), n(2.25, x.marche(x.haut, -1), .25), n(2.5, x.haut, 1.5)] })],
    gruppetto: [2, 'Gruppetto', 'Tu tournes autour de la note : dessus, elle, dessous, elle.', '4 petites notes, puis tu te poses.', x => ({ G: tenue(x), D: [n(0, x.haut, 1), ...suite([x.marche(x.haut, 1), x.haut, x.marche(x.haut, -1), x.haut], .25, 1), n(2, x.D, 2)] })],
    penta: [2, 'Phrase pentatonique', 'Quelques notes de la gamme de 5 quand la voix se tait.', 'La gauche tient. La droite chante, puis se repose.', x => { const p = [0, 1, 2, 3].reduce((l, k) => [...l, x.marche(k ? l.at(-1) : x.haut - 1, 1, x.penta)], []); return { G: tenue(x), D: [n(0, x.D, 1.5), ...suite([p[0], p[1], p[2], p[1]], .5, 2)] }; }],
    octaves: [2, 'Mélodie en octaves', 'La mélodie jouée au pouce et au petit doigt : elle passe au-dessus du chant.', 'Main droite ouverte, poignet souple.', x => { const p = serre(x.pcs.slice(0, 3), 60); return { G: calme(x), D: suite([p[0], p[1], p[2], p[1]].map(m => [m, m + 12]), 1) }; }],
    tierces: [2, 'Tierces et sixtes', 'Deux notes qui bougent ensemble, comme deux voix.', 'D’abord deux tierces, puis deux sixtes.', x => { const r = x.pcs.includes(mod(x.D[0])) && x.gamme.includes(mod(x.D[0])) ? x.D[0] : x.marche(x.D[0], 1), d = k => x.marche(r, k); return { G: tenue(x), D: suite([[r, d(2)], [d(1), d(3)], [r, d(5)], [d(1), d(6)]], 1) }; }],
    reggae: [2, 'Contretemps reggae', 'La droite joue court, aux temps 2 et 4. La gauche porte.', 'Droite : touche et relève tout de suite.', x => ({ G: [n(0, x.B, 1.5), n(2, x.B, .5), n(2.5, x.G2, 1)], D: [n(1, x.D, .4), n(3, x.D, .4)] })],
    syncope: [2, 'Syncope', 'L’accord tombe entre deux temps. Ça donne envie de bouger.', 'Compte à voix haute : 1 et 2 et 3 et 4.', x => ({ G: suite([x.B, x.B], 2), D: [n(0, x.D, 1.5), n(1.5, x.D, 1.5), n(3, x.D, 1)] })],
    dominante: [2, 'Dominante de passage', 'Juste avant l’accord suivant, joue son V7. Il l’appelle.', 'Change les deux mains ensemble sur le dernier temps.', x => x.seul ? { G: tenue(x), D: [n(0, x.D, 4)] } : passer(x, [dominante(x)])],

    trille: [3, 'Trille', 'Deux touches voisines, très vite, l’une après l’autre. Il fait briller une note longue.', 'Droite : doigts 2 et 3, main détendue.', x => { const v = x.marche(x.haut, 1); return { G: tenue(x), D: [...suite(Array.from({ length: 12 }, (_, k) => k % 2 ? v : x.haut), .25), n(3, x.haut, 1)] }; }],
    tremolo: [3, 'Trémolo', 'Le bas et le haut de l’accord alternent vite. Le son gonfle.', 'Tourne le poignet, ne lève pas les doigts.', x => ({ G: [n(0, [x.B, x.G3], 4)], D: suite(Array.from({ length: 16 }, (_, k) => k % 2 ? x.haut : x.D.slice(0, -1)), .25) })],
    glissando: [3, 'Glissando', 'Un ongle glisse sur les touches blanches, jusqu’à l’accord suivant.', 'Droite : dos du 3e doigt, sans appuyer fort.', x => { const de = [72, 74, 76, 77, 79, 81, 83, 84]; return { G: [n(0, [x.B, x.G3], 4)], D: [n(0, x.D, 3), ...de.map((m, k) => n(3 + k / 8, m, 1 / 8, { glisse: true }))] }; }],
    deuxoctaves: [3, 'Arpège sur 4 octaves', 'L’arpège part de la gauche et finit à droite, sans trou.', 'La gauche joue 4 touches, la droite prend la suite.', x => { const g = [x.B, x.G2, x.G3, auDessus(x.pcs, x.G3)], p = serre(x.pcs.slice(0, 3), 60), u = Math.min(.5, x.T / 8); return { G: suite(g, u), D: suite([p[0], p[1], p[2], p[0] + 12], u, 4 * u) }; }],
    roule: [3, 'Accord roulé', 'Les touches tombent l’une après l’autre, du grave à l’aigu, comme une harpe.', 'Très rapide, puis tiens tout.', x => { const l = [x.B, x.G2], d = x.D; return { G: l.map((m, k) => n(k * .125, m, 4 - k * .125)), D: d.map((m, k) => n(.25 + k * .125, m, 3.75 - k * .125)) }; }],
    walking: [3, 'Basse qui marche', 'Une basse par temps, qui avance vers l’accord suivant. Jazz et gospel.', 'Gauche régulière. Droite aux temps 2 et 4.', x => { const c = [x.B, auDessus(x.pcs, x.B), x.G2], but = x.B2; let m = Math.abs(but + 12 - x.G2) < Math.abs(but - x.G2) ? but + 12 : but; m = m > x.G2 ? m - 1 : m + 1; return { G: suite([...c, x.seul ? x.G3 : m], 1), D: [n(1, x.D, .5), n(3, x.D, .5)] }; }],
    diminue: [3, 'Diminué de passage', 'Un accord tendu, une touche sous l’accord suivant. Couleur gospel.', 'La basse monte d’une touche et tout se détend.', x => x.seul ? { G: tenue(x), D: [n(0, x.D, 4)] } : passer(x, [x.faire(x.b.pc - 1, 'd7')])],
    descente: [3, 'Descente gospel', 'La droite descend la gamme de 5 notes entre deux phrases.', 'Commence lentement. Toutes les notes égales.', x => { let m = x.marche(x.haut + 11, 1, x.penta); const l = [m]; while (l.length < 8) l.push(m = x.marche(m, -1, x.penta)); return { G: [n(0, [x.B, x.G3], 4)], D: [n(0, x.D, 1.5), ...suite(l, .25, 2)] }; }],
    stride: [3, 'Stride', 'La gauche saute : basse, accord, basse, accord. Vieux gospel, ragtime.', 'Regarde seulement la main gauche au début.', x => { const p = serre(x.pcs.slice(0, 3), 48).slice(0, 3).map(m => m > 59 ? m - 12 : m).sort((a, b) => a - b); return { G: [n(0, x.B, 1), n(1, p, 1), n(2, x.G2, 1), n(3, p, 1)], D: [n(0, x.D, 2), n(2, x.D, 2)] }; }],
    deuxcinq: [3, 'ii V vers l’accord', 'Deux accords de passage au lieu d’un : le ii, puis le V7 de l’accord suivant.', 'Un temps chacun, à la fin.', x => x.seul ? { G: tenue(x), D: [n(0, x.D, 4)] } : passer(x, [x.faire(x.b.pc + 2, /^(m|d)/.test(x.b.q) && !/^maj/.test(x.b.q) ? 'm7b5' : 'm7'), dominante(x)])],

    cascade: [4, 'Descente rapide', 'Deux octaves de gamme de 5 notes, d’un seul souffle.', 'Travaille par groupes de 4 notes.', x => { let m = x.marche(Math.min(92, x.haut + 17), 1, x.penta); const l = [m]; while (l.length < 12) { const y = x.marche(m, -1, x.penta); if (y < 60) break; l.push(m = y); } return { G: [n(0, [x.B, x.G3], 4)], D: [n(0, x.D, 1.5), ...suite(l, 2 / l.length, 2)] }; }],
    croisees: [4, 'Mains croisées', 'La gauche joue la basse, puis passe au-dessus de la droite.', 'La droite reste en place. La gauche dessine un arc.', x => ({ G: [n(0, x.B, 1), n(2, serre(x.pcs.slice(0, 3), 84)[0], 1)], D: suite([x.D, x.D, x.D, x.D], 1) })],
    octavesbrisees: [4, 'Octaves brisées', 'La gauche balance entre deux octaves, vite. Puissant pour un refrain.', 'Tourne le poignet gauche, ne serre pas.', x => ({ G: suite([x.B, x.G3, x.B, x.G3, x.B, x.G3, x.B, x.G3], .5), D: [n(0, x.D, 1.5), n(1.5, x.D, 1.5), n(3, x.D, 1)] })],
    blocs: [4, 'Accords en bloc', 'Les deux mains montent soudées : la gauche double la note du haut.', 'La gauche joue la même note que le haut, une octave plus bas.', x => { const p = [...new Set([...x.pcs.slice(0, 3), x.pcs[3] ?? (x.a.q === 'M' ? mod(x.a.pc + 9) : x.septieme)])].sort((a, b) => a - b); let v = serre(p, 60).slice(1); const l = []; v = [v[0], v[1], v[2]]; for (let k = 0; k < 4; k++) { l.push(v); v = v.map(m => auDessus(p, m)); } return { G: suite(l.map(y => y[2] - 12), 1), D: suite(l, 1) }; }],
    sansbasse: [4, 'Accord sans basse', 'La gauche joue la 3e et la 7e note : les deux plus importantes en jazz.', 'La basse est laissée au bassiste.', x => { const g = serre([x.pcs[1], x.septieme].sort((a, b) => a - b), 47), v = mod(x.a.pc + 2), d = serre([x.pcs[2] ?? x.pcs[0], v, x.pcs[0]].sort((a, b) => a - b), 60); return { G: [n(0, g, 4)], D: [n(0, d, 1.5), n(1.5, d, 2.5)] }; }],
    triton: [4, 'Substitution de triton', 'À la place du V7, joue le 7 qui est une touche au-dessus de l’accord suivant.', 'La basse glisse d’une seule touche vers le bas.', x => x.seul ? { G: tenue(x), D: [n(0, x.D, 4)] } : passer(x, [x.faire(x.b.pc + 1, '7')])],
    changerton: [4, 'Changer de ton', 'À la fin, le V7 du ton d’au-dessus fait monter tout le chant.', 'Joue les accords normaux. Seule la fin change.', x => { if (!x.fin) return { G: tenue(x), D: [n(0, x.D, 4)] }; const h = x.t.pc + 2, q = x.a.q === 'm' && x.mineurTon ? 'm' : 'M', u = x.T / 4, v = x.faire(h + 7, '7'), f = x.faire(h, q); return { G: [n(0, x.B, 2 * u), n(2 * u, 36 + mod(h + 7), u), n(3 * u, 36 + mod(h), u)], D: [n(0, x.D, 2 * u), n(2 * u, x.voix(v), u), n(3 * u, x.voix(f), u)], long: true }; }],
    trilledouble: [4, 'Trille en tierces', 'Le trille à deux notes. Très brillant, très difficile.', 'Droite : doigts 1 et 3, puis 2 et 4.', x => { const a = x.marche(x.D[1] - 1, 1), p = [[a, x.marche(a, 2)], [x.marche(a, 1), x.marche(a, 3)]]; return { G: tenue(x), D: [...suite(Array.from({ length: 12 }, (_, k) => p[k % 2]), .25), n(3, p[0], 1)] }; }],
    solo: [4, 'Solo improvisé', 'Une phrase différente sur chaque accord, avec la gamme de 5 notes. Change-la ensuite à ta façon.', 'Garde la gauche calme. Laisse des silences.', x => { const r = [[0, .5, 1, 1.5, 2.5, 3], [.5, 1, 1.5, 2.5, 3.5], [0, 1, 1.5, 2, 3], [.5, 1.5, 2, 2.5, 3]][x.i % 4], d = [[1, 1, 1, -1, 1, -1], [-1, 1, 1, 1, -1], [1, -1, -1, 1, 1], [1, 1, -1, 1, -1]][x.i % 4]; let m = x.marche(x.haut - 1, 1, x.penta); return { G: calme(x), D: r.map((t, k) => { const y = n(t, m, (r[k + 1] ?? 4) - t); m = x.marche(m, d[k], x.penta); if (m < 60) m = x.marche(m, 2, x.penta); return y; }) }; }]
  };
  // Phrases sur les 5 notes du ton, une par accord. La gauche tient, la droite chante.
  const phrase = id => x => { const l = I.phrase(id, x.nomTon, x.mineurTon), de = l.some(y => y.midi < 62) ? 12 : 0; let t = 0; return { G: tenue(x), D: l.map(y => { const r = n(t, y.midi + de, y.d); t += y.d; return r; }) }; };
  Object.assign(T, {
    phmonte: [0, 'Phrase qui monte', 'Quatre notes qui montent. Joue-la quand la voix se tait.', 'La gauche tient. La droite chante une note à la fois.', phrase('monte')],
    phdouce: [0, 'Phrase plus douce', 'Elle descend vers la note de la maison. Bien pour finir.', 'La gauche tient. La dernière note dure 2 temps.', phrase('descend')],
    phquestion: [0, 'Phrase question', 'Elle reste en l’air : la voix répond après.', 'La gauche tient. Les notes montent sans se presser.', phrase('question')],
    phtourne: [1, 'Phrase qui tourne', 'Elle tourne autour d’une note, comme en gospel.', 'La gauche tient. La droite joue 5 notes rapides, puis se pose.', phrase('tourne')]
  });
  const LISTE = Object.entries(T).map(([id, [niveau, nom, dit, mains]]) => ({ id, niveau, nom, dit, mains }));
  const lire = id => LISTE.find(x => x.id === id) || null;

  /* Doigts, 1 = pouce. Sur une position de 5 touches utiles au plus ; au-delà la main se déplace et on n'en propose pas. */
  function doigter(notes, main) {
    const l = [...new Set(notes)].sort((a, b) => a - b), k = l.length, e = l.at(-1) - l[0]; if (!k || k > 5 || e > 12) return {}; let d;
    if (k === 1) d = [main === 'G' ? 5 : 3]; else if (k === 2) d = e <= 2 ? [2, 3] : e <= 5 ? [1, 3] : [1, 5]; else if (k === 3) d = e <= 4 ? [2, 3, 4] : e === 12 ? [1, main === 'G' ? 4 : 3, 5] : main === 'D' ? l[2] - l[1] > 4 ? [1, 2, 5] : [1, 3, 5] : l[1] - l[0] > 4 ? [1, 2, 5] : [1, 3, 5]; else d = k === 4 ? [1, 2, 3, 5] : [1, 2, 3, 4, 5];
    if (main === 'G') d = k === 1 ? d : k === 2 ? e <= 2 ? [3, 2] : e <= 5 ? [3, 1] : [5, 1] : k === 3 ? e === 12 ? [5, 2, 1] : l[1] - l[0] > 4 ? [5, 2, 1] : [5, 3, 1] : k === 4 ? [5, 3, 2, 1] : [5, 4, 3, 2, 1];
    return Object.fromEntries(l.map((m, i) => [m, d[i]]));
  }

  // Les événements d'un accord pour sa durée. Les motifs d'une mesure se répètent ou s'arrêtent à la fin de l'accord.
  function jouer(id, a, b, o) {
    const x = contexte(a, b, o); x.mineurTon = o.mineur; const y = T[id][4](x), S = { G: [], D: [] }, passe = y.long || /^(dominante|diminue|deuxcinq|triton)$/.test(id) && !x.seul;
    for (const h of ['G', 'D']) {
      const l = y[h]; if (passe) S[h] = l; else for (let de = 0; de < x.T - .01; de += MESURE) for (const e of l) if (de + e.t < x.T - .01) S[h].push({ ...e, t: de + e.t, d: Math.min(e.d, x.T - de - e.t) });
    }
    return { ...S, D0: x.D };
  }
  // Partition d'un passage. l : symboles ; o : { temps, ton, mineur, idees: { i: symbole }, avant }.
  // ev : sons ; pas : un par accord ; fins : un par moment où une touche change, pour allumer l'écran.
  function partition(l, id, o = {}) {
    const D = o.temps || 4, ev = [], pas = [], acc = l.map(I.accord), bem = o.ton ? M.enBemols(M.hauteur(o.ton).pc, o.mineur) : false; let t = 0, avant = o.avant || null;
    const nom = (m, a) => a.notes.find(y => y.pc === mod(m))?.nom || M.transposer('Do', mod(m), bem);
    const poser = (a, b, de, duree, i, tech, idee) => {
      const r = jouer(tech, a, b, { duree, ton: o.ton, mineur: o.mineur, avant, i, fin: i === l.length - 1 && !idee }); avant = r.D0; pas.push({ t: de, i, s: a.s, idee, d: duree, basse: 36 + a.basse, notes: r.D0.map(m => ({ midi: m, nom: nom(m, a) })) });
      for (const h of ['G', 'D']) { const grappes = duree > 0 ? doigter(r[h].filter(e => !e.glisse).flatMap(e => e.m), h) : {}, seulDoigts = Object.keys(grappes).length > 0; for (const e of r[h]) { const d = seulDoigts ? grappes : doigter(e.m.length > 1 ? e.m : [], h); for (const m of e.m) ev.push({ t: de + e.t, m, d: e.d, v: h === 'G' ? .21 : e.m.length > 1 ? .13 : .2, h, i, idee: !!idee, nom: nom(m, a), doigt: e.glisse ? 3 : d[m] || 0 }); } }
    };
    acc.forEach((a, i) => { if (!a) return; const b = acc[i + 1] || null, l = String(o.idees?.[i] || '').split(' ').map(s => s && I.accord(s)).filter(Boolean), n = l.length, u = D > n + 1 ? 1 : D / (n + 1), de = D - n * u; poser(a, l[0] || b, t, de, i, o.par?.[i] || id, false); l.forEach((x, k) => poser(x, l[k + 1] || b, t + de + k * u, u, i, 'renverse', true)); t += D; });
    ev.sort((a, b) => a.t - b.t || a.m - b.m); return { ev, pas, fins: moments(ev), duree: t };
  }
  const moments = ev => [...new Set(ev.map(e => Math.round(e.t * 1000) / 1000))].map(t => ({ t, i: ev.find(e => Math.abs(e.t - t) < .002).i }));
  // Garde une seule main. Les moments sont refaits.
  const uneMain = (p, h) => { if (h === 'GD') return p; const ev = p.ev.filter(e => e.h === h); return { ...p, ev, fins: moments(ev) }; };
  // Répète une partition, avec un décompte de 4 temps au début.
  function boucler(p, fois, decompte = 0) { const r = { ev: Array.from({ length: decompte }, (_, k) => ({ t: k, clic: k === 0 ? 2 : 1 })), pas: [], duree: decompte + p.duree * fois }; for (let f = 0; f < fois; f++) { const de = decompte + f * p.duree; r.ev.push(...p.ev.map(e => ({ ...e, t: e.t + de }))); r.pas.push(...p.fins.map(x => ({ ...x, t: x.t + de, t0: x.t, tour: f }))); } return r; }
  // Ce que joue chaque main à chaque temps d'un accord : [[noms temps 1], [noms temps 2]…]. Une touche tenue n'est pas répétée.
  function tableau(p, i, h) { const x = p.pas.find(y => y.i === i && !y.idee), fin = Math.max(...p.pas.filter(y => y.i === i).map(y => y.t + y.d)), n = Math.ceil(fin - x.t - .01); return Array.from({ length: n }, (_, k) => { const l = p.ev.filter(e => e.i === i && e.h === h && e.t >= x.t + k - .001 && e.t < x.t + k + .999), g = new Map(); l.forEach(e => g.set(e.t, [...(g.get(e.t) || []), e.nom])); return { de: x.t + k, l: [...g.values()], tenu: p.ev.some(e => e.i === i && e.h === h && e.t < x.t + k && e.t + e.d > x.t + k + .1) }; }); }
  // Touches attendues d'une main sur un accord, pour l'écoute.
  const attendues = (p, i, h) => [...new Set(p.ev.filter(e => e.i === i && (h === 'GD' || e.h === h)).map(e => mod(e.m)))];
  const RAPIDES = ['trille', 'tremolo', 'glissando', 'roule', 'descente', 'cascade', 'trilledouble', 'mordant', 'gruppetto', 'solo'];
  return { NIVEAUX, LISTE, lire, partition, uneMain, boucler, tableau, attendues, doigter, rapide: id => RAPIDES.includes(id) };
})();
if (typeof module !== 'undefined') module.exports = Techniques;
