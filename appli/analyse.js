// Analyse le son d'une vidéo : où la musique change, et quels accords on entend. Logique pure, sans écran. Tout reste sur l'appareil.
const Analyse = (() => {
  const PAS = .25, FREQ = 11025, N = 4096; // Une image du son toutes les 0,25 s.
  const mod = x => ((x % 12) + 12) % 12, norme = v => { const s = Math.hypot(...v) || 1; return v.map(x => x / s); }, cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

  /* Une image : force de chaque note (c), de la basse (b), volume (v). mag : force de chaque fréquence, freq : écart entre deux cases. */
  function image(mag, freq, ecart = 0) {
    const c = new Array(12).fill(0), b = new Array(12).fill(0); let e = 0, x = 0, y = 0; const fin = Math.min(mag.length - 1, Math.floor(2000 / freq));
    for (let i = Math.max(2, Math.ceil(60 / freq)); i < fin; i++) {
      const m = mag[i]; e += m * m; if (m <= mag[i - 1] || m < mag[i + 1]) continue; const p = mag[i - 1], q = mag[i + 1], d = (p - q) / (2 * (p - 2 * m + q) || 1), f = (i + d) * freq, n = 69 + 12 * Math.log2(f / 440) - ecart, r = Math.round(n), w = Math.sqrt(m) * Math.exp(-((n - r) ** 2) * 18);
      if (f > 120) { x += Math.sqrt(m) * Math.cos(2 * Math.PI * n); y += Math.sqrt(m) * Math.sin(2 * Math.PI * n); c[mod(r)] += w * (f < 1050 ? 1 : .5); } if (f < 260) b[mod(r)] += w * (f < 170 ? 1 : .5);
    }
    return { c, b, v: 10 * Math.log10(e + 1e-12), x, y };
  }
  const RE = new Float64Array(N), IM = new Float64Array(N), F = Float64Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
  function spectre(son, de) {
    for (let i = 0; i < N; i++) { RE[i] = (son[de + i] || 0) * F[i]; IM[i] = 0; }
    for (let i = 1, j = 0; i < N; i++) { let k = N >> 1; for (; j & k; k >>= 1) j ^= k; j ^= k; if (i < j) { const t = RE[i]; RE[i] = RE[j]; RE[j] = t; } }
    for (let l = 2; l <= N; l <<= 1) { const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < N; i += l) { let cr = 1, ci = 0; for (let k = 0; k < l / 2; k++) { const p = i + k, q = p + l / 2, ur = RE[q] * cr - IM[q] * ci, ui = RE[q] * ci + IM[q] * cr; RE[q] = RE[p] - ur; IM[q] = IM[p] - ui; RE[p] += ur; IM[p] += ui; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
    const m = new Float32Array(N / 2); for (let i = 0; i < N / 2; i++) m[i] = Math.hypot(RE[i], IM[i]) / N; return m;
  }
  // Tout un fichier. pause() laisse l'écran respirer pendant le calcul, avancer(part) dit où on en est.
  async function fichier(son, freq, avancer = () => {}, pause = async () => {}) {
    const r = [], n = Math.floor(son.length / freq / PAS); for (let i = 0; i < n; i++) { r.push(image(spectre(son, Math.round((i + .5) * PAS * freq - N / 2)), freq / N)); if (i % 60 === 59) { avancer(i / n); await pause(); } } return accorder(r);
  }
  // Un piano ou une vidéo n'est pas toujours au diapason : on mesure l'écart sur tout le son, puis on décale.
  function accorder(l) { let x = 0, y = 0; for (const i of l) { x += i.x; y += i.y; } l.ecart = Math.atan2(y, x) / (2 * Math.PI); return l; }

  /* Accords : on compare chaque image à 24 modèles, puis on garde la suite la plus simple. */
  const MODELES = Array.from({ length: 24 }, (_, k) => { const r = k % 12, t = k < 12 ? 4 : 3, m = new Array(12).fill(0); m[r] = 1; m[mod(r + t)] = .85; m[mod(r + 7)] = .9; return norme(m); }), CHANGER = 1.1;
  function accords(l) {
    if (!l.length) return []; const fort = [...l].sort((a, b) => a.v - b.v)[Math.floor(l.length * .9)].v, muet = i => i.v < fort - 38, T = l.map((_, i) => { const c = new Array(12).fill(0); for (let k = -1; k <= 1; k++) { const x = l[i + k]; if (x) x.c.forEach((v, j) => { c[j] += v * (k ? .5 : 1); }); } return norme(c); });
    const note = l.map((x, i) => { const b = norme(x.b); return MODELES.map((m, k) => 5 * cos(T[i], m) + .9 * b[k % 12]); }), D = [], P = []; let av = note[0];
    note.forEach((s, i) => { if (!i) { D.push(s); P.push(s.map((_, k) => k)); return; } const top = av.indexOf(Math.max(...av)), n = [], p = []; for (let k = 0; k < 24; k++) { const reste = av[k], change = av[top] - CHANGER; p.push(reste >= change ? k : top); n.push(s[k] + Math.max(reste, change)); } D.push(n); P.push(p); av = n; });
    const suite = new Array(l.length); let k = av.indexOf(Math.max(...av)); for (let i = l.length - 1; i >= 0; i--) { suite[i] = k; k = P[i][k]; }
    const r = []; suite.forEach((k, i) => { if (muet(l[i])) k = -1; const d = r.at(-1); if (d && d.k === k) d.n++; else r.push({ k, i, n: 1 }); });
    return r.filter(x => x.k >= 0 && x.n * PAS >= .75).map(x => { const s = new Array(24).fill(0); for (let i = x.i; i < x.i + x.n; i++) note[i].forEach((v, k) => { s[k] += v / x.n; }); const t = [...s].sort((a, b) => b - a); return { a: x.i * PAS, b: (x.i + x.n) * PAS, pc: x.k % 12, m: x.k > 11, sur: t[0] - t[1] > .22 && s[x.k] === t[0] }; }).reduce((r, x) => { const d = r.at(-1); if (d && d.pc === x.pc && d.m === x.m && x.a - d.b < 1) d.b = x.b; else r.push(x); return r; }, []);
  }

  /* Découpage : la musique change (accords, force du son), ou le son s'arrête. */
  const COURT = 8, LONG = 34, PARTIE = 1.5, FLOU = .4, SILENCE = 2, RONDE = 1;
  function parties(l, duree) {
    const n = l.length, fin = duree || n * PAS; if (n < 40) return [];
    const vm = l.reduce((s, x) => s + x.v, 0) / n, lisse = l.map((_, i) => { const c = new Array(12).fill(0); let v = 0, k = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { l[j].c.forEach((y, q) => { c[q] += y; }); v += l[j].v; k++; } return [...norme(c), Math.max(-1, Math.min(1, (v / k - vm) / 14))]; });
    // Durée d'un tour d'accords : le décalage où la musique se ressemble le plus. En comparant des tours entiers, seul un vrai changement ressort.
    let H = 32, mieux = 0; for (let d = 20; d <= Math.min(72, n >> 1); d++) { let x = 0; for (let i = 0; i + d < n; i++) for (let q = 0; q < 12; q++) x += lisse[i][q] * lisse[i + d][q]; x /= n - d; if (x > mieux + .015) { mieux = x; H = d; } }
    // Moyenne sur un tour complet autour de chaque instant : elle ne bouge que si la musique change vraiment.
    const S = [new Array(13).fill(0)]; lisse.forEach(x => S.push(x.map((y, q) => y + S.at(-1)[q]))); const tour = l.map((_, i) => { const a = Math.max(0, Math.min(n - H, i - (H >> 1))), b = Math.min(n, a + H); return S[b].map((y, q) => (y - S[a][q]) / (b - a)); }), Q = [new Array(13).fill(0)], C = [0]; tour.forEach(x => { Q.push(x.map((y, q) => y + Q.at(-1)[q])); C.push(C.at(-1) + x.reduce((s, y) => s + y * y, 0)); });
    const moy = (a, b) => S[Math.min(n, b)].map((y, q) => (y - S[a][q]) / Math.max(1, Math.min(n, b) - a));
    const ac = accords(l), silences = []; for (let i = 0, de = -1; i <= n; i++) { const m = i < n && l[i].v < vm - 16; if (m && de < 0) de = i; if (!m && de >= 0) { if (i - de >= 3 && de > 0 && i < n) silences.push(i); de = -1; } }
    // Une partie dure souvent un nombre rond de tours d'accords.
    // On coupe sur un changement d'accord ou après un silence, sinon toutes les 2 secondes. On garde le découpage au plus petit coût : chaque partie doit être homogène, sans multiplier les parties.
    const place = [...new Set([0, n, ...silences, ...ac.map(x => Math.round(x.a / PAS)), ...Array.from({ length: Math.floor(n / 8) }, (_, i) => i * 8)])].sort((a, b) => a - b).filter(x => x <= n), franc = new Set([...silences, ...ac.map(x => Math.round(x.a / PAS))]), arret = new Set(silences);
    const cout = (a, b) => { let s = 0; for (let q = 0; q < 13; q++) s += (Q[b][q] - Q[a][q]) ** 2; const d = (b - a) * PAS; return C[b] - C[a] - s / (b - a) + PARTIE + (franc.has(a) || !a ? 0 : FLOU) - (arret.has(a) ? SILENCE : 0) - (mieux > .8 && Math.abs((b - a) / H - Math.max(1, Math.round((b - a) / H))) * H < 5 ? RONDE : 0) + (d < COURT ? (COURT - d) * 2 : d > LONG ? (d - LONG) * .3 : 0); };
    const M = [0], de = [0]; for (let j = 1; j < place.length; j++) { let m = Infinity, k = 0; for (let i = j - 1; i >= 0; i--) { if ((place[j] - place[i]) * PAS > 90 && i < j - 1) break; const v = M[i] + cout(place[i], place[j]); if (v < m) { m = v; k = i; } } M.push(m); de.push(k); }
    const t = []; for (let j = place.length - 1; j > 0; j = de[j]) t.unshift(place[de[j]] * PAS);
    // Deux parties qui suivent les mêmes accords portent la même lettre.
    const chemin = (a, b) => ac.filter(x => Math.min(x.b, b) - Math.max(x.a, a) > .8).map(x => x.pc + (x.m ? 'm' : '')), air = [], noms = [];
    return t.map((a, i) => {
      const b = t[i + 1] ?? fin, c = chemin(a, b), v = moy(Math.round(a / PAS), Math.round(b / PAS)), p = parente(air, c, v); let q = p; if (!p) { q = { c, v, l: String.fromCharCode(65 + air.length % 26), i }; air.push(q); }
      noms.push(q.l); return { a, b, n: p ? `Air ${q.l}, encore` : `Air ${q.l}`, comme: p ? p.i : -1 };
    });
  }
  const parente = (air, c, v) => air.find(x => { const s = Math.max(c.length, x.c.length); if (!s || !c.length || !x.c.length) return false; const A = new Set(x.c), commun = c.filter(y => A.has(y)).length / c.length, B = new Set(c), inverse = x.c.filter(y => B.has(y)).length / x.c.length; return commun > .74 && inverse > .74 && cos(norme(v.slice(0, 12)), norme(x.v.slice(0, 12))) > .955; });
  return { PAS, FREQ, N, image, fichier, accorder, accords, parties };
})();
if (typeof module !== 'undefined') module.exports = Analyse;
