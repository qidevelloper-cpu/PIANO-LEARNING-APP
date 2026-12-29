// Écoute du piano : micro (son analysé ici, jamais enregistré ni envoyé) ou câble USB/MIDI (chaque touche).
const Ecoute = (() => {
  const TAILLE = 16384; // Fenêtre d'environ un tiers de seconde : assez longue pour séparer deux touches voisines.
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  /* Analyse du micro. db : volume de chaque fréquence, en décibels. Rend les notes entendues et leur force. */
  // accord : écart du piano avec le diapason, en centièmes de demi-ton. Un vieux piano peut être 40 plus haut ou plus bas.
  function ecartPiano(pics) { let x = 0, y = 0; for (const p of pics) { if (p.f < 120 || p.f > 2200) continue; const c = 12 * Math.log2(p.f / 440) * 2 * Math.PI, w = Math.sqrt(p.v); x += w * Math.cos(c); y += w * Math.sin(c); } const n = pics.length ? Math.hypot(x, y) : 0; return { x, y, n }; }
  const enCents = e => e.n ? 100 * Math.atan2(e.y, e.x) / (2 * Math.PI) : 0;
  function analyser(db, freq, accord = null, bas = 41, haut = 88) {
    const pas = freq / (2 * db.length), pics = [], fin = Math.min(db.length - 2, Math.ceil(5200 / pas)); let max = -200;
    for (let i = Math.max(2, Math.floor(75 / pas)); i < fin; i++) if (db[i] > max) max = db[i];
    if (max < -72) return { niveau: max, notes: [], ecart: null };
    for (let i = Math.max(2, Math.floor(75 / pas)); i < fin; i++) {
      const a = db[i - 1], b = db[i], c = db[i + 1]; if (b < max - 48 || b <= a || b < c) continue;
      const d = (a - c) / (2 * (a - 2 * b + c) || 1); pics.push({ f: (i + d) * pas, v: 10 ** ((b - max) / 20) });
    }
    const ecart = ecartPiano(pics), r0 = 2 ** (-(accord ?? enCents(ecart)) / 1200); for (const p of pics) p.f *= r0;
    // Chaque note a des harmoniques. On prend la plus forte, on retire ses harmoniques, puis on recommence.
    const reste = pics.map(p => ({ ...p })), notes = [], proche = (f, tol) => { let x = null, e = tol; for (const p of reste) { const d = Math.abs(1200 * Math.log2(p.f / f)); if (d < e && p.v > 0) { e = d; x = p; } } return x; };
    const POIDS = [1, .55, .35, .25, .18, .12];
    for (let tour = 0; tour < 10; tour++) {
      let mieux = null;
      for (let m = bas; m <= haut; m++) {
        const f = hz(m), un = proche(f, 38); if (!un) continue; let s = 0, n = 0;
        POIDS.forEach((w, k) => { const p = k ? proche(f * (k + 1), 32) : un; if (p) { s += w * Math.sqrt(p.v); n++; } });
        s *= .55 + .45 * Math.sqrt(un.v); if (n > 1 && (!mieux || s > mieux.s)) mieux = { m, s, v: un.v, un };
      }
      if (!mieux || (notes.length && mieux.s < notes[0].s * .24)) break;
      notes.push(mieux); const f = hz(mieux.m);
      for (let k = 1; k <= 12; k++) { const p = k === 1 ? mieux.un : proche(f * k, 38); if (p) p.v = k === 1 ? 0 : Math.max(0, p.v - mieux.v * [0, 0, .9, .75, .6, .5, .4, .35, .3, .25, .2, .2, .2][k]); }
    }
    const l = notes.map(n => ({ midi: n.m, f: n.s / notes[0].s })); l.pics = pics.map(p => ({ m: 69 + 12 * Math.log2(p.f / 440), v: p.v })); return { niveau: max, notes: l, ecart };
  }
  /* Une corde fait aussi sonner des notes plus hautes : Sol donne Ré, Do donne Mi. Au téléphone, qui entend mal le grave, ces fantômes sont parfois plus forts que la vraie touche.
     Vrai si le son m s'explique par une touche de l'accord attendu qu'on entend vraiment. */
  // [rang de l'harmonique, force possible à côté de la vraie touche]
  const HARMONIQUES = [[3, 2], [5, 1.2], [6, .8], [7, .5], [9, .4], [10, .4]].map(([h, k]) => [12 * Math.log2(h), k]), FIN = .16;
  function fantome(pics, m, pcs) {
    const pic = x => pics.reduce((q, p) => Math.abs(p.m - x) < .38 && p.v > (q?.v || 0) ? p : q, null), a = x => pic(x)?.v || 0, ici = pic(m); if (!ici) return false;
    return HARMONIQUES.some(([e, k]) => { const n = Math.round(m - e); if (n < 36 || !pcs.includes(n % 12) || Math.abs(ici.m - e - n) > FIN) return false; const un = a(n), deux = a(n + 12); return un > .02 ? ici.v <= k * Math.max(un, deux) : deux > .05 && ici.v <= k * .8 * deux && a(n + 28) > .02; });
  }
  // Compare les notes entendues à l'accord attendu. libre : notes admises en plus (basse).
  function comparer(entendu, attendu, libre = [], strict = false) {
    const c = new Map(); for (const n of entendu) { const p = n.midi % 12; c.set(p, Math.max(c.get(p) || 0, n.f ?? 1)); }
    const manque = attendu.filter(p => !c.has(p)), trop = [...c].filter(([p, f]) => !attendu.includes(p) && !libre.includes(p) && f > .42).map(([p]) => p); let doute = false;
    if (entendu.pics) {
      const P = entendu.pics, pcs = [...attendu, ...libre], reels = trop.filter(p => entendu.some(n => n.midi % 12 === p && (n.f ?? 1) > .42 && !fantome(P, n.midi, pcs)));
      doute = entendu.some(n => n.f > .2 && !pcs.includes(n.midi % 12) && !fantome(P, n.midi, pcs));
      // Une touche attendue mais faible compte si on entend sa propre note, et pas seulement un fantôme des autres.
      const absents = manque.filter(p => !P.some(x => { const m = Math.round(x.m); return m >= 45 && m <= 86 && m % 12 === p && Math.abs(x.m - m) < .38 && x.v > .1 && !fantome(P, m, attendu.filter(y => y !== p)); }));
      manque.splice(0, manque.length, ...absents); trop.splice(0, trop.length, ...reels);
    }
    // Au micro, la basse cache parfois la quinte : elle seule peut manquer.
    const tolere = !strict && !doute && attendu.length > 2 && manque.length === 1 && manque[0] === attendu[2];
    return { juste: !trop.length && (!manque.length || tolere), manque, trop, vu: attendu.length - manque.length };
  }
  // Juge une suite d'instants. Il faut plusieurs instants d'accord avant de dire juste ou faux.
  function juge(attendu, { libre = [], cumul = false, midi = false } = {}) {
    let bons = 0, mauvais = 0, dernier = '', vus = new Set(), etat = { etat: 'attente', manque: attendu, trop: [], notes: [] };
    const besoinB = midi ? 1 : 2, besoinM = midi ? 3 : 6;
    return notes => {
      if (cumul) { notes.forEach(n => (n.f ?? 1) > .42 && vus.add(n.midi % 12)); const r = comparer([...vus].map(p => ({ midi: p })), attendu, libre, true); if (!notes.length) return etat; return etat = { etat: r.manque.length ? r.trop.length > 1 ? 'faux' : 'attente' : r.trop.length > 1 ? 'faux' : 'juste', manque: r.manque, trop: r.trop, notes }; }
      if (notes.length < (midi ? 1 : 2)) { bons = mauvais = 0; dernier = ''; return etat = { etat: 'attente', manque: attendu, trop: [], notes }; }
      const r = comparer(notes, attendu, libre, midi), cle = r.manque + '|' + r.trop;
      if (r.juste) { bons++; mauvais = 0; } else { bons = 0; mauvais = cle === dernier ? mauvais + 1 : 1; } dernier = cle;
      // Au câble, on attend que toutes les touches soient posées avant de dire faux.
      const complet = !midi || notes.length >= attendu.length || r.trop.length > 0;
      return etat = { etat: bons >= besoinB ? 'juste' : mauvais >= besoinM && complet ? 'faux' : 'attente', manque: r.manque, trop: r.trop, notes };
    };
  }
  // Pour une idée jouée touche par touche : retient ce qui a déjà été joué. faux : une touche de trop, dite une seule fois tant qu'elle sonne.
  function progres(attendu, { libre = [], midi = false } = {}) {
    const vus = new Set(), trop = new Map();
    return notes => {
      const ici = new Set(); let faux = null;
      for (const n of notes) { const p = n.midi % 12; if (!attendu.includes(p) && ((n.f ?? 1) <= .42 || notes.pics && fantome(notes.pics, n.midi, [...attendu, ...libre]))) continue; ici.add(p); if (attendu.includes(p)) vus.add(p); else if (!libre.includes(p)) { const c = (trop.get(p) || 0) + 1; trop.set(p, c); if (c === (midi ? 1 : 6)) faux = p; } }
      for (const p of trop.keys()) if (!ici.has(p)) trop.delete(p); return { juste: attendu.every(p => vus.has(p)), manque: attendu.filter(p => !vus.has(p)), faux };
    };
  }
  // Fausse note expliquée seulement quand c'est clair : une note en trop, tout près de la note qui manque.
  function erreur(r) { if (r.manque.length !== 1 || r.trop.length !== 1) return null; const d = (r.trop[0] - r.manque[0] + 12) % 12; return [1, 2, 10, 11].includes(d) ? { jouee: r.trop[0], voulue: r.manque[0] } : null; }

  /* Sources */
  const etat = { type: '', actif: false, erreur: '', pianos: [], piano: '' };
  let brut = null; // Écoute d'une vidéo : le spectre va à analyse.js, sans chercher de notes.
  let flux = null, ctx = null, analyseur = null, boucle = null, acces = null, jeton = 0, ecouteurs = []; const recevoir = (...a) => ecouteurs.forEach(e => e[0](...a)), prevenir = () => ecouteurs.forEach(e => e[1]()), touches = new Map();
  const journal = []; // Derniers instants entendus : des numéros de notes, jamais du son.
  const rapport = () => `Accordage ${etat.cents || 0} centièmes, ${ctx?.sampleRate || 0} Hz\n${journal.join('\n')}`;
  const REFUS = 'Le micro est refusé. Autorise-le dans les réglages du site, puis réessaie.';
  async function micro() {
    arreter(); const n = ++jeton; Object.assign(etat, { type: 'micro', erreur: '' });
    if (!navigator.mediaDevices?.getUserMedia) return echec('Ici, le micro n’est pas accessible. Ouvre l’appli installée sur ton téléphone.');
    try {
      // Les filtres de téléphone sont faits pour la voix : ils abîment le son du piano.
      const f = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (n !== jeton) { f.getTracks().forEach(t => t.stop()); return false; }
      flux = f; ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume(); analyseur = ctx.createAnalyser(); analyseur.fftSize = TAILLE; analyseur.smoothingTimeConstant = 0; analyseur.minDecibels = -120; ctx.createMediaStreamSource(f).connect(analyseur);
      flux.getAudioTracks()[0].onended = () => echec('Le micro s’est arrêté. Relance l’écoute.');
      const db = new Float32Array(analyseur.frequencyBinCount); etat.actif = true; prevenir();
      let x = 0, y = 0; journal.length = 0;
      boucle = setInterval(() => {
        analyseur.getFloatFrequencyData(db); if (brut) return brut(db, ctx.sampleRate / TAILLE); let r = analyser(db, ctx.sampleRate);
        // L'accordage du piano est le même d'un instant à l'autre : on fait la moyenne.
        if (r.ecart) { x = x * .9 + r.ecart.x; y = y * .9 + r.ecart.y; r = analyser(db, ctx.sampleRate, enCents({ x, y, n: 1 })); }
        journal.push(`${Math.round(r.niveau)} dB : ${r.notes.map(n => n.midi + '/' + n.f.toFixed(2)).join(' ') || 'rien'}`); if (journal.length > 14) journal.shift(); etat.cents = Math.round(enCents({ x, y, n: 1 })); recevoir(r.notes, r.niveau);
      }, 90); return true;
    } catch (e) { if (n !== jeton) return false; return echec(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? REFUS : e?.name === 'NotFoundError' ? 'Aucun micro trouvé.' : 'Le micro ne démarre pas. Ferme les autres applis qui l’utilisent.'); }
  }
  async function midi() {
    arreter(); const n = ++jeton; Object.assign(etat, { type: 'midi', erreur: '' });
    if (!navigator.requestMIDIAccess) return echec('Ce navigateur ne lit pas le câble. Utilise Chrome sur Android ou sur ordinateur.');
    try { acces = acces || await navigator.requestMIDIAccess(); } catch { if (n !== jeton) return false; return echec('L’accès au piano est refusé. Autorise « MIDI » dans les réglages du site, puis réessaie.'); }
    if (n !== jeton) return false; acces.onstatechange = brancher; brancher();
    boucle = setInterval(() => { if (etat.actif) recevoir([...touches.keys()].sort((a, b) => a - b).map(m => ({ midi: m })), touches.size ? 0 : -200); }, 60); return etat.actif;
  }
  // Un piano branché, débranché ou changé pendant l'écoute est pris en compte tout de suite.
  function brancher() {
    if (etat.type !== 'midi' || !acces) return; const l = [...acces.inputs.values()].filter(e => e.state !== 'disconnected'); touches.clear();
    etat.pianos = l.map(e => ({ id: e.id, nom: (e.name || 'Piano').slice(0, 60) })); if (etat.piano && !l.some(e => e.id === etat.piano)) etat.piano = '';
    for (const e of acces.inputs.values()) e.onmidimessage = !etat.piano || e.id === etat.piano ? message : null;
    etat.actif = l.length > 0; etat.erreur = l.length ? '' : 'Aucun piano trouvé. Allume le piano, branche le câble, puis attends 5 secondes.'; prevenir();
  }
  function message({ data: [s, m, v] }) { const t = s & 0xf0; if (t === 0x90 && v > 0) touches.set(m, v); else if (t === 0x80 || t === 0x90) touches.delete(m); else return; if (etat.actif) recevoir([...touches.keys()].sort((a, b) => a - b).map(x => ({ midi: x })), touches.size ? 0 : -200); }
  const choisir = id => { etat.piano = id; brancher(); };
  function echec(t) { couper(); Object.assign(etat, { actif: false, erreur: t }); prevenir(); return false; }
  function couper() { clearInterval(boucle); boucle = null; flux?.getTracks().forEach(t => { t.onended = null; t.stop(); }); flux = null; ctx?.close().catch(() => {}); ctx = analyseur = null; if (acces) { acces.onstatechange = null; for (const e of acces.inputs.values()) e.onmidimessage = null; } touches.clear(); }
  function arreter() { brut = null; jeton++; couper(); Object.assign(etat, { type: '', actif: false, erreur: '', pianos: [] }); }
  // Garde le son du micro pour chercher les notes d'une vidéo. Rend une fonction qui arrête et donne l'enregistrement.
  function enregistrer() { brut = () => {}; const r = new MediaRecorder(flux, { audioBitsPerSecond: 128000 }), l = []; r.ondataavailable = e => l.push(e.data); r.start(); return () => new Promise(ok => { r.onstop = () => ok(new Blob(l, { type: r.mimeType })); if (r.state === 'inactive') r.onstop(); else r.stop(); }); }
  return { etat, TAILLE, enregistrer, brancherBrut: f => { brut = f; }, analyser, enCents, comparer, juge, progres, erreur, rapport, micro, midi, choisir, arreter, suivre: (r, p) => { ecouteurs.push([r, p]); } };
})();
if (typeof module !== 'undefined') module.exports = Ecoute;
