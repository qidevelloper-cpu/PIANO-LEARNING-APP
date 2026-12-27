// Idées pour un chant : accords de passage, arpèges et phrases pentatoniques. Théorie pure, testable avec Node.
const Idees = (() => {
  const N = typeof module !== 'undefined' && typeof Musique === 'undefined', M = N ? require('./musique.js') : Musique, A = N ? require('./accords.js') : Accords;
  const mod = x => ((x % 12) + 12) % 12, mineur = q => M.QUALITES[q].i.includes(3);
  // Écrit un accord d'un chant avec nos noms : « Re » devient Ré.
  const propre = s => M.transposer(String(s).trim(), 0, /♭|[A-Gi]b/.test(s));
  // Accord prêt à jouer : ses notes, et la basse de la main gauche.
  function accord(s) { const x = A.lire(propre(s)); if (!x) return null; const a = A.faire(x.pc, x.q); return { ...a, s: propre(s), pc: x.pc, q: x.q, basse: x.basse ?? x.pc }; }
  const memo = l => l.map(propre).join(' ');

  /* Accords de passage entre deux accords. Chaque idée : symbole, titre, raison. Les plus douces d'abord. */
  function passages(s1, s2, ton) {
    const a = accord(s1), b = accord(s2); if (!a || !b) return [];
    const t = ton ? M.hauteur(ton) : null, bem = t ? M.enBemols(t.pc) : false, nom = pc => M.transposer('Do', mod(pc), bem), l = [], ma = mineur(a.q), mb = mineur(b.q), monte = mod(b.pc - a.pc), un = A.faire(a.pc, a.q).notes[0].nom;
    const ajoute = (s, titre, dit) => { const x = accord(s); if (x && !l.some(y => y.s === s) && s !== a.s && s !== b.s) l.push({ s, titre, dit, accord: x }); };
    const gamme = t ? [0, 2, 4, 5, 7, 9, 11].map(x => mod(x + t.pc)) : null, dedans = pc => !gamme || gamme.includes(mod(pc));
    if (monte === 0) {
      if (!ma) { ajoute(un + 'sus4', 'Suspendu', `Une seule touche monte : ${A.faire(a.pc, a.q).notes[1].nom} va sur ${A.faire(a.pc, 'sus').notes[1].nom}, puis revient. Doux, bon pour la prière.`); ajoute(nom(a.pc + 5) + '/' + un, 'Aller et retour', `${nom(a.pc + 5)} avec la basse de ${un}. La basse reste, la main droite bouge.`); }
      else ajoute(un + 'm7', 'Septième', 'Ajoute une note à l’accord. Il devient plus chaud.');
      return l;
    }
    const dom = mod(b.pc + 7);
    if (dom === a.pc && !ma) ajoute(un + '7', 'Septième', `Ajoute ${A.faire(a.pc, '7').notes[3].nom} à ${a.s} : il pousse vers ${b.s}.`);
    if (monte === 5 && !ma) ajoute(un + '/' + A.faire(a.pc, 'M').notes[1].nom, 'Basse qui monte', `La basse joue ${un}, ${A.faire(a.pc, 'M').notes[1].nom}, ${nom(b.pc)}.`);
    if (monte === 2) ajoute(M.transposer('Do', mod(a.pc + 1), false) + '°7', 'Diminué', `La basse monte touche par touche : ${un}, ${M.transposer('Do', mod(a.pc + 1), false)}, ${nom(b.pc)}.`);
    if (monte === 10) { const pc = mod(a.pc - 1); ajoute(nom(pc) + (mb ? 'm' : ''), 'Glissé', `Le même accord glisse d’une touche : ${un}, ${nom(pc)}, ${nom(b.pc)}. Joue-le très court.`); }
    if (monte === 8 || monte === 9) { const x = [1, 2].map(d => mod(a.pc - d)).find(pc => dedans(pc) && pc !== b.pc) ?? mod(a.pc - 2); ajoute(a.s.split('/')[0] + '/' + nom(x), 'Basse qui descend', `La main droite reste sur ${a.s}. La basse descend : ${un}, ${nom(x)}, ${nom(b.pc)}.`); }
    if (monte === 7) { const x = mod(b.pc + (mb ? 3 : 4)); ajoute(b.s.split('/')[0] + '/' + A.faire(b.pc, b.q).notes[1].nom, 'Basse douce', `${b.s} arrive d’abord avec ${A.faire(b.pc, b.q).notes[1].nom} à la basse, puis avec ${nom(b.pc)}. ${x === mod(a.pc - 1) ? 'La basse descend d’une touche.' : ''}`.trim()); }
    if ((dom !== a.pc || ma) && b.q !== 'd') ajoute(nom(dom) + '7', 'Dominante', `${nom(dom)}7 appelle ${b.s}. Plus fort, couleur gospel.`);
    if (!mb) ajoute(nom(b.pc) + 'sus4', 'Retard', `${b.s} se fait attendre : joue ${nom(b.pc)}sus4, puis ${b.s}.`);
    if (mb && monte !== 2) { const pc = mod(b.pc - 1); ajoute(M.transposer('Do', pc, false) + '°7', 'Diminué', `La basse est une touche sous ${b.s}. Tendu, puis détendu.`); }
    return l.slice(0, 4);
  }

  /* Arpèges : [place dans l'accord, octave, moment en temps]. La durée suit le nombre de temps de l'accord. */
  const ARPEGES = {
    calme: { main: 'G', t: 'Calme', dit: 'Une touche par temps. Bien pour la prière.', pas: 1, l: [[0, 0], [2, 0], [0, 1], [1, 1]] },
    berceuse: { main: 'G', t: 'Berceuse', dit: 'Deux touches par temps, sans forcer. Bien pour un chant lent.', pas: .5, l: [[0, 0], [2, 0], [0, 1], [2, 0]] },
    monte: { main: 'D', t: 'Qui monte', dit: 'Deux touches par temps, puis redescends. Bien pour le refrain.', pas: .5, l: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 0], [1, 0]] },
    brise: { main: 'D', t: 'Brisé', dit: 'Grave, aigu, milieu, aigu. Une allure de classique.', pas: .5, l: [[0, 0], [2, 0], [1, 0], [2, 0]] }
  };
  // Notes d'un arpège pour un accord, dans l'ordre. Main gauche à partir du Do grave d'un clavier de 61 touches.
  function arpege(id, a) {
    const P = ARPEGES[id], n = a.notes, bas = P.main === 'G' ? 36 + a.pc : (a.pc < 5 ? 60 : 48) + a.pc; let x = 0; const m = n.map((y, i) => { if (i) x += mod(y.pc - n[i - 1].pc); return bas + x; });
    return P.l.map(([i, o]) => ({ midi: m[i] + 12 * o, nom: n[i].nom }));
  }

  /* Phrases sur la pentatonique du ton : [note de la gamme de 5, octave], durées en temps. */
  const PHRASES = [
    { id: 'monte', t: 'Qui monte', dit: 'Joue-la quand la voix se tait. Elle finit sur la maison.', M: [2, 3, 4, 5], m: [1, 2, 3, 5], d: [.5, .5, 1, 2] },
    { id: 'descend', t: 'Plus douce', dit: 'Elle descend vers la maison. Bien pour finir.', M: [4, 3, 2, 0], m: [3, 2, 1, 0], d: [.5, .5, 1, 2] },
    { id: 'question', t: 'Question', dit: 'Elle reste en l’air : la voix répond après.', M: [0, 1, 2, 3], m: [0, 1, 2, 3], d: [.5, .5, 1, 2] },
    { id: 'tourne', t: 'Qui tourne', dit: 'Elle tourne autour d’une note, comme en gospel.', M: [3, 4, 3, 2, 1, 0], m: [3, 4, 3, 2, 1, 0], d: [.5, .5, .5, .5, .5, 1.5] }
  ];
  function penta(ton, min) { const t = M.hauteur(ton), u = M.TONS.find(x => x.pc === mod(t.pc + (min ? 3 : 0))), g = M.gamme(u, 'pentaM').slice(0, 5); const i = min ? 4 : 0, l = [...g.slice(i), ...g.slice(0, i)]; let x = 60 + l[0].midi % 12; if (x > 67) x -= 12; return l.map((n, k) => { if (k) x += mod(n.midi - l[k - 1].midi); return { midi: x, nom: n.nom }; }).concat({ midi: x + mod(l[0].midi - l[4].midi), nom: l[0].nom }); }
  function phrase(id, ton, min) { const p = PHRASES.find(x => x.id === id), g = penta(ton, min); return p[min ? 'm' : 'M'].map((i, k) => ({ ...g[i], d: p.d[k] })); }

  /* Partition jouable. l : accords d'un passage ; o.temps : temps par accord ; o.idees : { indice: symbole } ; o.g, o.d : arpèges ; o.phrase : notes à la fin. */
  function partition(l, o = {}) {
    const T = o.temps || 4, ev = [], pas = []; let t = 0, avant = o.avant || null;
    const jouer = (a, de, duree, i, idee) => {
      const p = avant ? M.plusProche(a, avant)?.p || M.position(a, 0) : M.position(a, 0); avant = p; pas.push({ t: de, i, s: a.s, idee, notes: p, basse: 36 + a.basse, d: duree });
      const g = !idee && o.g && ARPEGES[o.g], d = !idee && o.d && ARPEGES[o.d];
      if (g) { const n = arpege(o.g, a); if (a.basse !== a.pc) n[0] = { midi: 36 + a.basse }; for (let k = 0; k * g.pas < duree - .01; k++) ev.push({ t: de + k * g.pas, m: n[k % n.length].midi, d: g.pas * 1.6, v: .2 }); } else ev.push({ t: de, m: 36 + a.basse, d: duree, v: .26 });
      if (d) { const n = arpege(o.d, a); for (let k = 0; k * d.pas < duree - .01; k++) ev.push({ t: de + k * d.pas, m: n[k % n.length].midi, d: d.pas * 1.5, v: .17 }); } else p.forEach(n => ev.push({ t: de, m: n.midi, d: duree, v: o.phrase || g ? .1 : .14 }));
    };
    l.forEach((s, i) => { const a = accord(s); if (!a) return; const idee = o.idees?.[i] && accord(o.idees[i]), court = idee ? T > 2 ? 1 : T / 2 : 0; jouer(a, t, T - court, i, false); if (idee) jouer(idee, t + T - court, court, i, true); t += T; });
    if (o.phrase) { let x = Math.max(0, t - T); o.phrase.forEach(n => { ev.push({ t: x, m: n.midi + (n.midi < 67 ? 12 : 0), d: n.d * 1.2, v: .27 }); x += n.d; }); t = Math.max(t, x); }
    return { ev: ev.sort((a, b) => a.t - b.t), pas, duree: t };
  }
  return { propre, accord, memo, passages, ARPEGES, arpege, PHRASES, phrase, penta, partition };
})();
if (typeof module !== 'undefined') module.exports = Idees;
