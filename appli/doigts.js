// Hanon, exercices 1 à 10 : notes et doigtés de l'édition de 1900, chaque mesure vérifiée (tests/doigts.js).
const Doigts = (() => {
  // Un exercice : un dessin de 8 notes. Chaque chiffre compte les touches blanches depuis la première note.
  // m : en montant, d : en descendant. Puis les doigts de la main droite et de la main gauche.
  const H = [
    ['Ouvrir la main, doigts égaux', 'Il ouvre la main entre deux doigts et rend les 5 doigts égaux.', [0, 2, 3, 4, 5, 4, 3, 2], '12345432', '54321234', [0, -2, -3, -4, -5, -4, -3, -2], '54321234', '12345432'],
    ['Doigts 3 et 4', 'Il réveille le majeur et l’annulaire, souvent endormis.', [0, 2, 5, 4, 3, 4, 3, 2], '12543432', '53123234', [0, -3, -5, -4, -3, -4, -3, -2], '52123234', '13543432'],
    ['Doigts 2, 3 et 4', 'Il fait travailler les trois doigts du milieu.', [0, 2, 5, 4, 3, 2, 3, 4], '12543234', '53123432', [0, -3, -5, -4, -3, -2, -3, -4], '52123432', '13543234'],
    ['Doigts 3, 4 et 5', 'Il donne de la force au côté faible de la main.', [0, 1, 0, 2, 5, 4, 3, 2], '12125432', '54531234', [0, -1, 0, -3, -5, -4, -3, -2], '54521234', '12135432'],
    ['Les 5 doigts', 'Il fait parler chaque doigt, l’un après l’autre.', [0, 5, 4, 5, 3, 4, 2, 3], '15453423', '51213243', [0, 1, 0, 2, 1, 3, 2, 4], '12132435', '54534231'],
    ['Le doigt 5', 'Le petit doigt revient tout le temps : il devient solide.', [0, 5, 4, 5, 3, 5, 2, 5], '15453525', '51213141', [0, -5, -4, -5, -3, -5, -2, -5], '51213141', '15453525'],
    ['Doigts 3, 4 et 5', 'Il délie les trois doigts les plus faibles.', [0, 2, 1, 3, 2, 4, 3, 2], '13243543', '53423134', [0, -2, -1, -3, -2, -4, -3, -2], '53423134', '13243543'],
    ['Les 5 doigts', 'Il mélange tous les doigts. Très utile.', [0, 2, 4, 5, 3, 4, 2, 3], '12453423', '54213243', [0, -2, -4, -5, -3, -4, -2, -3], '54213243', '12453423'],
    ['Écarter 4 et 5', 'Il écarte l’annulaire et le petit doigt.', [0, 2, 3, 2, 4, 3, 5, 4], '12324354', '54342312', [0, -2, -3, -2, -4, -3, -5, -4], '54342312', '12324354'],
    ['Préparer le trille', 'Il prépare le trille : deux doigts voisins qui alternent vite.', [0, 5, 4, 3, 2, 3, 2, 3], '15432323', '51234343', [0, -5, -4, -3, -2, -3, -2, -3], '51234343', '15432323']
  ];
  const NOMS = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'], DEMI = [0, 2, 4, 5, 7, 9, 11], DOIGT = ['', 'pouce', 'index', 'majeur', 'annulaire', 'petit doigt'];
  const MARCHES = [20, 30, 40, 50, 60, 72, 84, 96, 108]; // Vitesses, à 4 notes par clic. 60 : exercice acquis. 108 : but de Hanon.
  // p : numéro d'une touche blanche. 21 est le Do juste à gauche du Do du milieu.
  const nom = p => NOMS[p % 7], midi = p => 12 * Math.floor(p / 7) + DEMI[p % 7] + 12, DEPART = 21;
  const ex = n => { const [t, sert, m, md, mg, d, dd, dg] = H[n - 1]; return { n, t, sert, m: { o: m, D: md, G: mg }, d: { o: d, D: dd, G: dg } }; };
  const jouer = (forme, de, i, o = forme.o[i], k = i) => ({ p: de + o, D: +forme.D[k], G: +forme.G[k] });
  // Toutes les mesures. Main droite : p. Main gauche : la même touche, un octave plus bas.
  function mesures(n) {
    const x = ex(n), l = []; for (let k = 0; k < 14; k++) l.push({ de: DEPART + k, sens: 'm', n: x.m.o.map((o, i) => jouer(x.m, DEPART + k, i)) });
    const haut = n === 5 ? 35 : 39; for (let k = 0; k < (n === 1 ? 15 : 14); k++) l.push({ de: haut - k, sens: 'd', n: x.d.o.map((o, i) => jouer(x.d, haut - k, i)) });
    // Quelques fins de ligne différentes, pour bien repartir ou bien finir.
    if (n === 6) { Object.assign(l[13].n[7], { p: l[13].de + 1, D: 1, G: 5 }); Object.assign(l[27].n[7], { p: l[27].de - 3, D: 3, G: 3 }); }
    if (n === 7) { l[13].n[6].D = l[27].n[6].G = 3; l[13].n[7].D = l[27].n[7].G = 2; }
    if (n === 9) { Object.assign(l[27].n[6], { p: l[27].de - 4, D: 2, G: 4 }); Object.assign(l[27].n[7], { p: l[27].de - 3, D: 3, G: 3 }); } return l;
  }
  // Où sont les 5 doigts d'une main quand elle joue la note i. Un doigt qui n'a pas joué se place entre ses voisins.
  function main(notes, i, cote) {
    const sens = cote === 'D' ? 1 : -1, place = { [notes[i][cote]]: notes[i].p }, suite = notes.map((x, k) => ({ f: x[cote], p: x.p, loin: Math.abs(k - i) })).sort((a, b) => a.loin - b.loin);
    for (const x of suite) if (!(x.f in place) && Object.entries(place).every(([f, p]) => (x.p - p) * (x.f - f) * sens >= Math.abs(x.f - f))) place[x.f] = x.p;
    for (let f = 1; f <= 5; f++) if (!(f in place)) { const bas = [4, 3, 2, 1].find(k => k < f && k in place), haut = [2, 3, 4, 5].find(k => k > f && k in place); place[f] = bas && haut ? place[bas] + (place[haut] - place[bas]) * (f - bas) / (haut - bas) : bas ? place[bas] + (f - bas) * sens : place[haut] - (haut - f) * sens; }
    return place;
  }
  // Partition pour Jeu. par : notes par temps (1 lentement, 4 comme Hanon).
  function partition(l, mains, par, clic) {
    const ev = [], pas = [], d = 1 / par; let t = 0;
    l.forEach((m, a) => m.n.forEach((x, b) => { if (clic && t % 1 < 1e-6) ev.push({ t, clic: b === 0 ? 2 : 1 }); if (mains.includes('D')) ev.push({ t, m: midi(x.p), d: d * 1.05, v: .24 }); if (mains.includes('G')) ev.push({ t, m: midi(x.p - 7), d: d * 1.05, v: .22 }); pas.push({ t, a, b }); t += d; })); return { ev, pas, duree: t };
  }
  // Petit jeu pour les doigts 4 et 5, sans bouger la main : Do Ré Mi Fa Sol.
  const FAIBLES = { D: [3, 4, 3, 4, 2, 4, 3, 4].map(o => ({ p: DEPART + o, D: o + 1, G: 0 })), G: [1, 0, 1, 0, 2, 0, 1, 0].map(o => ({ p: DEPART + o, D: 0, G: 5 - o })) };
  return { NOMBRE: H.length, ex, mesures, main, partition, nom, midi, DOIGT, MARCHES, FAIBLES };
})();
if (typeof module !== 'undefined') module.exports = Doigts;
