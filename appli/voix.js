// Lecture à voix haute avec la voix du téléphone. Aucun texte ne part sur internet par l'appli.
const Voix = (() => {
  const S = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined' ? speechSynthesis : null;
  const etat = { joue: false, pause: false, i: 0, total: 0, vitesse: 2, erreur: '' };
  let phrases = [], jeton = 0, garde = null, abonne = () => {};

  /* Texte prononçable : « Lam7 » se dit « La mineur sept », « ii V I » se dit « deux, cinq, un ». */
  const ROMAINS = { I: 'un', II: 'deux', III: 'trois', IV: 'quatre', V: 'cinq', VI: 'six', VII: 'sept' };
  const GENRE = [[/^m\(maj7\)/, ' mineur majeur sept'], [/^maj7/, ' majeur sept'], [/^maj9/, ' majeur neuf'], [/^m7♭5/, ' mineur sept bémol cinq'], [/^m7/, ' mineur sept'], [/^m9/, ' mineur neuf'], [/^m6/, ' mineur six'], [/^m/, ' mineur'], [/^°7/, ' diminué sept'], [/^°/, ' diminué'], [/^7sus4/, ' sept suce quatre'], [/^sus4/, ' suce quatre'], [/^sus2/, ' suce deux'], [/^7/, ' sept'], [/^9/, ' neuf'], [/^6/, ' six']];
  const alter = a => a === '♯' ? ' dièse' : a === '♭' ? ' bémol' : '';
  function prononcer(t) {
    return String(t)
      .replace(/(^|[^\p{L}])(Do|Ré|Mi|Fa|Sol|La|Si)([♯♭]?)((?:m\(maj7\)|maj[79]|m7♭5|m[679]?|°7?|7sus4|sus[24]|[679])?)(?![\p{L}\d])/gu, (_, av, n, a, g) => av + n + alter(a) + (g ? GENRE.find(([r]) => r.test(g))[1] : ''))
      .replace(/(^|[^\p{L}\d])([♯♭]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(7|°)?(?![\p{L}\d'’])/gu, (_, av, a, r, s) => av + ROMAINS[r.toUpperCase()] + alter(a) + (s === '7' ? ' sept' : s ? ' diminué' : '') + ',')
      .replace(/♯/g, ' dièse ').replace(/♭/g, ' bémol ').replace(/↔/g, ' et ').replace(/→/g, ', puis ').replace(/\+\s?(\d)/g, 'plus $1').replace(/(\d)\/(\d)/g, '$1 sur $2').replace(/[«»*]/g, ' ').replace(/,\s*([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
  }
  // Coupe en phrases sans rien perdre : la somme des morceaux redonne le texte.
  const decouper = t => (String(t).match(/[^.!?]+(?:[.!?]+(?=\s|$)\s*|[.!?]+|$)/g) || []).reduce((l, m) => { const p = l.at(-1); if (p !== undefined && (p.trim().length < 12 || /[^\s]$/.test(p))) l[l.length - 1] = p + m; else l.push(m); return l; }, []);

  const francaise = () => { const l = S.getVoices().filter(v => /^fr/i.test(v.lang)); return l.find(v => v.localService && /^fr[-_]FR/i.test(v.lang)) || l.find(v => v.localService) || l[0] || null; };
  function dire(i) {
    clearTimeout(garde); const n = ++jeton; S.cancel(); if (i >= phrases.length) return arreter();
    Object.assign(etat, { i, joue: true, pause: false, erreur: '' }); const u = new SpeechSynthesisUtterance(prononcer(phrases[i])), v = francaise(); u.lang = v ? v.lang : 'fr-FR'; if (v) u.voice = v; u.rate = etat.vitesse;
    const rate = () => { if (n !== jeton) return; jeton++; clearTimeout(garde); S.cancel(); Object.assign(etat, { joue: false, pause: false, erreur: S.getVoices().length && !francaise() ? 'Ton téléphone n’a pas de voix française. Installe-la dans ses réglages, « Synthèse vocale ».' : 'La voix du téléphone ne répond pas. Vérifie « Synthèse vocale » dans ses réglages.' }); abonne(); };
    u.onstart = () => clearTimeout(garde); u.onend = () => { if (n === jeton) dire(i + 1); }; u.onerror = rate;
    garde = setTimeout(rate, 6000); S.speak(u); abonne();
  }
  const lire = l => { phrases = l.filter(x => x.trim()); etat.total = phrases.length; if (S && phrases.length) dire(0); };
  function arreter() { jeton++; clearTimeout(garde); S?.cancel(); phrases = []; Object.assign(etat, { joue: false, pause: false, i: 0, total: 0, erreur: '' }); abonne(); }
  // Pause : sur Android la vraie pause est peu fiable. On coupe, puis on reprend au début de la phrase.
  function pause() { if (!etat.total) return; if (etat.pause) return dire(etat.i); jeton++; clearTimeout(garde); S.cancel(); etat.pause = true; abonne(); }
  const aller = d => { if (etat.total) dire(Math.min(etat.total - 1, Math.max(0, etat.i + d))); };
  const VITESSES = [1, 1.5, 2];
  function vitesse(v) { etat.vitesse = VITESSES.includes(v) ? v : 2; if (etat.joue && !etat.pause) dire(etat.i); else abonne(); }
  return { dispo: !!S, etat, VITESSES, prononcer, decouper, lire, arreter, pause, aller, vitesse, suivre: f => { abonne = f; } };
})();
if (typeof module !== 'undefined') module.exports = Voix;
