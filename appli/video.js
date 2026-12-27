// Découpe d'une vidéo en petites parties. Logique pure, sans écran. Une partie : { n: nom, a: début, b: fin, e: étape 0 à 4, revoir, fois }.
const Video = (() => {
  const MAX = 60, ETAPES = 4, COURT = 2;
  function idYoutube(s) {
    let u; try { u = new URL(/^https?:/i.test(s.trim()) ? s.trim() : 'https://' + s.trim()); } catch { return ''; } const site = u.hostname.replace(/^(www|m|music)\./, ''), ch = u.pathname.split('/').filter(Boolean);
    const id = site === 'youtu.be' ? ch[0] : site === 'youtube.com' || site === 'youtube-nocookie.com' ? ['shorts', 'embed', 'live', 'v'].includes(ch[0]) ? ch[1] : u.searchParams.get('v') : ''; return /^[\w-]{11}$/.test(id || '') ? id : '';
  }
  const horloge = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const neuve = (n, a, b) => ({ n, a, b, e: 0, revoir: '', fois: 0 }), rond = x => Math.round(x * 10) / 10;
  // Une partie garde ses progrès si ses bornes n'ont presque pas bougé.
  function bornes(l, duree, noms = [], anciennes = []) {
    const t = [...new Set([0, ...l.map(rond)])].filter(x => x >= 0 && x < duree - COURT).sort((a, b) => a - b).filter((x, i, t) => !i || x - t[i - 1] >= COURT).slice(0, MAX);
    return t.map((a, i) => { const b = rond(t[i + 1] ?? duree), v = anciennes.find(p => Math.abs(p.a - a) <= 1.5 && Math.abs(p.b - b) <= 1.5); return { ...(v || neuve('', a, b)), n: noms.find(x => Math.abs(x.a - a) < .1)?.n || v?.n || `Partie ${i + 1}`, a, b }; });
  }
  const egales = (duree, pas) => { const n = Math.min(MAX, Math.max(1, Math.round(duree / pas))), p = Math.max(pas, duree / MAX); return bornes(Array.from({ length: n }, (_, i) => i * p), duree); };
  // Chapitres copiés sous une vidéo : « 0:32 Couplet » ou « Couplet - 0:32 ».
  function chapitres(texte) {
    return String(texte).split('\n').map(l => { const m = l.match(/(?:(\d{1,2}):)?(\d{1,2}):(\d{2})/); if (!m) return null; const n = l.replace(m[0], '').replace(/^[\s\-–—•.:|()[\]]+|[\s\-–—•.:|()[\]]+$/g, '').slice(0, 60); return { a: (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3], n }; }).filter(Boolean);
  }
  const renumeroter = l => l.map((p, i) => /^Partie \d+$/.test(p.n) ? { ...p, n: `Partie ${i + 1}` } : p);
  // Rend null si la coupe est trop près d'une autre.
  function couper(l, t) { t = rond(t); const i = l.findIndex(p => t - p.a >= COURT && p.b - t >= COURT); if (i < 0 || l.length >= MAX) return null; const p = l[i]; return renumeroter([...l.slice(0, i), { ...neuve(p.n, p.a, t), e: 0 }, neuve('Partie 0', t, p.b), ...l.slice(i + 1)]); }
  function joindre(l, i) { if (i < 1 || !l[i]) return l; const p = l[i - 1]; return renumeroter([...l.slice(0, i - 1), { ...neuve(p.n, p.a, l[i].b), e: Math.min(p.e, l[i].e) }, ...l.slice(i + 1)]); }
  function decaler(l, i, d) { const p = l[i], q = l[i - 1]; if (!q) return l; const a = rond(Math.min(p.b - COURT, Math.max(q.a + COURT, p.a + d))); return l.map((x, k) => k === i ? { ...x, a } : k === i - 1 ? { ...x, b: a } : x); }
  // Allonge ou raccourcit une partie. cote : 'a' début, 'b' fin. La partie voisine suit, sans trou.
  function regler(l, i, cote, d, duree) {
    if (cote === 'b' && l[i + 1]) return decaler(l, i + 1, d); if (cote === 'a' && i) return decaler(l, i, d);
    return l.map((p, k) => k !== i ? p : cote === 'a' ? { ...p, a: rond(Math.min(p.b - COURT, Math.max(0, p.a + d))) } : { ...p, b: rond(Math.min(duree, Math.max(p.a + COURT, p.b + d))) });
  }
  // Petits passages difficiles : un moment précis, à l'intérieur d'une partie.
  const difficile = (t, duree) => { const a = rond(Math.max(0, Math.min(t - 2, duree - 4))); return { a, b: rond(Math.min(duree, a + 4)), fois: 0 }; };
  const reglerDifficile = (x, cote, d, duree) => cote === 'a' ? { ...x, a: rond(Math.min(x.b - 1, Math.max(0, x.a + d))) } : { ...x, b: rond(Math.min(duree, Math.max(x.a + 1, x.b + d))) };
  // Après un nouveau découpage, chaque passage difficile rejoint la partie qui contient son milieu.
  const ranger = (l, durs) => l.map((p, i) => { const { dur, ...r } = p, m = durs.filter(x => { const t = (x.a + x.b) / 2; return (t >= p.a || !i) && (t < p.b || i === l.length - 1); }); return m.length ? { ...r, dur: m } : r; });
  // Coupe au milieu de chaque silence assez long. son : échantillons mono entre -1 et 1.
  function silences(son, freq, mini = 6) {
    const pas = Math.round(freq * .05), v = []; for (let i = 0; i + pas <= son.length; i += pas) { let s = 0; for (let k = i; k < i + pas; k++) s += son[k] * son[k]; v.push(Math.sqrt(s / pas)); }
    if (!v.length) return []; const fort = [...v].sort((a, b) => a - b)[Math.floor(v.length * .9)], seuil = fort * .06, r = []; if (fort < 1e-4) return r; let de = -1, avant = 0;
    v.push(1); v.forEach((x, i) => { if (x < seuil) { if (de < 0) de = i; return; } if (de > 0 && i - de >= 7 && i < v.length - 1) { const t = i * .05 - .1; if (t - avant >= mini) { r.push(rond(t)); avant = t; } } de = -1; }); return r;
  }
  const part = l => { const t = l.reduce((s, p) => s + p.b - p.a, 0); return t ? Math.round(100 * l.reduce((s, p) => s + (p.b - p.a) * p.e / ETAPES, 0) / t) : 0; };
  // Partie à travailler maintenant : une révision due, sinon la première pas encore solide.
  function prochaine(l, auj) { const i = l.findIndex(p => p.revoir && p.revoir <= auj); return i >= 0 ? i : l.findIndex(p => p.e < ETAPES && p.revoir <= auj); }
  const DELAIS = [1, 1, 3, 7, 21];
  // « Bien » ne fait monter la jauge qu'une fois par rendez-vous : la mémoire a besoin de jours.
  function noter(p, avis, auj, plus) { const due = !p.revoir || p.revoir <= auj; if (avis === 'bien' && !due) return { ...p, fois: p.fois + 1 }; const e = avis === 'bien' ? Math.min(ETAPES, p.e + 1) : avis === 'oublie' ? Math.max(0, p.e - 1) : p.e; return { ...p, e, fois: p.fois + 1, revoir: plus(auj, avis === 'bien' ? DELAIS[e] : 1) }; }
  return { ETAPES, idYoutube, horloge, bornes, egales, chapitres, couper, joindre, decaler, regler, difficile, reglerDifficile, ranger, silences, part, prochaine, noter };
})();
if (typeof module !== 'undefined') module.exports = Video;
