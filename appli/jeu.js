// Joue une partition (voir idees.js et techniques.js) avec l'horloge audio du métronome.
const Jeu = (() => {
  const AVANCE = .3; let etat = null; // Les sons partent un peu à l'avance : l'écran peut ralentir sans que la musique bouge.
  // sur(i, tour) est appelé quand le pas i commence, fin() quand tout s'arrête. boucle : recommence sans trou.
  function lancer(part, bpm, sur = () => {}, fin = () => {}, { boucle = false } = {}) {
    arreter(); Metro.audio(); let b = 60 / bpm, t0 = Metro.maintenant + .12; const moi = { part, fin, i: 0, k: 0, base: 0, vu: 0, tour: 0 }; etat = moi; moi.temps = () => (Metro.maintenant - t0) / b;
    moi.vitesse = n => { const t = moi.temps(); b = 60 / n; t0 = Metro.maintenant - t * b; };
    const avancer = () => {
      if (etat !== moi) return; const t = moi.temps(), loin = t + AVANCE / b;
      for (;;) {
        for (; moi.i < moi.part.ev.length && moi.base + moi.part.ev[moi.i].t < loin; moi.i++) { const e = moi.part.ev[moi.i], quand = t0 + (moi.base + e.t) * b; if (e.clic) Metro.clic(e.clic > 1, quand); else Metro.note(e.m, Math.max(Metro.maintenant, quand), Math.max(.35, e.d * b), e.v); }
        if (!boucle || moi.i < moi.part.ev.length || moi.base + moi.part.duree >= loin) break; moi.base += moi.part.duree; moi.i = 0;
      }
      if (boucle && t >= moi.vu + moi.part.duree) { moi.vu += moi.part.duree; moi.k = 0; moi.tour++; }
      let k = -1; for (; moi.k < moi.part.pas.length && moi.vu + moi.part.pas[moi.k].t <= t + .02 / b; moi.k++) k = moi.k; if (k >= 0) sur(k, moi.tour);
      if (etat === moi && !boucle && t > moi.part.duree) arreter();
    };
    moi.h = setInterval(avancer, 45); avancer();
  }
  // Change la partition sans arrêter la musique. La nouvelle doit avoir la même durée et les mêmes pas d'accords.
  function changer(part) { if (!etat) return; const de = etat.temps() + AVANCE * 1.05 - etat.base; etat.part = part; let i = part.ev.findIndex(e => e.t >= de - .001); etat.i = i < 0 ? part.ev.length : i; i = part.pas.findIndex(p => etat.vu + p.t > etat.temps()); etat.k = i < 0 ? part.pas.length : i; }
  // Change le tempo sans arrêter la musique.
  const vitesse = bpm => etat?.vitesse(bpm);
  function arreter() { if (!etat) return; const e = etat; etat = null; clearInterval(e.h); e.fin(); }
  return { lancer, changer, vitesse, arreter, get joue() { return !!etat; } };
})();
