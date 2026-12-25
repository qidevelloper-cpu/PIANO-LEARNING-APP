// Exercices sur le cercle, d'après la numérotation des cahiers de Philip Jackson.
// Les questions, réponses et explications sont calculées ici : aucun texte ni dessin des livres n'est copié.
const Cahier = (() => {
  const M = typeof Musique !== 'undefined' ? Musique : require('./musique.js');
  const L = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }, NAT = [0, 2, 4, 5, 7, 9, 11];
  const POS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
  // 'Eb' devient une note : lettre, altération, hauteur, place sur le cercle.
  function n(s) { const l = L[s[0]], a = s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0; return note({ ...M.ecrire(l, NAT[l] + a) }); }
  const note = x => ({ ...x, pos: x.pc * 7 % 12 });
  const NOMS = POS.map(s => n(s).nom);
  const plus = (r, demi, lettres) => note(M.ecrire((r.l + lettres) % 7, r.pc + demi));
  const place = p => note(n(POS[(p % 12 + 12) % 12]));
  const pas = k => `${Math.abs(k)} pas à ${k > 0 ? 'droite' : 'gauche'}`;
  const liste = a => a.map(x => typeof x === 'string' ? x : x.nom).join(', ');
  const tonique = r => ({ l: r.l, a: r.a, pc: r.pc, nom: r.nom });
  const gammeM = r => [0, 1, 2, 3, 4, 5, 6].map(d => note(M.degre(tonique(r), d)));
  // Nombre de dièses (positif) ou de bémols (négatif) du ton majeur.
  const armure = r => [0, 2, 4, -1, 1, 3, 5][r.l] + 7 * r.a;
  const ORDRE = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
  const alterations = k => Array.from({ length: Math.abs(k) }, (_, i) => k > 0 ? n(ORDRE[i] + '#') : n(ORDRE[6 - i] + 'b'));
  const direArmure = k => k === 0 ? 'rien à la clé' : `${Math.abs(k)} ${k > 0 ? 'dièse' : 'bémol'}${Math.abs(k) > 1 ? 's' : ''}`;
  const montee = (notes, bas = 55) => { let m = bas - 1; return notes.map(x => { m += ((x.pc - m) % 12 + 12) % 12 || 12; while (m > 79) m -= 12; return { midi: m, nom: x.nom }; }); };
  const accord = (r, q) => M.bati(tonique(r), q), pos = a => a.notes.map(x => note(x).pos), son = a => montee(a.notes, 53);

  const INT = { m2: [1, 1, 'seconde mineure'], M2: [2, 1, 'seconde majeure'], m3: [3, 2, 'tierce mineure'], M3: [4, 2, 'tierce majeure'], P4: [5, 3, 'quarte juste'], P5: [7, 4, 'quinte juste'], m6: [8, 5, 'sixte mineure'], M6: [9, 5, 'sixte majeure'], m7: [10, 6, 'septième mineure'], M7: [11, 6, 'septième majeure'] };
  const PAS = { m2: -5, M2: 2, m3: -3, M3: 4, P4: -1, P5: 1, m6: -4, M6: 3, m7: -2, M7: 5 }, INVERSE = { m2: 'M7', M2: 'm7', m3: 'M6', M3: 'm6', P4: 'P5', P5: 'P4', m6: 'M3', M6: 'm3', m7: 'M2', M7: 'm2' };

  // Gammes d'accueil : intervalles et nom de chaque degré.
  const ACCUEIL = {
    maj: { t: 'majeur', p: 'majeurs', i: [0, 2, 4, 5, 7, 9, 11], r: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii'] }, nat: { t: 'mineur naturel', p: 'mineurs naturels', i: [0, 2, 3, 5, 7, 8, 10], r: ['i', 'ii', '♭III', 'iv', 'v', '♭VI', '♭VII'] },
    harm: { t: 'mineur harmonique', p: 'mineurs harmoniques', i: [0, 2, 3, 5, 7, 8, 11], r: ['i', 'ii', '♭III', 'iv', 'V', '♭VI', 'vii'] }, mel: { t: 'mineur mélodique', p: 'mineurs mélodiques', i: [0, 2, 3, 5, 7, 9, 11], r: ['i', 'ii', '♭III', 'IV', 'V', 'vi', 'vii'] }
  };
  function provenance(r, q, g) {
    const G = ACCUEIL[g], Q = M.QUALITES[q].i, out = [];
    G.i.forEach((x, d) => { if (Q.every((y, k) => { const j = d + 2 * k; return G.i[j % 7] + 12 * Math.floor(j / 7) - x === y; })) out.push({ d: G.r[d], ton: plus(r, 12 - x, (7 - d) % 7) }); });
    return out;
  }
  const INSTR = { Ut: [0, 'son réel'], Fa: [1, 'cor en fa'], Sib: [2, 'trompette ou clarinette en si♭'], Mib: [3, 'saxo alto en mi♭'] };

  // Une famille = une compétence. ex : [numéro, page de l'exercice, page de la réponse, ...données du livre].
  const F = [];
  const insec = s => s.replace(/ ([:?!;»])/g, '\u00a0$1');
  const fam = (id, tome, ch, s, t, lecon, geste, ex, faire, hasard) => F.push({ id, tome, ch, s, t: insec(t), lecon: insec(lecon), geste: insec(geste), ex, faire, hasard });
  const tire = a => a[Math.floor(Math.random() * a.length)], ton = () => tire(POS);

  fam('placer', 1, 1, 0, 'Dessiner le cercle', "Do est en haut. À droite, on monte de quinte en quinte. À gauche, on descend. Chaque voisin est à une quinte juste.", 'Joue chaque note à la main gauche, dans l’ordre du cercle.',
    [['1.1', 31, 187, 'F D Eb Ab E F#'], ['1.2', 33, 189, 'C G Bb Eb A Gb'], ['1.3', 35, 191, 'C F Bb A Db Gb'], ['1.4', 37, 193, 'Bb A Ab E Db Cb'], ['1.5', 39, 195, 'F G A Ab E C#']],
    donnes => { const d = donnes.split(' ').map(x => n(x).pos), m = NOMS.map((_, i) => i).filter(i => !d.includes(i));
      return { q: `Des noms manquent. Touche leur place, dans cet ordre : ${liste(m.map(i => NOMS[i]))}.`, rep: m, ordre: true, montrer: d, exp: `De do vers la droite : ${liste(NOMS.slice(0, 7))}. Vers la gauche : fa, si♭, mi♭, la♭, ré♭, sol♭.`, joue: { melodie: montee(m.map(place)) } }; },
    () => [[...POS].sort(() => Math.random() - .5).slice(0, 5).join(' ')]);

  fam('degres', 1, 2, 0, 'Les degrés du ton', "Le IV est à gauche de la tonique, le V à droite. Puis viennent ii, vi, iii et vii, toujours vers la droite. Ce dessin est le même dans tous les tons.", 'Joue I, IV, V, I dans ce ton, un accord par mesure.',
    [['2.1', 44, 198, 'G'], ['2.2', 46, 200, 'Bb'], ['2.3', 48, 202, 'B'], ['2.4', 50, 204, 'Eb']],
    t => { const r = n(t), g = gammeM(r); return { q: `Place les degrés I, ii, iii, IV, V, vi, vii de ${r.nom} majeur, dans cet ordre.`, rep: g.map(x => x.pos), ordre: true, base: r.pos, exp: `${r.nom} majeur : ${liste(g)}. Les 7 notes se suivent sur la moitié du cercle.`, joue: { accords: [0, 3, 4, 0].map(d => son(M.accord(tonique(r), d, 'M'))) } }; }, () => [ton()]);

  fam('armures', 1, 3, 0, 'Dièses et bémols', "Chaque pas à droite ajoute un dièse. Chaque pas à gauche ajoute un bémol. Les dièses arrivent en partant de fa♯ vers la droite, les bémols en partant de si♭ vers la gauche.", 'Joue la gamme à une main, en nommant les notes noires.',
    [['3.1', 53, 207, 'D'], ['3.2', 55, 209, 'B'], ['3.3', 57, 211, 'G'], ['3.4', 59, 213, 'C#'], ['3.5', 61, 215, 'A'], ['3.6', 63, 217, 'F#'], ['3.7', 65, 219, 'E'], ['3.8', 67, 222, 'Eb'], ['3.9', 69, 224, 'Gb'], ['3.10', 71, 226, 'F'], ['3.11', 73, 228, 'Ab'], ['3.12', 75, 230, 'Cb'], ['3.13', 77, 232, 'Db'], ['3.14', 79, 234, 'Bb']],
    t => { const r = n(t), k = armure(r), a = alterations(k); return { q: `Touche les ${k > 0 ? 'dièses' : 'bémols'} de ${r.nom} majeur, dans l'ordre de la clé.`, rep: a.map(x => x.pos), ordre: true, base: r.pos, exp: `${r.nom} majeur a ${direArmure(k)} : ${liste(a)}.`, joue: { melodie: montee([...gammeM(r), r]) } }; }, () => [tire(['G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'])]);

  fam('intervalles', 1, 4, 0, 'Les intervalles', "Les intervalles majeurs et la quinte montent vers la droite. Les mineurs et la quarte montent vers la gauche. Pour descendre, on inverse le sens. Un accord majeur : 4 pas à droite, puis 3 à gauche. Un accord mineur : 3 à gauche, puis 4 à droite.", 'Joue la note de départ, chante l’intervalle, puis vérifie au clavier.',
    [['4.1', 83, 237, 'C', '+M2 -m6'], ['4.2', 85, 239, 'Bb', '+P5 -M2'], ['4.3', 87, 241, 'F', '-M6 -m3'], ['4.4', 89, 243, 'A', '+m6 +M6'], ['4.5', 91, 245, 'G', '-m7 +m7'], ['4.6', 93, 247, 'B', '+P5 -P4'], ['4.7', 95, 249, 'Eb', '+m3 +P5'], ['4.8', 97, 251, 'Eb', '+M3 +P5'], ['4.9', 99, 253, 'D', '+m3 +P5'], ['4.10', 101, 256, 'D', '+M3 +P5'], ['4.11', 103, 258, 'D', '+m3 +P5 +m7'], ['4.12', 105, 260, 'F', '+m3 +P5 +m7'], ['4.13', 107, 262, 'G', '+M3 +P5 +m7'], ['4.14', 109, 265, 'Bb', '+M3 +P5 +M7']],
    (t, l) => { const r = n(t), I = l.split(' ').map(x => { const [d, s, m] = INT[x.slice(1)], h = x[0] === '+'; return { h, k: x.slice(1), m, x: h ? plus(r, d, s) : plus(r, 12 - d, 7 - s) }; });
      return { q: `À partir de ${r.nom}, touche dans l'ordre : ${I.map(i => `la ${i.m} ${i.h ? 'au-dessus' : 'en dessous'}`).join(', puis ')}.`, rep: I.map(i => i.x.pos), ordre: true, base: r.pos, exp: I.map(i => { const p = PAS[i.k] * (i.h ? 1 : -1); return `${i.m[0].toUpperCase() + i.m.slice(1)} ${i.h ? 'au-dessus' : 'en dessous'} : ${i.x.nom}, ${pas(p)}. Renversée, elle devient une ${INT[INVERSE[i.k]][2]}`; }).join('. ') + '.', joue: { melodie: montee([r, ...I.map(i => i.x)]) } }; },
    () => [ton(), tire(['+m3 +P5', '+M3 +P5', '+m3 +P5 +m7', '+M3 +P5 +m7', '+M3 +P5 +M7', '+M2 +M6', '+P4 -m3', '-M2 +m6'])]);

  fam('relatifs', 1, 5, 1, 'Les tons parents', "Le relatif mineur est à 3 pas à droite, avec la même armure. Le relatif supérieur est à 3 pas à gauche : c'est le ton majeur qui partage l'armure du mineur de même nom. Changer entre ces tons sonne naturel.", 'Joue l’accord majeur, puis celui de son relatif mineur : deux notes ne bougent pas.',
    [['5.1', 113, 269, 'D', 'm'], ['5.2', 115, 271, 'Bb', 'm'], ['5.3', 117, 273, 'Db', 'm'], ['5.4', 119, 275, 'F', 'm'], ['5.5', 121, 277, 'G', 'm'], ['5.6', 123, 279, 'B', 'm'], ['5.7', 125, 281, 'B', 's'], ['5.8', 127, 283, 'A', 's'], ['5.9', 129, 285, 'G', 's'], ['5.10', 131, 287, 'F', 's'], ['5.11', 133, 289, 'Eb', 's'], ['5.12', 135, 291, 'Bb', 'ms'], ['5.13', 137, 293, 'Ab', 'ms'], ['5.14', 139, 296, 'D', 'ms'], ['5.15', 141, 298, 'E', 'ms'], ['5.16', 143, 301, 'F#', 'ms']],
    (t, w) => { const r = n(t), m = plus(r, 9, 5), s = plus(r, 3, 2), k = armure(r), A = [...w].map(c => c === 'm' ? m : s), ks = armure(s);
      return { q: `${r.nom} majeur : touche ${[...w].map(c => c === 'm' ? 'son relatif mineur' : 'son relatif supérieur').join(', puis ')}.`, rep: A.map(x => x.pos), ordre: true, base: r.pos, exp: `${w.includes('m') ? `Relatif mineur : ${m.nom} mineur, ${direArmure(k)} comme ${r.nom} majeur.${w.length > 1 ? ' ' : ''}` : ''}${w.includes('s') ? `Relatif supérieur : ${s.nom} majeur, ${Math.abs(ks) > 7 ? 'à écrire autrement' : direArmure(ks)}. ${r.nom} mineur a la même armure que lui.` : ''}`, joue: { accords: [son(accord(r, 'M')), ...[...w].map(c => son(c === 'm' ? accord(m, 'm') : accord(s, 'M')))] } }; }, () => [ton(), tire(['m', 's', 'ms'])]);

  fam('origineM', 2, 11, 1, "D'où vient cet accord ? Tons majeurs", "Un accord majeur vit dans 3 tons : le sien, celui de droite et celui de gauche. Un accord mineur vit 2, 3 ou 4 pas à gauche. Un accord 7 n'a qu'un seul ton : 1 pas à gauche. C'est la clé pour trouver le ton d'un chant à l'oreille.", 'Joue l’accord, puis la tonique du ton trouvé : écoute s’il « rentre à la maison ».',
    [['11maj.1', 132, 287, 'Db', 'M'], ['11maj.2', 134, 289, 'A', 'M'], ['11maj.3', 136, 292, 'F', 'M'], ['11maj.4', 138, 294, 'E', 'maj7'], ['11maj.5', 140, 296, 'Eb', 'maj7'], ['11maj.6', 142, 298, 'D', 'maj7'], ['11maj.7', 144, 300, 'D', '7'], ['11maj.8', 146, 302, 'Ab', '7'], ['11maj.9', 148, 304, 'Bb', '7'], ['11maj.10', 150, 306, 'G', 'm7'], ['11maj.11', 152, 308, 'Eb', 'm7'], ['11maj.12', 154, 310, 'E', 'm'], ['11maj.13', 156, 312, 'E', 'd'], ['11maj.14', 158, 314, 'G', 'd'], ['11maj.15', 160, 316, 'A', 'm7b5']],
    (t, q) => origine(t, q, 'maj'), () => [ton(), tire(['M', 'M', 'm', 'm7', '7', 'maj7', 'd'])]);
  function origine(t, q, g) {
    const r = n(t), a = accord(r, q), P = provenance(r, q, g), T = ACCUEIL[g].t;
    let plusLoin = '';
    if (q === '7b9') { const d = [4, 7, 10, 13].map(x => place((r.pc + x) * 7)); plusLoin = ` Sans la basse, c'est ${plus(r, 4, 2).nom}°7. Il mène aussi en ${liste([3, 6, 9].map(x => place(P[0].ton.pos + x)))} mineur.`; }
    return { q: `L'accord ${a.nom} (${liste(a.notes)}). Touche ${P.length > 1 ? `les ${P.length} tons ${ACCUEIL[g].p}` : `le seul ton ${T}`} où il existe.`, rep: P.map(x => x.ton.pos), base: r.pos, exp: P.map(x => `Degré ${x.d} de ${x.ton.nom} ${T}`).join('. ') + '.' + plusLoin, joue: { accords: P.flatMap(x => [son(a), son(accord(x.ton, g === 'maj' ? 'M' : 'm'))]).slice(0, 6) } };
  }

  fam('transposer', 3, 13, 1, 'Jouer avec les autres musiciens', "Le piano joue en son réel. Pour écrire la partie d'un instrument, avance sur le cercle : cor en fa, 1 pas à droite. Trompette ou clarinette en si♭, 2 pas. Saxo alto en mi♭, 3 pas. Pour revenir au piano, recule d'autant.", 'Joue I, IV, V, I au piano dans le ton réel du morceau.',
    [['13.1', 158, 335, 'Eb', 'Ut', 'Fa'], ['13.2', 160, 337, 'D', 'Ut', 'Sib'], ['13.3', 162, 339, 'Ab', 'Ut', 'Mib'], ['13.4', 164, 342, 'D', 'Mib', 'Ut'], ['13.5', 166, 344, 'A', 'Sib', 'Ut'], ['13.6', 168, 346, 'F', 'Fa', 'Ut'], ['13.7', 170, 348, 'G', 'Ut', 'Sib'], ['13.8', 172, 351, 'Bb', 'Sib', 'Fa'], ['13.9', 175, 355, 'Bb', 'Sib', 'Mib'], ['13.10', 177, 357, 'C', 'Sib', 'Mib'], ['13.11', 179, 360, 'A', 'Mib', 'Sib'], ['13.12', 181, 362, 'Bb', 'Mib', 'Sib'], ['13.13', 183, 365, 'C', 'Mib', 'Fa'], ['13.14', 185, 368, 'G', 'Sib', 'Fa']],
    (t, de, a) => { const r = n(t), k = INSTR[a][0] - INSTR[de][0], x = place(r.pos + k), u = place(r.pos - INSTR[de][0]); return { q: `Partition en ${r.nom} majeur, pour : ${INSTR[de][1]}. Touche le ton à écrire pour : ${INSTR[a][1]}.`, rep: [x.pos], base: r.pos, exp: `${pas(k)} : ${x.nom} majeur. Le piano, lui, joue en ${u.nom} majeur.`, joue: { accords: [0, 3, 4, 0].map(d => son(M.accord(tonique(u), d, 'M'))) } }; },
    () => { const [a, b] = Object.keys(INSTR).sort(() => Math.random() - .5); return [ton(), a, b]; });

  fam('triton', 1, 6, 2, 'Le triton', "La note d'en face, à l'autre bout du cercle. Le triton est la tension d'un accord 7 : il pousse vers la résolution.", 'Joue les deux notes ensemble, puis referme d’un demi-ton de chaque côté.',
    [['6.1', 147, 305, 'G'], ['6.2', 149, 307, 'B'], ['6.3', 151, 309, 'Ab'], ['6.4', 153, 311, 'E'], ['6.5', 155, 313, 'D'], ['6.6', 157, 315, 'A']],
    t => { const r = n(t), x = place(r.pos + 6); return { q: `Touche la note à un triton de ${r.nom}.`, rep: [x.pos], base: r.pos, exp: `En face de ${r.nom} : ${x.nom}. 6 demi-tons dans les deux sens.`, joue: { accords: [montee([r, x])] } }; }, () => [ton()]);

  fam('pentam', 2, 10, 2, 'Pentatonique mineure', "5 notes qui se suivent sur le cercle : la tonique, 1 pas à droite et 3 pas à gauche. Ce sont les notes du relatif majeur.", 'Joue ces 5 notes à droite sur l’accord mineur tenu à gauche.',
    [['10.13', 103, 254, 'D'], ['10.14', 105, 257, 'B'], ['10.15', 107, 259, 'Bb']], t => gamme(t, 'pentam', 'Pentatonique mineure', r => `1 pas à droite, 3 pas à gauche. Mêmes notes que ${plus(r, 3, 2).nom} pentatonique majeur`), () => [ton()]);
  function gamme(t, g, nomG, astuce) { const r = n(t), G = M.GAMMES[g], x = G.i.map((d, k) => plus(r, d, G.s[k])); return { q: `${nomG} de ${r.nom} : touche ses ${x.length} notes. Commence par la tonique.`, rep: x.map(y => y.pos), premier: true, base: r.pos, exp: `${liste(x)}. ${astuce(r)}.`, joue: { melodie: montee([...x, r]) } }; }

  fam('blues', 2, 10, 2, 'Gamme blues', "La pentatonique mineure, plus la note d'en face : la note bleue, à un triton de la tonique.", 'Improvise 4 mesures, en passant vite sur la note bleue.',
    [['10.22', 121, 276, 'F'], ['10.23', 123, 279, 'G'], ['10.24', 125, 281, 'E'], ['10.25', 127, 283, 'Eb']], t => gamme(t, 'blues', 'Gamme blues', r => `La note bleue est en face : ${place(r.pos + 6).nom}`), () => [ton()]);

  fam('dim7', 1, 7, 2, 'Accord diminué', "4 notes à angle droit : une croix sur le cercle. Il n'existe que 3 accords diminués différents. Il sert de passage entre deux accords.", 'Joue-le, puis monte chaque note d’un demi-ton : tu en trouves un autre.',
    [['7.1', 162, 319, 'G'], ['7.2', 164, 321, 'F'], ['7.3', 166, 323, 'Eb']], t => { const r = n(t), x = [0, 3, 6, 9].map(d => place((r.pc + d) * 7)); return { q: `Touche les 4 notes de ${r.nom}°7.`, rep: x.map(y => y.pos), base: r.pos, exp: `${liste([r, ...x.slice(1)])}. Les mêmes notes forment aussi ${x.slice(1).map(y => y.nom + '°7').join(', ')}.`, joue: { accords: [montee([r, ...x.slice(1)])] } }; }, () => [ton()]);

  fam('dim9', 1, 7, 2, 'Du diminué à la dominante', "Un accord diminué est un accord 7♭9 sans sa basse. Ajoute une basse une tierce majeure sous l'une de ses notes : 4 pas à gauche. Tu as donc 4 portes de sortie.", 'Garde l’accord diminué à droite. Change seulement la basse à gauche.',
    [['7.4', 171, 326, 'A'], ['7.5', 173, 329, 'F'], ['7.6', 175, 331, 'G']], t => { const r = n(t), b = plus(r, 8, 5), x = [0, 3, 6, 9].map(d => place((b.pc + d) * 7)); return { q: `${r.nom}°7 est le haut d'un accord 7♭9. Touche sa basse la plus directe, puis les 3 autres basses possibles.`, rep: x.map(y => y.pos), premier: true, base: r.pos, exp: `Une tierce majeure sous ${r.nom} : ${b.nom}. ${x.map(y => `${y.nom}7♭9 mène en ${place(y.pos - 1).nom} mineur`).join('. ')}.`, joue: { accords: [son(accord(b, '7b9')), son(accord(place(b.pos - 1), 'm'))] } }; }, () => [ton()]);

  fam('aug', 1, 7, 2, 'Accord augmenté', "3 notes à égale distance : un triangle sur le cercle, de 4 pas en 4 pas. Il n'en existe que 4.", 'Joue majeur, augmenté, puis l’accord du IV : écoute la montée.',
    [['7.7', 177, 334, 'G'], ['7.8', 179, 336, 'F#'], ['7.9', 181, 338, 'Ab'], ['7.10', 183, 340, 'F']], t => { const r = n(t), a = accord(r, 'aug'); return { q: `Touche les 3 notes de ${r.nom} aug.`, rep: pos(a), base: r.pos, exp: `${liste(a.notes)}. La quinte juste monte d'un demi-ton.`, joue: { accords: [son(accord(r, 'M')), son(a), son(accord(place(r.pos - 1), 'M'))] } }; }, () => [ton()]);

  const chemin = (t, degs, quals, nomP, mineur) => { const r = n(t), g = gammeM(r), A = degs.map((d, i) => accord(g[d], quals[i])); return { q: `${nomP} en ${r.nom} ${mineur ? 'mineur' : 'majeur'} : touche les fondamentales dans l'ordre.`, rep: degs.map(d => g[d].pos), ordre: true, base: r.pos, exp: `${A.map(a => a.nom).join(' → ')}. Pars ${pas(degs.length - 1)}, puis reviens d'un pas à la fois.`, joue: { accords: A.map(son) } }; };
  fam('251', 2, 9, 3, 'ii V I en majeur', "La progression reine. Pars 2 pas à droite de la tonique, puis reviens un pas à la fois. La basse descend de quinte en quinte.", 'Joue-la avec l’enchaînement doux : la main droite bouge à peine.',
    [['9.1', 52, 190, 'D'], ['9.2', 54, 192, 'Bb'], ['9.3', 56, 194, 'Ab'], ['9.4', 58, 196, 'G'], ['9.5', 60, 198, 'F#']], t => chemin(t, [1, 4, 0], ['m7', '7', 'maj7'], 'ii V I'), () => [ton()]);
  fam('251m', 2, 9, 3, 'ii V i en mineur', "Même chemin sur le cercle, autres couleurs : demi-diminué, puis 7♭9, puis mineur.", 'Joue la version majeure, puis la mineure. Compare les couleurs.',
    [['9.6', 62, 200, 'F'], ['9.7', 64, 202, 'Eb'], ['9.8', 66, 204, 'B']], t => chemin(t, [1, 4, 0], ['m7b5', '7b9', 'mM7'], 'ii V i', true), () => [ton()]);
  fam('6251', 2, 9, 3, 'vi ii V I et iii vi ii V I', "On part plus loin à droite : 3 pas pour vi, 4 pas pour iii. Le retour est toujours le même.", 'Joue-la en boucle entre deux couplets, comme transition.',
    [['9.9', 69, 207, 'Bb', 4], ['9.10', 71, 209, 'A', 4], ['9.11', 73, 211, 'Db', 5], ['9.12', 75, 213, 'E', 5]], (t, k) => chemin(t, [2, 5, 1, 4, 0].slice(5 - k), ['m7', 'm7', 'm7', '7', 'maj7'].slice(5 - k), k === 4 ? 'vi ii V I' : 'iii vi ii V I'), () => [ton(), tire([4, 5])]);
  fam('substitution', 2, 8, 3, 'Remplacer par le triton', "Deux accords 7 qui se font face sur le cercle ont le même triton. On peut donc remplacer V7 par celui d'en face. La basse descend alors par demi-tons.", 'Joue ii V I, puis ii ♭II I. Écoute la basse glisser.',
    [['8.1', 25, 163, 'A'], ['8.2', 27, 165, 'E'], ['8.3', 29, 167, 'Bb'], ['8.4', 31, 169, 'F'], ['8.5', 33, 171, 'F#'], ['8.6', 35, 173, 'Ab']],
    t => { const r = n(t), I = plus(r, 10, 6), V = plus(I, 7, 4), s = place(V.pos + 6); return { q: `ii V I commence par ${r.nom}m7. Remplace V par sa substitution, puis touche les 3 fondamentales dans l'ordre.`, rep: [r.pos, s.pos, I.pos], ordre: true, base: r.pos, exp: `Avant : ${r.nom}m7 → ${V.nom}7 → ${I.nom}maj7. Après : ${r.nom}m7 → ${s.nom}7 → ${I.nom}maj7. ${s.nom} est en face de ${V.nom}.`, joue: { accords: [son(accord(r, 'm7')), son(accord(s, '7')), son(accord(I, 'maj7'))] } }; }, () => [ton()]);
  fam('bartok', 2, 8, 3, 'Les 4 dominantes de Bartók', "Une fonction, 4 pôles en croix. Autour de V, on trouve ♭II en face, puis ♭VII et iii sur l'autre axe. ♭VII7 vers I sonne très bien dans la louange et le gospel.", 'Joue chaque dominante, puis l’accord I. Garde celle que tu préfères.',
    [['8.7', 39, 176, 'A'], ['8.8', 41, 178, 'F'], ['8.9', 43, 180, 'Eb'], ['8.10', 45, 182, 'Db'], ['8.11', 47, 184, 'B'], ['8.12', 49, 186, 'D']],
    t => { const r = n(t), V = plus(r, 7, 4), x = [0, 6, 3, 9].map(k => place(V.pos + k)); return { q: `En ${r.nom} majeur, touche la dominante V, puis les 3 autres pôles de dominante.`, rep: [V.pos, ...x.slice(1).map(y => y.pos)], premier: true, base: r.pos, exp: `V : ${V.nom}. ♭II : ${plus(r, 1, 1).nom}. iii : ${plus(r, 4, 2).nom}. ♭VII : ${plus(r, 10, 6).nom}.`, joue: { accords: [son(accord(V, '7')), son(accord(r, 'M')), son(accord(x[3], '7')), son(accord(r, 'M'))] } }; }, () => [ton()]);

  fam('pentaM', 2, 10, 0, 'Pentatonique majeure', "La tonique et les 4 notes suivantes à droite sur le cercle. Aucune note n'est dissonante : parfait pour répondre entre deux phrases d'un chant.", 'Tiens l’accord à gauche. Joue 3 de ces notes à droite, comme une réponse.',
    [['10.10', 97, 247, 'G'], ['10.11', 99, 249, 'F'], ['10.12', 101, 251, 'Ab']], t => gamme(t, 'pentaM', 'Pentatonique majeure', () => '5 places qui se suivent vers la droite'), () => [ton()]);
  fam('dansM', 2, 10, 4, 'Quelles pentatoniques dans ce ton ?', "Dans un ton majeur, 3 pentatoniques majeures sonnent juste : sur I, IV et V. Pour improviser sur ii V I, celle de V évite les notes gênantes.", 'Improvise sur ii V I avec la pentatonique du V.',
    [['10.16', 109, 263, 'A'], ['10.17', 111, 265, 'Bb'], ['10.18', 113, 267, 'Db']], t => { const r = n(t), x = [r, plus(r, 5, 3), plus(r, 7, 4)]; return { q: `En ${r.nom} majeur, touche les 3 toniques des pentatoniques majeures qui restent dans le ton.`, rep: x.map(y => y.pos), base: r.pos, exp: `I, IV et V : ${liste(x)}. Trois voisins sur le cercle.`, joue: { melodie: montee([0, 2, 4, 7, 9].map(d => place((x[2].pc + d) * 7))) } }; }, () => [ton()]);
  fam('dansm', 2, 10, 4, 'Pentatonique dans le mineur mélodique', "Une seule pentatonique majeure tient dans le mineur mélodique : celle du 4e degré, 1 pas à gauche.", 'Tiens l’accord mineur à gauche et joue cette pentatonique à droite.',
    [['10.19', 115, 269, 'D'], ['10.20', 117, 271, 'F'], ['10.21', 119, 273, 'Eb']], t => { const r = n(t), x = plus(r, 5, 3); return { q: `En ${r.nom} mineur mélodique, touche la tonique de la seule pentatonique majeure dans le ton.`, rep: [x.pos], base: r.pos, exp: `Le 4e degré : ${x.nom} pentatonique majeur. Mêmes notes que ${plus(r, 2, 1).nom} pentatonique mineur.`, joue: { melodie: montee([0, 2, 4, 7, 9].map(d => place((x.pc + d) * 7))) } }; }, () => [ton()]);
  const cles = l => l.split(' ').map(x => x.split(','));
  const suite = (pre, l, p, pr) => l.map(([t, q], i) => [`${pre}.${i + 1}`, p[i], pr[i], t, q]);
  const pages = (a, b, k = 2) => Array.from({ length: b }, (_, i) => a + k * i);
  fam('origineN', 3, 11, 4, 'Origine en mineur naturel', "Mêmes accords que le relatif majeur, avec d'autres numéros : majeurs sur ♭III, ♭VI et ♭VII, mineurs sur i, iv et v.", 'Joue l’accord, puis l’accord mineur du ton trouvé.',
    suite('11nat', cles('Bb,M Ab,M E,M E,maj7 Db,maj7 F,maj7 Ab,7 Eb,7 D,7 Bb,m A,m7 G,m G,d F#,m7b5 Bb,m7b5'), pages(24, 15), pages(190, 15)), (t, q) => origine(t, q, 'nat'), () => [ton(), tire(['M', 'm', 'm7', '7', 'maj7', 'm7b5'])]);
  fam('origineH', 3, 11, 5, 'Origine en mineur harmonique', "La 7e note monte d'un demi-ton. Cela crée un V7♭9, un accord diminué sur vii et un accord augmenté sur ♭III. Un 7♭9 annonce presque toujours ce mineur.", 'Joue l’accord, puis sa résolution en mineur.',
    suite('11harm', cles('Ab,m E,mM7 Bb,mM7 Eb,m C,m7 G,m7 Ab,maj7 Db,maj7 Eb,maj7 F,aug Ab,maj75 C,maj75 Bb,d A,d F,d A,m7b5 G,m7b5 D,d7 F,d7 A,7b9 G,7b9 F,7b9'), pages(56, 22), [...pages(221, 21), 262, 266].filter(x => x !== 261)), (t, q) => origine(t, q, 'harm'), () => [ton(), tire(['m', 'mM7', 'm7', 'maj7', 'aug', 'd7', '7b9', 'm7b5'])]);
  fam('origineMel', 3, 11, 5, 'Origine en mineur mélodique', "Seule la tierce reste mineure. On y trouve deux accords 7, sur IV et V, et deux demi-diminués, sur vi et vii. C'est le mineur du jazz.", 'Joue l’accord et improvise avec la gamme du ton trouvé.',
    suite('11mel', cles('D,m F,m G,7 Ab,7 Eb,M A,M B,d A,d Bb,mM7 E,mM7 G,m7 Bb,m7 D,m7b5 F#,m7b5 Ab,aug D,maj75'), pages(102, 16), pages(271, 16)), (t, q) => origine(t, q, 'mel'), () => [ton(), tire(['m', '7', 'M', 'mM7', 'm7', 'm7b5', 'aug'])]);

  const quartes = (r, l) => l.split('').reduce((a, c) => [...a, c === 'j' ? place(a.at(-1).pos - 1) : place(a.at(-1).pos + 6)], [r]);
  fam('quartes', 3, 12, 5, 'Accords en quartes', "Au lieu d'empiler des tierces, on empile des quartes : 1 pas à gauche chaque fois. Une quarte augmentée traverse le cercle. Son ouvert, moderne.", 'Joue-le à droite sur une basse tenue. Déplace-le d’un ton, puis reviens.',
    [['12.1', 135, 304, 'A F Db', 'jj'], ['12.2', 137, 306, 'B', 'jjj'], ['12.3', 139, 308, 'G', 'jaj'], ['12.4', 141, 310, 'F', 'jja'], ['12.5', 143, 313, 'A', 'jjjj']],
    (t, l) => { const G = t.split(' ').map(x => quartes(n(x), l)); return { q: `${G.length > 1 ? 'Construis ces accords, l’un après l’autre' : 'Construis l’accord en quartes'} : départ ${liste(G.map(g => g[0]))}, puis ${[...l].map(c => c === 'j' ? 'quarte juste' : 'quarte augmentée').join(', ')}.`, rep: G.flat().map(x => x.pos), ordre: true, base: G[0][0].pos, exp: G.map(g => liste(g)).join('. ') + '.' + (l === 'jjjj' ? ` Ce sont les notes de ${G[0][4].nom} pentatonique majeur.` : ''), joue: { accords: G.map(g => montee(g, 53)) } }; }, () => [ton(), tire(['jj', 'jjj', 'jjjj'])]);
  fam('quartesP', 3, 12, 5, 'Quartes et pentatoniques', "Les 5 notes d'une pentatonique majeure, lues à l'envers sur le cercle, donnent un accord de 5 quartes justes.", 'Joue la pentatonique, puis l’accord en quartes : mêmes notes.',
    [['12.6', 145, 316, 'Ab', 4], ['12.7', 147, 318, 'D', 3], ['12.8', 149, 320, 'Db', 0]], (t, d) => { const r = gammeM(n(t))[d], x = [0, 1, 2, 3, 4].map(k => place(r.pos + k)); return { q: `Pentatonique majeure sur le degré ${['I', '', '', 'IV', 'V'][d]} de ${n(t).nom} majeur : touche ses 5 notes, la tonique d'abord.`, rep: x.map(y => y.pos), premier: true, base: n(t).pos, exp: `Tonique ${r.nom}. En quartes, de bas en haut : ${liste([...x].reverse())}.`, joue: { accords: [montee([...x].reverse(), 53)] } }; }, () => [ton(), tire([0, 3, 4])]);
  fam('quartesT', 3, 12, 5, 'Des quartes aux tons entiers', "Dans un accord de 6 quartes, 3 notes forment un triangle avec le départ. Déplace les 3 autres d'un demi-ton : tu obtiens la gamme par tons entiers.", 'Joue l’accord, déplace les 3 notes, puis résous sur un accord majeur.',
    [['12.9', 151, 323, 'E', 1], ['12.10', 153, 329, 'G', 0], ['12.11', 155, 331, 'F', 1]], (t, k) => { const x = quartes(n(t), 'jjjjj'), b = x.filter((_, i) => i % 2 === k), f = b.map(y => place((y.pc + (k ? 1 : 11)) * 7)); return { q: `6 quartes depuis ${x[0].nom} : ${liste(x)}. Touche les 3 notes à ${k ? 'monter' : 'baisser'} d'un demi-ton pour obtenir une gamme par tons entiers${k ? ` qui garde ${x[0].nom}` : ` qui garde ${x[1].nom}`}.`, rep: b.map(y => y.pos), base: x[0].pos, exp: b.map((y, i) => `${y.nom} devient ${f[i].nom}`).join('. ') + '.', joue: { accords: [montee(x, 53)] } }; }, () => [ton(), tire([0, 1])]);
  fam('tons', 2, 10, 5, 'Gamme par tons entiers', "6 notes, une place sur deux. Il n'en existe que 2. Deux triangles emboîtés. Elle flotte et prépare un changement de ton.", 'Joue-la en montant sur un accord 7 augmenté.',
    [['10.1', 78, 217, 'E'], ['10.2', 80, 219, 'Eb']], t => gamme(t, 'tons', 'Gamme par tons entiers', () => 'De 2 pas en 2 pas'), () => [ton()]);
  fam('dim', 2, 10, 5, 'Gammes diminuées', "8 notes : deux accords diminués emboîtés, deux croix. Ton puis demi-ton : croix sur I et sur IV. Demi-ton puis ton : croix sur I et sur V.", 'Joue la version demi-ton puis ton sur un accord 7♭9.',
    [['10.3', 83, 222, 'A', 'T'], ['10.4', 85, 225, 'D#', 'T'], ['10.5', 87, 227, 'Bb', 'T'], ['10.6', 89, 230, 'A', 'D'], ['10.7', 91, 232, 'D#', 'D'], ['10.8', 93, 234, 'Bb', 'D'], ['10.9', 95, 236, 'A', 'TD']],
    (t, w) => { const r = n(t), x = k => [0, 3, 6, 9].map(d => place((r.pc + d + k) * 7)); if (w === 'TD') return { q: `Compare les deux gammes diminuées de ${r.nom}. Touche les 4 notes qu'elles ont en commun.`, rep: x(0).map(y => y.pos), base: r.pos, exp: `L'accord ${r.nom}°7 : ${liste(x(0))}. La première ajoute la croix du IV, la seconde celle du V.`, joue: { accords: [montee(x(0))] } };
      const y = M.GAMMES[w === 'T' ? 'dimT' : 'dimD'].i.map(d => place((r.pc + d) * 7)); return { q: `Gamme diminuée de ${r.nom}, ${w === 'T' ? 'ton puis demi-ton' : 'demi-ton puis ton'} : touche ses 8 notes. Commence par la tonique.`, rep: y.map(z => z.pos), premier: true, base: r.pos, exp: `${liste([r, ...y.slice(1)])}. Deux croix : ${r.nom}°7 et ${place(r.pos + (w === 'T' ? -1 : 1)).nom}°7.`, joue: { melodie: montee(y) } }; }, () => [ton(), tire(['T', 'D', 'TD'])]);

  const cle = num => num.replace('.', '-');
  const TOUS = F.flatMap(f => f.ex.map(e => ({ f, num: e[0], cle: cle(e[0]), page: e[1], reponse: e[2], p: e.slice(3) })));
  const PAR = Object.fromEntries(TOUS.map(e => [e.cle, e]));
  // Exercice du livre, ou même exercice dans un autre ton.
  function poser(k, varie) { const e = PAR[k]; let p = e.p; if (varie) for (let i = 0; i < 8 && String(p) === String(e.p); i++) p = e.f.hasard(); const x = e.f.faire(...p); return { ...x, q: insec(x.q), exp: insec(x.exp), cle: k, num: e.num, f: e.f, varie: String(p) !== String(e.p), page: e.page, reponse: e.reponse }; }
  function juger(x, choix) {
    if (choix.length !== x.rep.length) return false;
    if (x.ordre) return x.rep.every((r, i) => r === choix[i]);
    return (!x.premier || choix[0] === x.rep[0]) && new Set(choix).size === choix.length && choix.every(c => x.rep.includes(c));
  }
  return { F, TOUS, PAR, NOMS, poser, juger, provenance, note: n };
})();
if (typeof module !== 'undefined') module.exports = Cahier;
