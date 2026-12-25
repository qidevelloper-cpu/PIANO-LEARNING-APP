// Dictionnaire : 32 genres d'accords, 12 fondamentales, tous les renversements.
// 27 genres viennent de « 300 accords de piano » (Benoît Tournan) ; sus2 et 7♭9 sont ajoutés pour le culte et le jazz.
// Les neuvièmes viennent du dictionnaire PlayPopSongs. Accord de 5 notes : position 0 complète, puis 4 positions de main droite sans la fondamentale.
const Accords = (() => {
  const M = typeof Musique !== 'undefined' ? Musique : require('./musique.js');
  // s : semestre ; a : écritures rencontrées, la première est celle du livre ; u : usage.
  const G = {
    M: { g: 'Base', s: 0, a: ['', 'ma', 'maj'], u: 'La base de presque tous les chants.' }, m: { g: 'Base', s: 0, a: ['m', 'mi', 'min', '-'], u: 'Couleur douce ou triste. Souvent ii, iii et vi du ton.' },
    d: { g: 'Base', s: 2, a: ['dim', '°', 'o'], u: 'Passage tendu vers l’accord un demi-ton plus haut.' }, aug: { g: 'Base', s: 2, a: ['+', 'aug', '(#5)'], u: 'Entre I et IV, pour faire monter la quinte.' }, 5: { g: 'Base', s: 4, a: ['5'], u: 'Ni majeur ni mineur. Solide à la main gauche.' },
    sus: { g: 'Suspendus et ajoutés', s: 1, a: ['sus', 'sus4'], u: 'Attente avant l’accord majeur. Très utile au culte.' }, sus2: { g: 'Suspendus et ajoutés', s: 1, a: ['sus2'], u: 'Son ouvert, pour jouer doucement pendant la prière.' },
    add2: { g: 'Suspendus et ajoutés', s: 2, a: ['2', 'add2', 'add9'], u: 'Rend un accord majeur plus moderne. Louange.' }, add4: { g: 'Suspendus et ajoutés', s: 4, a: ['4', 'add4'], u: 'Majeur avec une petite tension.' }, m2: { g: 'Suspendus et ajoutés', s: 4, a: ['m2', 'madd2', 'madd9'], u: 'Mineur plus riche, pour une introduction.' }, m4: { g: 'Suspendus et ajoutés', s: 4, a: ['m4', 'madd4', 'madd11'], u: 'Mineur flottant.' },
    7: { g: 'Sixtes et septièmes', s: 1, a: ['7'], u: 'Pousse vers l’accord un pas à gauche sur le cercle.' }, m7: { g: 'Sixtes et septièmes', s: 1, a: ['m7', 'mi7', 'min7', '-7'], u: 'Le ii du jazz. Marche partout où il y a un accord mineur.' }, maj7: { g: 'Sixtes et septièmes', s: 1, a: ['ma7', 'maj7', 'Δ', 'Δ7', 'M7', '7M'], u: 'Repos doux. Jazz et fin de chant calme.' },
    6: { g: 'Sixtes et septièmes', s: 2, a: ['6'], u: 'Fin joyeuse, vieux gospel, reggae.' }, m6: { g: 'Sixtes et septièmes', s: 3, a: ['m6', 'mi6', 'min6'], u: 'Mineur jazz. Le iv mineur avant le retour sur I.' }, '7sus': { g: 'Sixtes et septièmes', s: 3, a: ['7sus', '7sus4'], u: 'Retient V7 avant de résoudre. Gospel.' }, mM7: { g: 'Sixtes et septièmes', s: 3, a: ['m(ma7)', 'mma7', 'mmaj7', 'mM7', 'mΔ'], u: 'Mineur mystérieux, accord de passage.' },
    m7b5: { g: 'Altérés', s: 3, a: ['m7b5', 'ø', 'ø7'], u: 'Le ii des tons mineurs.' }, d7: { g: 'Altérés', s: 2, a: ['dim7', '°7', 'o7'], u: 'Relie deux accords voisins. Gospel.' }, '7b5': { g: 'Altérés', s: 5, a: ['7b5'], u: 'Dominante de jazz. Même son un triton plus loin.' }, '7s5': { g: 'Altérés', s: 5, a: ['7#5', '+7', 'aug7'], u: 'Dominante forte vers un accord mineur.' },
    maj7b5: { g: 'Altérés', s: 5, a: ['ma7b5', 'maj7b5'], u: 'Couleur lydienne, jazz moderne.' }, maj75: { g: 'Altérés', s: 5, a: ['ma7#5', 'maj7#5'], u: 'Le ♭III du mineur jazz.' }, ms5: { g: 'Altérés', s: 5, a: ['m#5'], u: 'Ligne qui monte dans un accord mineur.' },
    9: { g: 'Enrichis, 5 notes', s: 3, a: ['9', '7/9'], u: 'V7 plus chaud. Gospel, blues et reggae.' }, m9: { g: 'Enrichis, 5 notes', s: 3, a: ['m9', 'm7/9', 'min9'], u: 'ii ou vi très doux. Gospel moderne et jazz.' }, maj9: { g: 'Enrichis, 5 notes', s: 3, a: ['maj9', 'M9', 'M7/9', 'ma9'], u: 'Arrivée calme et large, pendant la prière ou à la fin.' },
    69: { g: 'Enrichis, 5 notes', s: 5, a: ['6/9', '69'], u: 'Dernier accord d’un chant, version jazz.' }, m69: { g: 'Enrichis, 5 notes', s: 5, a: ['m6/9', 'm69'], u: 'Fin mineure, version jazz.' }, m46: { g: 'Enrichis, 5 notes', a: ['m4/6', 'm46'], u: 'Mineur dense, à étaler sur deux mains.' }, '7b9': { g: 'Enrichis, 5 notes', s: 4, a: ['7b9'], u: 'Dominante vers un accord mineur.' }
  };
  const GENRES = 'M m d aug 5 sus sus2 add2 add4 m2 m4 7 m7 maj7 6 m6 7sus mM7 m7b5 d7 7b5 7s5 maj7b5 maj75 ms5 9 m9 maj9 7b9 69 m69 m46'.split(' '), GROUPES = ['Base', 'Suspendus et ajoutés', 'Sixtes et septièmes', 'Altérés', 'Enrichis, 5 notes'];
  // Ordre d'étude : d'abord les tons fréquents au culte.
  const ORDRE = [0, 7, 5, 2, 9, 4, 10, 3, 8, 11, 6, 1], LETTRES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const beau = s => s.replace(/#/g, '♯').replace(/b(?=[59])/g, '♭');
  // Do♯m et Sol♯m évitent les fa♭ et do♭ ; les autres gardent le nom du cercle.
  function racine(pc, q) { const t = M.TONS.find(x => x.pc === pc); return (pc === 1 || pc === 8) && M.QUALITES[q].i.includes(3) ? M.ecrire(pc === 1 ? 0 : 4, pc) : { l: t.l, a: t.a, pc, nom: t.nom }; }
  const faire = (pc, q) => { const r = racine(pc, q); return { ...M.bati(r, q), pc, r }; };
  const nbPos = q => G[q].s === undefined ? 1 : M.QUALITES[q].i.length;
  const inter = (r, s) => LETTRES[r.l] + (r.a > 0 ? '♯' : r.a < 0 ? '♭' : '') + beau(s);
  const ecritures = acc => G[acc.q].a.map(s => inter(acc.r, s));
  const position = M.position;
  const cinq = q => M.QUALITES[q].i.length === 5;
  // Compter les touches : 4 3 3 veut dire 4 touches plus loin, puis 3, puis 3.
  const pas = q => M.QUALITES[q].i.slice(1).map((x, i) => x - M.QUALITES[q].i[i]);
  const nomPos = (q, k) => !cinq(q) ? NOM_K[k] : k ? `Main droite, position ${k}` : 'Accord complet, 5 notes';
  const DEG = { 0: '1', 1: '♭2', 2: '2', 3: '♭3', 4: '3', 5: '4', 6: '♭5', 7: '5', 8: '♯5', 9: '6', 10: '♭7', 11: '7', 13: '♭9', 14: '9' };
  const formule = q => M.QUALITES[q].i.map(x => q === 'd7' && x === 9 ? '♭♭7' : DEG[x]).join(' ');
  const NOM_K = ['Position de base', '1er renversement', '2e renversement', '3e renversement'];
  const TIERCES = ['M', 'm', 'd', 'aug'], TETRADES = ['7', 'm7', 'maj7', 'm7b5', 'd7', 'mM7'];
  function doigts(q, k) { return TIERCES.includes(q) ? [['1‑3‑5', '5‑3‑1'], ['1‑2‑5', '5‑3‑1'], ['1‑3‑5', '5‑2‑1']][k] : TETRADES.includes(q) || (cinq(q) && k > 0) ? ['1‑2‑3‑5', '5‑3‑2‑1'] : null; }
  const signature = (pc, q) => [...new Set(M.QUALITES[q].i.map(x => (x + pc) % 12))].sort((a, b) => a - b).join();
  // Autres noms du même groupe de notes : Do6 = Lam7.
  function jumeaux(pc, q) { const s = signature(pc, q), out = []; for (const g of GENRES) for (let p = 0; p < 12; p++) if ((p !== pc || g !== q) && signature(p, g) === s) out.push(faire(p, g)); return out; }

  // Ce que la main droite joue vraiment : Do9 sans sa basse est Mim7♭5.
  function haut(pc, q) { if (!cinq(q)) return null; const s = [...new Set(M.QUALITES[q].i.slice(1).map(x => (x + pc) % 12))].sort((a, b) => a - b).join(), t = GENRES.filter(g => M.QUALITES[g].i.length === 4); for (let d = 0; d < 12; d++) for (const g of t) { const p = (pc + M.QUALITES[q].i[1] + d) % 12; if (signature(p, g) === s) return faire(p, g); } return null; }

  const ALIAS = {}; for (const q of GENRES) for (const a of G[q].a) ALIAS[a.replace(/[()]/g, '')] = q;
  Object.assign(ALIAS, { M: 'M', major: 'M', sus7: '7sus', '-9': 'm9', 11: '7sus', 13: '7', m11: 'm7', '9sus4': '7sus', '9sus': '7sus', '7+': '7s5', sus4: 'sus', '2sus': 'sus2', '4sus': 'sus', dim7: 'd7' });
  // Lit un symbole de grille : Sol7, F#m7(b5), Do/Mi. exact est faux quand l'accord est simplifié.
  function lire(s) {
    const [haut, bas] = String(s).trim().split(/\/(?![69])/), h = M.hauteur(haut); if (!h) return null;
    const r = h.reste.replace(/[()\s]/g, '').replace(/♯/g, '#').replace(/♭/g, 'b'), q = ALIAS[r], b = bas && M.hauteur(bas);
    return { pc: h.pc, q: q || (/^m(?!a)|^-/.test(r) ? 'm' : 'M'), exact: q !== undefined && !/^(11|13|m11|9sus4?)$/.test(r), basse: b ? b.pc : null };
  }

  const cle = (pc, q, k) => `${pc}-${q}-${k}`;
  const deCle = c => { const [pc, q, k] = c.split('-'); return { pc: +pc, q, k: +k }; };
  const TOUTES = []; for (let s = 0; s < 6; s++) for (const q of GENRES.filter(x => G[x].s === s)) for (const pc of ORDRE) for (let k = 0; k < nbPos(q); k++) TOUTES.push(cle(pc, q, k));
  // Juste dans n'importe quelle octave, si la note grave et l'écart entre les touches sont bons.
  function juger(c, touches) { const { pc, q, k } = deCle(c), a = position(faire(pc, q), k).map(n => n.midi), t = [...touches].sort((x, y) => x - y); return t.length === a.length && (t[0] - a[0]) % 12 === 0 && t.every((m, i) => m - t[0] === a[i] - a[0]); }
  return { G, GENRES, GROUPES, ORDRE, TOUTES, NOM_K, nomPos, cinq, pas, haut, faire, nbPos, ecritures, position, formule, doigts, jumeaux, lire, cle, deCle, juger, racine };
})();
if (typeof module !== 'undefined') module.exports = Accords;
