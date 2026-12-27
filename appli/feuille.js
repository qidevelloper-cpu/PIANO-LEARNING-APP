// Transforme les textes placés d'un PDF en feuille de chant : [Sol]paroles, parties, titre et ton. Logique pure.
// Entrée : pages [{ l, items: [{ x, y, w, h, t, f }] }], y vers le haut comme dans un PDF.
const Feuille = (() => {
  const M = typeof module !== 'undefined' ? require('./methode.js') : Methode;
  const NEUTRE = /^(\||\/|%|-|–|—|\.|:|\(?[x×]\s?\d+\)?|\(?\d+\s?[x×]\)?|n\.?c\.?)+$/i, PARTIE = 4;
  const jetons = t => [...t.matchAll(/\S+/g)].map(m => ({ i: m.index, s: m[0].replace(/^[|(]+|[|),]+$/g, '') || m[0] }));
  const estAccord = s => M.ACCORD.test(s);
  const estAccords = t => { const l = jetons(t), n = l.filter(j => estAccord(j.s)).length; return n > 0 && l.every(j => estAccord(j.s) || NEUTRE.test(j.s)); };
  const estPartie = t => t.length < 30 && M.SECTION.test(t.replace(/^[[(]/, ''));

  // Largeur relative des lettres. Une police à largeur fixe donne à chaque lettre la même place.
  const poids = c => c === ' ' ? .28 : /[iljtfr.,'’!|()]/.test(c) ? .32 : /[mwMW]/.test(c) ? .85 : /[A-ZÀ-Ý]/.test(c) ? .68 : .53;
  function policesFixes(items) { const v = new Map(); for (const i of items) if (i.t.length > 1) { const r = i.w / i.t.length / i.h, m = v.get(i.f) || [9, 0]; v.set(i.f, [Math.min(m[0], r), Math.max(m[1], r)]); } return new Set([...v].filter(([, [a, b]]) => b - a < .02).map(([f]) => f)); }

  // Deux colonnes : une bande vide au milieu, et à droite des lignes qui partent presque toutes du même bord.
  function colonnes(p) {
    if (p.items.length < 16) return [p.items];
    for (let c = p.l * .38; c < p.l * .62; c += 4) {
      const d = p.items.filter(i => i.x >= c), g = p.items.filter(i => i.x + i.w <= c); if (d.length + g.length < p.items.length || d.length < 8 || g.length < 8) continue;
      const bord = Math.min(...d.map(i => i.x)); if (d.filter(i => i.x - bord < 4).length >= d.length * .45) return [g, d];
    }
    return [p.items];
  }
  // Regroupe les morceaux d'une même ligne et garde la position de chaque lettre.
  function lignes(items, fixes) {
    const l = [];
    for (const i of [...items].sort((a, b) => b.y - a.y)) { const r = l.find(r => Math.abs(r.y - i.y) < Math.max(r.h, i.h) * .42); if (r) r.m.push(i); else l.push({ y: i.y, h: i.h, m: [i] }); }
    return l.sort((a, b) => b.y - a.y).map(r => {
      let t = '', fin = null; const xs = []; r.m.sort((a, b) => a.x - b.x);
      for (const i of r.m) {
        if (fin !== null && i.x - fin > i.h * .18 && !/\s$/.test(t) && !/^\s/.test(i.t)) { t += ' '; xs.push(fin); }
        const p = [...i.t].map(c => fixes.has(i.f) ? 1 : poids(c)), total = p.reduce((s, x) => s + x, 0); let x = i.x; [...i.t].forEach((c, k) => { for (let u = 0; u < c.length; u++) xs.push(x); x += i.w * p[k] / total; }); t += i.t; fin = i.x + i.w;
      }
      const gras = r.m.reduce((a, b) => b.t.length > a.t.length ? b : a); return { t: t.trimEnd(), xs, fin, y: r.y, h: gras.h, f: gras.f };
    }).filter(r => r.t.trim());
  }
  // Met chaque accord devant la lettre qui est sous lui.
  function poser(acc, par) {
    const n = par.t.length, centre = i => (par.xs[i] + (i + 1 < n ? par.xs[i + 1] : par.fin)) / 2, debut = k => k >= 0 && k < n && par.t[k] !== ' ' && (!k || par.t[k - 1] === ' ');
    return remettre(jetons(acc.t).filter(j => estAccord(j.s)).map(j => { let k = 0; while (k < n && centre(k) < acc.xs[j.i] + .5) k++; const d = [0, 1, -1].find(d => debut(k + d)) || 0; return { s: j.s, k: k + d }; }), par.t);
  }
  const remettre = (l, t) => { let r = '', de = 0; for (const a of l) { const k = Math.max(de, a.k); r += t.slice(de, k) + (k >= t.length && r && !/\s$/.test(r) ? ' ' : '') + `[${a.s}]`; de = k; } return (r + t.slice(de)).replace(/\s+/g, ' ').trim(); };
  // Le nom d'une partie s'arrête au premier grand vide : la suite est l'habillage du site.
  const debutDe = r => { const k = r.xs.findIndex((x, i) => i && x - r.xs[i - 1] > r.h * 2); return (k > 0 ? r.t.slice(0, k) : r.t).trim(); };
  const nbAccords = t => (t.match(/\[[^\]]+\]/g) || []).length;
  // Une phrase coupée par la largeur de la page redevient une ligne, jusqu'à 4 accords.
  function rassembler(l) {
    const r = []; for (const x of l) { const p = r.at(-1), n = p === undefined ? 0 : nbAccords(p); if (p !== undefined && n > 0 && nbAccords(x) > 0 && n < PARTIE && n + nbAccords(x) <= PARTIE + (n < 2 ? 1 : 0)) r[r.length - 1] = p + ' ' + x; else r.push(x); }
    if (r.length > 1 && nbAccords(r.at(-1)) === 1 && nbAccords(r.at(-2)) <= PARTIE) { const x = r.pop(); r[r.length - 1] += ' ' + x; } return r;
  }

  function lire(pages, fichier = '') {
    const tous = pages.flatMap(p => p.items), fixes = policesFixes(tous), code = tous.map(i => i.t).join(' ').match(/REPHI\d{3,6}/)?.[0];
    // Un texte dessiné deux fois au même endroit ne compte qu'une fois.
    const L = pages.flatMap((p, n) => { const vus = new Set(), items = p.items.filter(i => { const c = Math.round(i.x) + '/' + Math.round(i.y) + i.t; return i.t.trim() && i.h > 0 && !vus.has(c) && vus.add(c); }); return colonnes({ ...p, items }).flatMap(c => lignes(c, fixes)).map(r => ({ ...r, n })); });
    if (!L.length) return { etat: 'image' };
    const type = L.map(r => estAccords(r.t) ? 'A' : estPartie(r.t.trim()) ? 'S' : /\[[^\]]{1,14}\]/.test(r.t) && jetons(r.t.match(/\[([^\]]{1,14})\]/)[1]).every(j => estAccord(j.s)) ? 'C' : 'T');
    const dessous = i => { const a = L[i], b = L[i + 1]; return b && type[i + 1] === 'T' && a.n === b.n && a.y - b.y < Math.max(a.h, b.h) * 2.4 && a.y > b.y; };
    let de = type.indexOf('S'); const acc = type.findIndex((t, i) => t === 'C' || t === 'A' && (dessous(i) || jetons(L[i].t).length > 1)); if (acc < 0) return { etat: 'sans', titre: titreDe(L, L.length, fichier).titre }; if (de < 0 || de > acc) de = acc;
    // Les paroles sans accord gardées ont la même écriture que celles sous un accord. Le reste est l'habillage du site.
    const ecriture = r => r.f + '/' + Math.round(r.h), paroles = new Set(L.filter((r, i) => type[i] === 'C' || i && type[i - 1] === 'A' && type[i] === 'T' && dessous(i - 1)).map(ecriture));
    const blocs = [{ s: '', l: [] }]; let dernierAccord = de;
    for (let i = de; i < L.length; i++) {
      const r = L[i], b = blocs.at(-1); if (type[i] === 'S') { blocs.push({ s: debutDe(r).replace(/^[[(]|[\])]?\s*:?$/g, ''), l: [] }); continue; }
      if (type[i] === 'A') { dernierAccord = i; if (dessous(i)) { b.l.push(poser(r, L[i + 1])); i++; } else b.l.push(jetons(r.t).filter(j => estAccord(j.s)).map(j => `[${j.s}]`).join(' ')); }
      else if (type[i] === 'C' || paroles.has(ecriture(r))) b.l.push(r.t.trim().replace(/\s+/g, ' '));
    }
    const notes = blocs.filter(b => b.l.length).map(b => (b.s ? b.s + '\n' : '') + rassembler(b.l).join('\n')).join('\n\n').slice(0, 8000), e = titreDe(L, de, fichier);
    return { etat: 'ok', ...e, lien: code ? 'https://accords.app/' + code : '', notes, accords: notes.match(/\[[^\]]+\]/g).length };
  }
  const RACINE = '(?:do|r[eé]|mi|fa|sol|la|si)(?:#|b|♯|♭)?|[A-G](?:#|b|♯|♭)?', TON = new RegExp(`(?:^|[\\s(])(${RACINE})(m|\\s?mineur|\\s?min)?\\)?$`, 'i');
  // Le titre est écrit le plus grand, avant la première partie. Le ton peut le suivre.
  function titreDe(L, fin, fichier) {
    const l = L.slice(0, fin).filter(r => r.n === 0 && /\p{L}{2}/u.test(r.t)), g = Math.max(0, ...l.map(r => r.h)), i = l.findIndex(r => r.h > g - .6); let t = i < 0 ? '' : l[i].t.trim(), ton = '', mineur = false;
    for (let k = i + 1; i >= 0 && k < l.length && l[k].h > g - .6 && l[k].f === l[i].f && l[k - 1].y - l[k].y < g * 1.6; k++) t += (/\s\p{Lu}$/u.test(t) && /^\p{Ll}/u.test(l[k].t.trim()) && !/\sÀ$/.test(t) ? '' : ' ') + l[k].t.trim();
    const dit = L.slice(0, fin).map(r => r.t.match(/(?:ton|tonalité|key)\s*[:=]\s*(\S+)/i)?.[1]).find(Boolean), m = t.match(TON);
    if (dit && TON.test(dit)) { const x = dit.match(TON); ton = x[1]; mineur = !!x[2]; } else if (m && t.length > m[0].length + 2 && (/\s{1,}\(?\S+$/.test(t)) && !/^(la|si|mi)$/.test(m[1])) { ton = m[1]; mineur = !!m[2]; t = t.slice(0, m.index).trim(); }
    t = t.replace(/^REPHI\d+\s*[-–:]\s*/, '').trim(); if (!t) t = fichier.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').replace(/\s*paroles? accords?.*$/i, '').trim(); return { titre: t.slice(0, 120), ton, mineur };
  }
  return { lire };
})();
if (typeof module !== 'undefined') module.exports = Feuille;
