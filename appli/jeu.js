// Joue une partition (voir idees.js) avec l'horloge audio du métronome.
const Jeu = (() => {
  let etat = null;
  // sur(i) est appelé quand le pas i commence, fin() quand tout s'arrête.
  function lancer(part, bpm, sur = () => {}, fin = () => {}) {
    arreter(); Metro.audio(); const b = 60 / bpm, t0 = Metro.maintenant + .12, moi = { fin, i: 0, k: 0 }; etat = moi;
    const avancer = () => {
      if (etat !== moi) return; const t = Metro.maintenant - t0;
      for (; moi.i < part.ev.length && part.ev[moi.i].t * b < t + .3; moi.i++) { const e = part.ev[moi.i]; if (e.clic) Metro.clic(e.clic > 1, t0 + e.t * b); else Metro.note(e.m, Math.max(Metro.maintenant, t0 + e.t * b), Math.max(.35, e.d * b), e.v); }
      for (; moi.k < part.pas.length && part.pas[moi.k].t * b <= t + .02; moi.k++) if (part.pas[moi.k + 1]?.t * b > t || moi.k === part.pas.length - 1) sur(moi.k);
      if (t > part.duree * b) arreter();
    };
    moi.h = setInterval(avancer, 45); avancer();
  }
  function arreter() { if (!etat) return; const e = etat; etat = null; clearInterval(e.h); e.fin(); }
  return { lancer, arreter, get joue() { return !!etat; } };
})();
