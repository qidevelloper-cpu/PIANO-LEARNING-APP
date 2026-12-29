// Les touches jouées dans une partie de vidéo : notes, mains, accords, arpèges, gamme. Logique pure, sans écran.
// Une note : [début, durée, midi, sûre]. Les temps comptent depuis le début de la vidéo.
const Touches = (() => {
  const FREQ = 22050, FENETRE = FREQ * 2 - 256, SAUT = FENETRE - 7680, MARGE = 15, MAX = 600; const rond = x => Math.round(x * 100) / 100, mod = x => ((x % 12) + 12) % 12;

  /* Reconnaître. Le modèle rend, pour 88 touches et 86 fois par seconde : f, la touche sonne ; o, la touche vient d'être jouée. */
  // modele(fenetre) rend { f, o }. avancer(part) peut rendre false pour arrêter.
  async function images(son, modele, avancer = () => {}) {
    const y = new Float32Array(son.length + 3840), F = []; y.set(son, 3840); const n = Math.ceil(son.length / SAUT);
    for (let w = 0; w < n; w++) { const s = new Float32Array(FENETRE); s.set(y.subarray(w * SAUT, w * SAUT + FENETRE)); const { f, o } = await modele(s), L = f.length / 88; for (let i = MARGE; i < L - MARGE; i++) { const t = (w * SAUT + (i - MARGE) * 256) / FREQ; if (!F.length || t > F.at(-1).t) F.push({ t, f: f.subarray(i * 88, i * 88 + 88), o: o.subarray(i * 88, i * 88 + 88) }); } if (avancer((w + 1) / n) === false) return null; } return F;
  }
  function notes(F) {
    const n = F.length, pris = Array.from({ length: n }, () => new Uint8Array(88)), c = [], r = [];
    for (let i = 1; i < n - 1; i++) for (let k = 0; k < 88; k++) { const v = F[i].o[k]; if (v > .5 && v >= F[i - 1].o[k] && v > F[i + 1].o[k]) c.push([i, k, v]); }
    for (const [i, k, o] of c.reverse()) { let j = i + 1, vide = 0; while (j < n - 1 && vide < 11 && !pris[j][k]) { vide = F[j].f[k] < .3 ? vide + 1 : 0; j++; } j -= vide; if (j - i <= 5) continue; let f = 0; for (let q = i; q < j; q++) { pris[q][k] = 1; f += F[q].f[k]; } r.push({ t: F[i].t, d: F[j].t - F[i].t, m: k + 21, o, f: f / (j - i) }); }
    return filtrer(r).sort((a, b) => a.t - b.t || a.m - b.m).slice(0, MAX);
  }
  // Réglé sur de vrais pianos (tests/touches.py) : on retire les échos une octave plus haut et les notes trop faibles.
  const finit = x => x.t + x.d, ECHOS = [12, 19, 24, 28, 31];
  function filtrer(l) {
    const r = l.filter(x => x.o >= .7 && !(x.o < .8 && l.some(y => y !== x && y.m === x.m && y.t < x.t && finit(y) > x.t - .15)));
    return r.filter(x => x.f >= .36 || !r.some(y => ECHOS.includes(x.m - y.m) && y.t < x.t + .06 && finit(y) > x.t + .03));
  }
  const enNotes = (l, debut) => l.map(x => [rond(x.t + debut), rond(x.d), x.m, x.o >= .8 && x.f >= .4 ? 1 : 0]);

  /* Gamme : on compare les notes entendues à 24 modèles (Krumhansl). La première et la dernière basse comptent plus. */
  const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  const DEDANS = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]];
  function gamme(l) {
    const c = new Array(12).fill(0); for (const [, d, m] of l) c[m % 12] += Math.min(1.5, Math.max(.2, d)); const moy = c.reduce((a, b) => a + b, 0) / 12, bas = x => x.length ? x.reduce((a, b) => b[2] < a[2] ? b : a)[2] % 12 : -1;
    const debut = bas(l.filter(x => x[0] < l[0][0] + .3)), fin = bas(l.filter(x => x[0] > l.at(-1)[0] - 2.5)); let mieux = { k: 0, m: 0, s: -9 };
    for (let k = 0; k < 12; k++) [MAJ, MIN].forEach((p, m) => { const q = p.reduce((a, b) => a + b, 0) / 12; let xy = 0, xx = 0, yy = 0; for (let i = 0; i < 12; i++) { const a = c[(i + k) % 12] - moy, b = p[i] - q; xy += a * b; xx += a * a; yy += b * b; } const s = xy / Math.sqrt(xx * yy || 1) + 1.5 * DEDANS[m].reduce((a, i) => a + c[(i + k) % 12], 0) / (moy * 12 || 1) + (debut === k ? .06 : 0) + (fin === k ? .06 : 0); if (s > mieux.s) mieux = { k, m, s }; }); return { k: mieux.k, m: mieux.m };
  }

  /* Groupes : un par accord. Dit si les touches sont jouées ensemble, en arpège, les deux, ou une par une. */
  const coups = l => { const r = []; for (const x of l) { const c = r.at(-1); if (c && x[0] - c[0][0] < .09) c.push(x); else r.push([x]); } return r; };
  function groupes(l, accords, a, b) {
    const dans = l.filter(x => x[0] >= a - .15 && x[0] < b - .05), ac = accords.filter(x => x[1] > a + .3 && x[0] < b - .3); if (!dans.length) return [];
    const bords = ac.length ? ac.map((x, i) => i ? x[0] : -1) : [-1], g = bords.map((d, i) => ({ a: i ? d : a, b: bords[i + 1] ?? b, pc: ac[i]?.[2] ?? -1, m: ac[i]?.[3] || 0, l: [] }));
    for (const x of dans) g.findLast(q => x[0] >= q.a - .2 || q === g[0]).l.push(x);
    // Le même accord deux fois de suite, sans rien entre les deux : un seul groupe.
    const r = []; for (const q of g) { const p = r.at(-1); if (!q.l.length) continue; if (p && p.pc === q.pc && p.m === q.m) { p.l.push(...q.l); p.b = q.b; } else r.push(q); } return r.map(q => ({ ...q, type: type(q.l) }));
  }
  function type(l) { const c = coups(l), gros = c.filter(x => new Set(x.map(y => y[2] % 12)).size >= 3).flat().length, seuls = c.filter(x => x.length <= 2).length, differents = new Set(l.map(x => x[2] % 12)).size; return gros >= l.length * .6 ? 'Ensemble' : differents >= 3 && seuls >= 3 && gros < l.length * .3 ? 'Arpège' : gros && seuls >= 2 ? 'Accord et notes' : 'Notes'; }

  /* Changer de gamme : le plus petit déplacement, vers le haut ou vers le bas. */
  const decalage = (de, vers) => { const d = mod(vers - de); return d > 6 ? d - 12 : d; };
  // Partition pour Jeu, une seconde par temps. pas : chaque instant où une touche au moins est jouée.
  function partition(gr, a, b, { mains = 'DG', sep = 57, dec = 0 } = {}) {
    const l = gr.flatMap((q, g) => q.l.map(x => ({ x, g }))).filter(({ x }) => mains.includes(x[2] < sep ? 'G' : 'D')).sort((p, q) => p.x[0] - q.x[0]), ev = l.map(({ x }) => ({ t: Math.max(0, x[0] - a), m: x[2] + dec, d: Math.max(.25, x[1]), v: x[2] < sep ? .2 : .24 })), pas = [];
    for (const { x, g } of l) { const t = Math.max(0, x[0] - a), p = pas.at(-1); if (p && t - p.t < .09) p.l.push(x); else pas.push({ t, g, l: [x] }); }
    for (const p of pas) p.tient = l.filter(({ x }) => !p.l.includes(x) && x[0] - a < p.t && x[0] - a + x[1] > p.t + .15 && x[2] < sep).map(({ x }) => x); return { ev, pas, duree: Math.max(.5, b - a) };
  }
  // Données gardées avec la partie. k : tonique, m : mineur, sep : première touche de la main droite, su : gammes sues.
  function propre(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.l)) return null; const e = (x, a, b, s) => Number.isInteger(x) && x >= a && x <= b ? x : s, t = x => Number.isFinite(x) && x >= 0 && x <= 36000;
    const l = d.l.filter(x => Array.isArray(x) && t(x[0]) && t(x[1]) && e(x[2], 21, 108, 0)).slice(0, MAX).map(x => [rond(x[0]), rond(Math.min(60, x[1])), x[2], x[3] ? 1 : 0]).sort((a, b) => a[0] - b[0] || a[2] - b[2]); if (!l.length) return null;
    return { k: e(d.k, 0, 11, 0), m: d.m ? 1 : 0, sep: e(d.sep, 36, 84, 57), su: [...new Set((Array.isArray(d.su) ? d.su : []).filter(x => e(x, 0, 11, -1) >= 0))], ac: (Array.isArray(d.ac) ? d.ac : []).filter(x => Array.isArray(x) && t(x[0]) && t(x[1]) && e(x[2], 0, 11, -1) >= 0).slice(0, 200).map(x => [rond(x[0]), rond(x[1]), x[2], x[3] ? 1 : 0]), l };
  }
  return { FREQ, images, notes, filtrer, enNotes, gamme, groupes, coups, decalage, partition, propre };
})();
if (typeof module !== 'undefined') module.exports = Touches;
