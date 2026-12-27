// Méthode de travail. Idées et pages : Chuan C. Chang, « Fondamentaux de la pratique du piano », 3e édition. Textes réécrits.
const Methode = (() => {
  // Les 7 marches d'un passage, dans l'ordre.
  const MARCHES = ['Main droite de mémoire', 'Main gauche de mémoire', 'Chaque main plus vite que le chant', 'Deux mains, lentement', 'Deux mains, au tempo', 'Relié au passage suivant', 'Joué dans la tête'];

  // Découpe d'après les accords. Deux lignes aux mêmes accords forment un seul passage à apprendre.
  function decouper(notes) {
    const vus = new Map(); let partie = '';
    for (const brut of String(notes).split('\n')) {
      const l = brut.trim(), acc = [...l.matchAll(/\[([^\]]{1,14})\]/g)].map(m => m[1].trim());
      if (!acc.length) { if (SECTION.test(l) && l.length < 30) partie = l.replace(/\s*:$/, ''); continue; }
      const cle = acc.join(' '), p = vus.get(cle);
      if (p) { p.x++; continue; }
      const mots = l.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      vus.set(cle, { n: ((partie ? partie + ' : ' : '') + (mots || cle)).slice(0, 60), x: 1, d: false, e: 0, v: '', a: acc });
    }
    return [...vus.values()].slice(0, 40);
  }
  // Feuille copiée d'un site : accords écrits au-dessus des paroles. Rend « [Sol]paroles ». Un texte déjà entre crochets ne change pas.
  const ACCORD = /^(do|r[eé]|mi|fa|sol|la|si|[A-G])(#|b|♯|♭)?(m|maj|min|dim|aug|sus|add|°|ø|\+|\d|[()#b♯♭])*(\/(do|r[eé]|mi|fa|sol|la|si|[A-G])(#|b|♯|♭)?)?$/i;
  const SECTION = /^(couplet|refrain|pont|intro|introduction|fin|final|strophe|verset|chorus|verse|bridge|outro|coda|interlude|instrumental|partie(?= \d)|pré-?refrain|pre-?chorus)\b/i;
  function crochets(texte) {
    const T = String(texte); if (T.includes('[')) return T;
    const L = T.replace(/\t/g, '    ').split('\n').map(l => l.trimEnd()), estAccords = l => !!l.trim() && l.trim().split(/\s+/).every(m => ACCORD.test(m)), sortie = [];
    for (let i = 0; i < L.length; i++) {
      if (!estAccords(L[i])) { sortie.push(L[i].trim()); continue; }
      const places = [...L[i].matchAll(/\S+/g)], dessous = L[i + 1] || '';
      if (!dessous.trim() || SECTION.test(dessous.trim()) || estAccords(dessous)) { sortie.push(places.map(m => `[${m[0]}]`).join(' ')); continue; }
      let l = dessous.padEnd(places.at(-1).index);
      for (const m of places.reverse()) l = l.slice(0, m.index) + `[${m[0]}]` + l.slice(m.index);
      sortie.push(l.trim()); i++;
    }
    return sortie.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function parMesures(total, pas = 4) {
    const l = [];
    for (let a = 1; a <= total && l.length < 40; a += pas) { const b = Math.min(total, a + pas - 1); l.push({ n: a === b ? `Mesure ${a}` : `Mesures ${a} à ${b}`, x: 1, d: false, e: 0, v: '' }); }
    return l;
  }
  // Accords d'un passage, retrouvés dans la feuille du chant.
  const accordsDuPassage = (notes, p) => decouper(notes).find(x => x.n === p.n)?.a || [];
  const part = (l, f) => { const t = l.reduce((s, p) => s + p.x, 0); return t ? Math.round(100 * l.filter(f).reduce((s, p) => s + p.x, 0) / t) : 0; };
  // Passage à travailler : pas encore vu aujourd'hui, difficile, déjà commencé, puis l'ordre du chant.
  function prochain(l, auj) {
    const c = l.map((p, i) => ({ p, i })).filter(o => o.p.e < 7);
    c.sort((a, b) => (a.p.v === auj) - (b.p.v === auj) || b.p.d - a.p.d || (b.p.e > 0) - (a.p.e > 0) || a.i - b.i);
    return c.length ? c[0].i : -1;
  }

  const allure = (t, part) => Math.max(20, Math.round(t * part));
  // Séance guidée d'environ 6 minutes pour la marche e. m : D, G, DG ou T (tête).
  function seance(e, tempo) {
    const t = tempo || 72, lent = allure(t, .5), moyen = allure(t, .75), vite = allure(t, 1.1);
    const fin = m => ({ m, s: 40, t: 'Dernière fois, lente', d: 'Joue une fois à moitié du tempo. Cette dernière fois compte le plus : ne la saute pas.', bpm: lent });
    const memoire = (m, a) => { const n = { D: 'main droite', G: 'main gauche' }; return [
      { m, s: 60, t: 'Trouve tes doigts', d: `Joue la ${n[m]} seule, très lentement. Choisis tes doigts, puis garde toujours les mêmes.` },
      { m, s: 60, t: 'Sans regarder la feuille', d: `Retourne la feuille. Joue la ${n[m]} de mémoire. Tu bloques ? Regarde une seconde, puis recommence.` },
      { m: a, s: 45, t: 'Change de main', d: `Joue la ${n[a]} du même passage. L’autre main se repose.` },
      { m, s: 60, t: 'Sans regarder les touches', d: 'Ferme les yeux si tu peux. Sens les touches avant d’appuyer.' },
      { m: 'T', s: 30, t: 'Dans ta tête', d: 'Mains sur les genoux. Entends le passage et vois les touches.' }, fin(m)]; };
    return [
      () => memoire('D', 'G'), () => memoire('G', 'D'),
      () => [
        { m: 'D', s: 45, t: 'Tout ensemble', d: 'Main droite. Prends chaque groupe de notes comme un seul accord. Joue-le 4 fois.' },
        { m: 'G', s: 45, t: 'Tout ensemble', d: 'Main gauche. Même travail : 4 fois chaque groupe, poignet souple.' },
        { m: 'D', s: 45, t: 'Au tempo du chant', d: 'Main droite, notes normales.', bpm: t }, { m: 'G', s: 45, t: 'Au tempo du chant', d: 'Main gauche, notes normales.', bpm: t },
        { m: 'D', s: 45, t: 'Un peu plus vite', d: 'Main droite. Cette avance te donnera de la marge à deux mains.', bpm: vite }, { m: 'G', s: 45, t: 'Un peu plus vite', d: 'Main gauche. Tu te crispes ? Reviens au tempo du chant.', bpm: vite }, fin('DG')],
      () => [
        { m: 'DG', s: 60, t: 'Version simple', d: 'Une basse et un accord sur le premier temps. Rien d’autre. Garde le rythme.', bpm: moyen },
        { m: 'G', s: 45, t: 'La gauche tourne', d: 'Joue la main gauche en boucle, jusqu’à ne plus y penser.' },
        { m: 'DG', s: 75, t: 'Ajoute la droite', d: 'La gauche continue. Ajoute la droite note par note.' },
        { m: 'DG', s: 45, t: 'Notes courtes', d: 'Joue tout détaché, doucement. Les deux mains doivent tomber ensemble.', bpm: lent },
        { m: 'DG', s: 60, t: 'Normal, lentement', d: 'Joue lié, à moitié du tempo.', bpm: lent }, fin('DG')],
      () => [
        { m: 'D', s: 30, t: 'Droite au tempo', d: 'Une ou deux fois.', bpm: t }, { m: 'G', s: 30, t: 'Gauche au tempo', d: 'Une ou deux fois.', bpm: t },
        { m: 'DG', s: 60, t: 'Trois quarts du tempo', d: 'Deux mains. Lis une mesure d’avance dans ta tête.', bpm: moyen },
        { m: 'DG', s: 60, t: 'Au tempo, avec le clic', d: 'Vérifie ton rythme. Une faute ? Continue.', bpm: t },
        { m: 'DG', s: 60, t: 'Au tempo, sans le clic', d: 'Coupe le métronome. Écoute ton son.' }, fin('DG')],
      () => [
        { m: 'DG', s: 60, t: 'La jointure', d: 'Joue la fin du passage et le premier accord du suivant. Recommence.' },
        { m: 'DG', s: 60, t: 'Depuis le passage d’avant', d: 'Pars un passage plus tôt. Traverse sans ralentir.', bpm: moyen },
        { m: 'DG', s: 75, t: 'Sans arrêt', d: 'Joue les trois passages. Une faute ? Garde le rythme et continue.', bpm: t }, fin('DG')],
      () => [
        { m: 'T', s: 60, t: 'Loin du piano', d: 'Tourne le dos au clavier. Joue tout le passage dans ta tête, main par main.' },
        { m: 'DG', s: 45, t: 'Vérifie', d: 'Joue ce passage. Ta tête avait-elle raison ?' },
        { m: 'T', s: 45, t: 'En chantant', d: 'Chante la mélodie et pense les accords, sans jouer.' },
        { m: 'DG', s: 45, t: 'Départ net', d: 'Pose les mains, respire, commence directement ce passage. 3 fois.' }, fin('DG')],
      () => [
        { m: 'DG', s: 45, t: 'À froid', d: 'Joue le passage tout de suite, sans échauffement.', bpm: t }, { m: 'T', s: 30, t: 'Dans ta tête', d: 'Refais-le sans toucher le piano.' }, fin('DG')]
    ][Math.min(7, Math.max(0, e))]();
  }

  // Préparation du culte selon le nombre de jours restants.
  function routine(j) {
    if (j > 7) return { t: 'Finis d’apprendre', l: ['Travaille d’abord les passages difficiles.', 'Tout doit être appris 7 jours avant le culte.', 'Choisis un chant facile à la place, si un chant n’avance pas.'], tempos: [1, .5] };
    if (j > 1) return { t: 'Consolide, rien de nouveau', l: ['Chaque chant : une fois à allure moyenne, puis une fois lentement.', 'Un endroit incertain ? Mains séparées, puis lentement.', 'Joue les 4 premières mesures chaque fois que tu passes devant le piano.'], tempos: [.75, .5] };
    if (j === 1) return { t: 'Veille du culte', l: ['Chaque chant : allure moyenne, puis lentement.', 'Passe les chants dans ta tête, avec les débuts et les fins.', 'Prépare tes feuilles. Couche-toi tôt.'], tempos: [.75, .5] };
    if (j === 0) return { t: 'Aujourd’hui, joue peu', l: ['Chaque chant 3 fois : presque au tempo, moyen, lent. Puis arrête.', 'Garde ton cœur pour l’assemblée.', 'Avant de commencer : épaules basses, souffle lentement, entends la première mesure.'], tempos: [.95, .75, .5] };
    return { t: 'Après le culte', l: ['Rejoue chaque chant une fois, lentement.', 'Marque « difficile » les passages qui ont accroché.', 'Choisis la date et les chants du prochain culte.'], tempos: [.5] };
  }

  // Gestes. mo : suite de frappes, chaque frappe est une liste [touche, doigt]. sous : frappes par battement. petits : version plus facile si ça bloque.
  const BL = { D: [60, 62, 64, 65, 67], G: [48, 50, 52, 53, 55] }, CINQ = { D: [1, 2, 3, 4, 5], G: [5, 4, 3, 2, 1] };
  const f = (m, ...rangs) => rangs.map(r => (Array.isArray(r) ? r : [r]).map(i => [BL[m][i], CINQ[m][i]]));
  const deux = (d, g = d) => ({ D: f('D', ...d), G: f('G', ...g) });
  const GESTES = [
    { id: 'accord', s: 0, p: 28, t: 'Accord répété', sous: 4, but: 60, mo: deux([[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]]), fais: 'Les 3 doigts tombent ensemble. 4 accords dans une seule descente de la main.', sert: 'Accompagner sur chaque temps sans te fatiguer.', petits: '2 accords, une pause, 2 accords. Puis 3. Puis 4.' },
    { id: 'quinte', s: 0, p: 25, t: 'Pouce et petit doigt', sous: 4, but: 60, mo: deux([0, 4, 0, 4]), fais: 'Tourne un peu l’avant-bras, comme une clé dans une serrure.', sert: 'Basse et quinte à la main gauche.', petits: 'Joue d’abord les 2 notes ensemble, 4 fois.' },
    { id: 'egrene', s: 0, p: 29, t: 'Accord égrené', sous: 3, but: 60, mo: deux([0, 2, 4, 4, 2, 0]), fais: 'Pose toute la main, puis laisse les doigts parler l’un après l’autre.', sert: 'Jouer doucement pendant la prière.', petits: 'Fais 1‑3, puis 3‑5, puis les trois.' },
    { id: 'lie', s: 0, p: 31, t: 'Lier et relever', sous: 2, but: 60, mo: deux([0, 1, 2, 3, 4, 3, 2, 1]), fais: 'Garde une note jusqu’à la suivante, puis relève vite le doigt.', sert: 'Faire chanter une mélodie de cantique.', petits: 'Seulement 2 notes : do‑ré, do‑ré.' },
    { id: 'alberti', s: 1, p: 25, t: 'Basse d’Alberti', sous: 4, but: 60, mo: deux([0, 4, 2, 4]), fais: 'Pose l’accord entier, puis égrène‑le dans cet ordre. Doigts près des touches.', sert: 'Lettre à Élise, sonates, cantiques calmes.', petits: 'Fais les paires : 1re et 2e note, 2e et 3e, 3e et 4e.' },
    { id: 'court', s: 1, p: 62, t: 'Notes courtes', sous: 2, but: 72, mo: deux([0, 1, 2, 3, 4, 3, 2, 1]), fais: 'Chaque doigt touche et remonte aussitôt. Joue doucement.', sert: 'Reggae net, et mains bien ensemble.', petits: 'Un seul doigt, 4 fois. Puis le suivant.' },
    { id: 'saut', s: 1, p: 70, t: 'Basse, puis accord', sous: 2, but: 72, mo: { D: [[[60, 1], [64, 3], [67, 5]], [[72, 1], [76, 3], [79, 5]]], G: [[[36, 5]], [[52, 5], [55, 2], [60, 1]]] }, fais: 'Décolle tout de suite, file au ras des touches, attends au‑dessus, joue.', sert: 'Le pompage du gospel, du reggae et du ragtime.', petits: 'Fais le trajet sans jouer. Arrive en avance, puis joue.' },
    { id: 'pouce', s: 1, p: 76, t: 'Passage du pouce', sous: 3, but: 60, mo: { D: [[60, 1], [62, 2], [64, 3], [65, 1], [64, 3], [62, 2]].map(x => [x]), G: [[60, 1], [59, 2], [57, 3], [55, 1], [57, 3], [59, 2]].map(x => [x]) }, fais: 'Déplace toute la main avec le pouce. Ne le coince pas sous la paume.', sert: 'Toutes les gammes et les longues mélodies.', petits: 'Seulement le 3 et le pouce, l’un après l’autre.' },
    { id: 'cinq', s: 2, p: 29, t: 'Cinq doigts rapides', sous: 4, but: 60, mo: deux([0, 1, 2, 3, 4, 3, 2, 1]), fais: 'Laisse tomber les 5 doigts presque ensemble, dans l’ordre.', sert: 'Petites réponses entre deux phrases.', petits: 'Fais 1‑2‑3, puis 3‑4‑5, puis tout.' },
    { id: 'croise', s: 2, p: 29, t: 'Doigts croisés 1‑3‑2‑4', sous: 4, but: 60, mo: deux([0, 2, 1, 3], [4, 2, 3, 1]), fais: 'Garde la main calme. Seuls les doigts bougent.', sert: 'Prélude de Bach, phrases de jazz.', petits: 'Fais 1‑3, puis 3‑2, puis 2‑4.' },
    { id: 'compose', s: 3, p: 29, t: 'Deux notes, puis une, puis une', sous: 3, but: 50, mo: deux([[0, 2], 1, 3], [[4, 2], 3, 1]), fais: 'Deux notes ensemble, puis deux notes seules. C’est difficile : reste lent.', sert: 'Mélodie et accord dans la même main.', petits: 'Enlève une note : 1‑3 ensemble, puis 4.' }
  ];
  const cleGeste = (id, m) => id + '-' + m.toLowerCase();
  const acquisGeste = (g, ex) => ['D', 'G'].every(m => (ex[cleGeste(g.id, m)]?.b || 0) >= g.but);
  // Un geste acquis n'est plus à répéter : on passe au suivant.
  const gesteDuJour = (ex, sem) => GESTES.find(g => g.s <= sem && !acquisGeste(g, ex)) || GESTES.find(g => !acquisGeste(g, ex)) || null;

  // Doigtés d'une octave en montant, par hauteur de la tonique : [main droite, main gauche]. Tableaux 1-1 et 1-2, page 74.
  const M5 = ['12312341', '54321321'], DOIGTES = {
    majeure: { 0: M5, 7: M5, 2: M5, 9: M5, 4: M5, 11: ['12312341', '43214321'], 5: ['12341231', '54321321'], 10: ['41231234', '32143213'], 3: ['31234123', '32143213'], 8: ['34123123', '32143213'], 1: ['23123412', '32143213'], 6: ['23412312', '43213214'] },
    mineureH: { 9: M5, 4: M5, 11: ['12312341', '43214321'], 6: ['34123123', '43213214'], 1: ['34123123', '32143213'], 8: ['34123123', '32143213'], 2: M5, 7: M5, 0: M5, 5: ['12341231', '54321321'], 10: ['21231234', '21321432'], 3: ['31234123', '21432132'] }
  };
  const doigts = (pc, gamme, main) => DOIGTES[gamme]?.[pc]?.[main === 'D' ? 0 : 1].split('').map(Number) || null;

  // Règles de travail : ce qu'on fait, à quoi ça sert au culte, page du livre.
  const REGLES = [
    ['Commence par le plus dur', 'Repère le passage qui bloque. Travaille-le en premier, quand tu es frais.', 'Un chant s’arrête toujours au même endroit : c’est là que ton temps rapporte.', 23],
    ['Un petit bout à la fois', 'Prends une ligne ou une mesure. Ajoute toujours le premier accord du bout suivant.', 'Les bouts se recollent seuls, sans trou entre deux phrases.', 23],
    ['Une main, puis l’autre', 'Travaille une main. Change dès qu’elle fatigue. L’autre se repose.', 'La basse devient sûre. Tu peux alors écouter l’assemblée.', 21],
    ['De mémoire dès le début', 'Apprends chaque bout par cœur avant de le répéter.', 'Tu regardes le conducteur, pas ta feuille.', 34],
    ['Relâche tout de suite', 'Joue, puis lâche la tension aussitôt. Épaules et coudes tombent.', 'Un culte dure longtemps. Des mains souples tiennent jusqu’au bout.', 24],
    ['Finis toujours lentement', 'La dernière fois se joue à moitié du tempo, même pressé.', 'Ta tête garde une version propre, pas la version rapide et brouillée.', 54],
    ['Dix minutes, puis autre chose', 'Quand ça n’avance plus, change de passage. Reviens demain.', 'Une partie du progrès se fait la nuit. Dors assez.', 55],
    ['Une faute ? Continue', 'Ne t’arrête pas et ne reprends pas. Corrige le passage après.', 'L’assemblée chante : si tu t’arrêtes, elle s’arrête.', 69],
    ['Le métronome vérifie', 'Règle le tempo, contrôle, puis coupe-le. Pas plus de 10 minutes de suite.', 'Tu apprends à garder le rythme seul, comme à l’église.', 33],
    ['Joue dans ta tête', 'Dans le bus ou au lit, vois les touches et entends le chant.', 'Tu travailles sans piano, et tu sais repartir après un trou.', 40],
    ['Sans pédale d’abord', 'Apprends sans pédale. Ajoute-la à la fin, en la changeant à chaque accord.', 'Les accords restent clairs dans une salle qui résonne.', 91],
    ['Commence à froid', 'Joue un chant connu dès que tu t’assois, sans échauffement.', 'Au culte, personne ne t’attend pendant que tu t’échauffes.', 111]
  ];
  return { MARCHES, REGLES, GESTES, DOIGTES, ACCORD, SECTION, crochets, decouper, accordsDuPassage, parMesures, part, prochain, seance, routine, allure, cleGeste, acquisGeste, gesteDuJour, doigts };
})();
if (typeof module !== 'undefined') module.exports = Methode;
