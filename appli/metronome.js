// Métronome : l'horloge audio fixe chaque son à l'avance, l'affichage suit.
const Metro = (() => {
  const AVANCE = 0.14, PERIODE = 25;
  let ctx = null, sortie = null, horloge = null, tic = null, prochain = 0, temps = 0, sous = 0, mesure = 0, depart = 0, file = [], dernierTap = [];
  const etat = { joue: false, decompte: false };
  const abonnes = { temps: new Set(), mesure: new Set(), etat: new Set() };
  const DEFAUT = { bpm: 72, temps: 4, unite: 4, accents: [2, 1, 1, 1], sous: 1, swing: 50, son: 'bois', volume: 80, decompte: true,
    accel: false, accelPas: 4, accelMesures: 4, accelBut: 108, silence: false, silenceJoue: 2, silenceMuet: 1, poly: 0, minuterie: 0, vibre: false };
  let r = { ...DEFAUT };

  const borne = (x, a, b, d) => Number.isFinite(+x) ? Math.min(b, Math.max(a, +x)) : d;
  // Toute valeur reçue (saisie, sauvegarde) repasse par ces bornes.
  function regler(n) {
    r = { ...r, ...n };
    r.bpm = Math.round(borne(r.bpm, 20, 300, 72)); r.temps = Math.round(borne(r.temps, 1, 12, 4)); r.unite = +r.unite === 8 ? 8 : 4;
    r.accents = Array.from({ length: r.temps }, (_, i) => Math.round(borne((r.accents || [])[i], 0, 2, i ? 1 : 2)));
    r.sous = Math.round(borne(r.sous, 1, 4, 1)); r.swing = borne(r.swing, 50, 75, 50); r.volume = borne(r.volume, 0, 100, 80);
    r.son = ['bois', 'clic', 'cloche', 'tambour'].includes(r.son) ? r.son : 'bois';
    r.accelPas = Math.round(borne(r.accelPas, 1, 20, 4)); r.accelMesures = Math.round(borne(r.accelMesures, 1, 32, 4)); r.accelBut = Math.round(borne(r.accelBut, 20, 300, 108));
    r.silenceJoue = Math.round(borne(r.silenceJoue, 1, 16, 2)); r.silenceMuet = Math.round(borne(r.silenceMuet, 1, 16, 1));
    r.poly = Math.round(borne(r.poly, 0, 9, 0)); r.minuterie = Math.round(borne(r.minuterie, 0, 60, 0));
    for (const k of ['decompte', 'accel', 'silence', 'vibre']) r[k] = !!r[k];
    if (sortie) sortie.gain.value = r.volume / 100;
    if (temps >= r.temps) temps = 0;
    if (sous >= r.sous) sous = 0;
  }

  function audio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      sortie = ctx.createGain(); sortie.gain.value = r.volume / 100;
      const limite = ctx.createDynamicsCompressor(); sortie.connect(limite); limite.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }
  const SONS = { bois: ['sine', 1250, 850, .05], clic: ['square', 2000, 1400, .025], cloche: ['triangle', 1760, 1175, .22], tambour: ['sine', 210, 140, .13] };
  function bip(t, force, autre) {
    const [forme, haut, bas, duree] = autre ? ['triangle', 620, 620, .07] : SONS[r.son];
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = forme; o.frequency.setValueAtTime(force > 1 ? haut : bas, t);
    if (r.son === 'tambour' && !autre) o.frequency.exponentialRampToValueAtTime(50, t + duree);
    g.gain.setValueAtTime((force > 1 ? .9 : force === 1 ? .55 : .25) * (forme === 'square' ? .35 : 1), t);
    g.gain.exponentialRampToValueAtTime(.001, t + duree);
    o.connect(g).connect(sortie); o.start(t); o.stop(t + duree + .02);
  }
  function note(midi, t, duree = 1.2, vol = .22) {
    audio(); t = t || ctx.currentTime;
    const f = 440 * 2 ** ((midi - 69) / 12), g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008);
    g.gain.exponentialRampToValueAtTime(vol * .35, t + .25); g.gain.exponentialRampToValueAtTime(.0001, t + duree);
    g.connect(sortie);
    [[1, 1], [2, .35], [3, .12], [4, .06]].forEach(([k, a]) => {
      const o = ctx.createOscillator(), h = ctx.createGain(); o.frequency.value = f * k; h.gain.value = a; o.connect(h).connect(g); o.start(t); o.stop(t + duree + .05);
    });
  }

  const clic = (fort, t = 0) => { audio(); bip(Math.max(ctx.currentTime, t), fort ? 2 : 1); };

  // Place de chaque subdivision dans le temps. Le swing retarde la seconde croche.
  function places() {
    const s = r.swing / 100;
    return r.sous === 2 ? [0, s] : r.sous === 4 ? [0, s / 2, .5, .5 + s / 2] : r.sous === 3 ? [0, 1 / 3, 2 / 3] : [0];
  }
  function programmer() {
    while (etat.joue && prochain < ctx.currentTime + AVANCE) {
      if (temps === 0 && sous === 0) {
        if (!etat.decompte && r.accel && mesure > 0 && mesure % r.accelMesures === 0 && r.bpm < r.accelBut) { r.bpm = Math.min(r.accelBut, r.bpm + r.accelPas); emettre('etat'); }
        if (!etat.decompte) for (const f of abonnes.mesure) f({ t: prochain, mesure, duree: r.temps * 60 / r.bpm });
      }
      const P = places(), battement = 60 / r.bpm;
      const muet = !etat.decompte && r.silence && mesure % (r.silenceJoue + r.silenceMuet) >= r.silenceJoue;
      const force = r.accents[temps];
      if (!muet) {
        if (sous === 0 && force) bip(prochain, force);
        if (sous > 0 && !etat.decompte) bip(prochain, .5);
        if (r.poly > 1 && temps === 0 && sous === 0 && !etat.decompte) for (let i = 0; i < r.poly; i++) bip(prochain + i * r.temps * battement / r.poly, 1, true);
      }
      if (sous === 0) file.push({ t: prochain, temps, mesure, muet, decompte: etat.decompte, force });
      const debut = P[sous] || 0;
      if (++sous >= P.length) {
        prochain += (1 - debut) * battement; sous = 0;
        if (++temps >= r.temps) { temps = 0; if (etat.decompte) { etat.decompte = false; depart = prochain; } else mesure++; }
      } else prochain += (P[sous] - debut) * battement;
    }
    if (etat.joue && r.minuterie && !etat.decompte && ctx.currentTime - depart >= r.minuterie * 60) arreter();
  }
  function afficher() {
    if (!etat.joue) return;
    while (file.length && file[0].t <= ctx.currentTime) {
      const e = file.shift();
      if (r.vibre && e.force && navigator.vibrate) try { navigator.vibrate(e.force > 1 ? 40 : 18); } catch { /* vibration refusée */ }
      for (const f of abonnes.temps) f(e);
    }
    requestAnimationFrame(afficher);
  }
  const emettre = k => { for (const f of abonnes[k]) f(); };
  function demarrer() {
    if (etat.joue) return;
    audio(); etat.joue = true; etat.decompte = r.decompte; temps = sous = mesure = 0; file = []; prochain = ctx.currentTime + .1; depart = prochain;
    // Un Worker garde le rythme quand l'écran change d'onglet.
    try {
      horloge = new Worker(URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${PERIODE})`], { type: 'text/javascript' })));
      horloge.onmessage = programmer; horloge.onerror = () => { tic = tic || setInterval(programmer, PERIODE); };
    } catch { tic = setInterval(programmer, PERIODE); }
    programmer(); afficher(); emettre('etat');
  }
  function arreter() {
    if (!etat.joue) return;
    etat.joue = false; etat.decompte = false; if (horloge) horloge.terminate(); clearInterval(tic); horloge = tic = null; file = []; emettre('etat');
  }
  // Tempo frappé : moyenne des derniers intervalles, remise à zéro après 2,5 s.
  function taper(maintenant = performance.now()) {
    if (dernierTap.length && maintenant - dernierTap.at(-1) > 2500) dernierTap = [];
    dernierTap.push(maintenant); dernierTap = dernierTap.slice(-6);
    if (dernierTap.length > 1) regler({ bpm: 60000 * (dernierTap.length - 1) / (dernierTap.at(-1) - dernierTap[0]) });
    emettre('etat');
  }
  const nomTempo = b => b < 45 ? 'Très lent' : b < 66 ? 'Lent' : b < 80 ? 'Calme' : b < 108 ? 'Modéré' : b < 132 ? 'Allant' : b < 168 ? 'Vif' : 'Très vif';
  return { etat, regler, demarrer, arreter, taper, note, clic, audio, nomTempo, DEFAUT, get r() { return r; }, get maintenant() { return ctx ? ctx.currentTime : 0; },
    sur: (k, f) => { abonnes[k].add(f); return () => abonnes[k].delete(f); } };
})();
if (typeof module !== 'undefined') module.exports = Metro;
