// Contenu pédagogique. Base : 1 heure par jour, départ avec quelques accords.
const Programme = {
  // Exercices du cahier ouverts à chaque semestre : voir le champ s dans cahier.js.
  semestres: [
    { t: '5 chants, 3 accords', classique: 'Menuet en sol, Petzold', style: 'Pentatonique majeure', buts: [
      ['Culte', '5 chants joués sans arrêt, avec 3 accords'], ['Culte', 'Garder le rythme même après une faute'], ['Classique', 'Menuet en sol, première partie puis entier'],
      ['Style', 'Pentatonique majeure en do, sol, fa et ré'], ['Théorie', 'Lire les notes des deux clés'], ['Théorie', '3 positions des accords de do, fa, sol, ré, la'], ['Oreille', 'Distinguer majeur et mineur, 8 fois sur 10'], ['Cahier', 'Les 40 premiers exercices du cahier'], ['Accords', '72 positions : accords majeurs et mineurs'], ['Méthode', '5 chants découpés, chaque passage relié au suivant'], ['Gestes', '4 gestes à 60, à chaque main']] },
    { t: '15 chants à deux mains', classique: 'Prélude en do majeur, Bach', style: 'Reggae, accords à contretemps', buts: [
      ['Culte', '15 chants, basse à gauche et accords à droite'], ['Culte', 'Accompagner une personne qui chante'], ['Classique', 'Prélude en do majeur, en entier'],
      ['Style', 'Reggae régulier à 70, puis à 80'], ['Théorie', 'Les 12 accords majeurs et mineurs'], ['Théorie', "Suivre un chant avec l'enchaînement doux"], ['Oreille', "Trouver la basse d'un chant simple"], ['Cahier', '45 exercices : tons parents, origine des accords, autres instruments'], ['Accords', '216 positions : sus, septièmes, mineur 7, majeur 7'], ['Méthode', 'Partir de n’importe quel passage de 5 chants'], ['Gestes', '4 gestes de plus : Alberti, notes courtes, saut, pouce']] },
    { t: 'Un culte entier', classique: 'Lettre à Élise, première partie, Beethoven', style: 'Pentatonique mineure et blues', buts: [
      ['Culte', 'Jouer tous les chants d’un culte'], ['Culte', "Changer de ton d'un demi-ton ou d'un ton"], ['Classique', 'Lettre à Élise, première partie'],
      ['Style', 'Blues de 12 mesures en do, fa et sol'], ['Théorie', 'Gammes majeures dans les 12 tons'], ['Oreille', 'Reconnaître les accords I, IV et V'], ['Cahier', '23 exercices : triton, blues, accords diminués et augmentés'], ['Accords', '216 positions : diminués, augmentés, sixtes, 2'], ['Méthode', '3 cultes préparés sur 7 jours'], ['Gestes', 'Cinq doigts et doigts croisés, doigtés des 12 gammes majeures']] },
    { t: "Un chant trouvé à l'oreille", classique: 'Prélude en mi mineur, Chopin', style: 'Premiers accords de jazz', buts: [
      ['Culte', "3 chants trouvés à l'oreille"], ['Culte', "Une introduction de 4 mesures avant l'assemblée"], ['Classique', 'Prélude en mi mineur, en entier'],
      ['Style', 'ii V I dans 6 tons'], ['Théorie', 'Accords de septième et leurs renversements'], ['Oreille', 'Reconnaître un accord de septième'], ['Cahier', '24 exercices : ii V I et substitutions'], ['Accords', '372 positions : demi-diminués, mineurs 6, 7sus, neuvièmes'], ['Méthode', '10 chants joués dans la tête, sans piano'], ['Gestes', 'Mélodie et accord dans la même main']] },
    { t: 'Intros et transitions', classique: 'Valse en la mineur, Chopin', style: 'Improviser en jazz', buts: [
      ['Culte', 'Relier deux chants sans silence'], ['Culte', 'Jouer doucement pendant la prière'], ['Classique', 'Valse en la mineur, en entier'],
      ['Style', 'Improviser 12 mesures sur un blues'], ['Théorie', 'ii V I dans les 12 tons'], ['Oreille', 'Rejouer une mélodie de 8 notes'], ['Cahier', '21 exercices : pentatoniques dans le ton, mineur naturel'], ['Accords', '228 positions : quintes seules, accords 4, mineurs ajoutés, 7♭9'], ['Méthode', 'Un chant appris seul en une semaine'], ['Gestes', 'Doigtés des gammes mineures harmoniques']] },
    { t: 'Mener la musique du culte', classique: 'Clair de lune, premier mouvement, Beethoven', style: 'Jazz et reggae mêlés', buts: [
      ['Culte', 'Mener un culte complet, 40 chants connus'], ['Culte', "Suivre un chant annoncé au dernier moment"], ['Classique', 'Clair de lune, premier mouvement'],
      ['Style', 'Un chant en version jazz et en version reggae'], ['Théorie', 'Arranger un chant : intro, couplet, fin'], ['Oreille', "Accompagner un chant inconnu à l'oreille"], ['Cahier', '58 exercices : mineurs, quartes, gammes symétriques'], ['Accords', '348 positions : accords altérés et 6/9'], ['Méthode', '40 chants gardés en forme avec les révisions']] }
  ],
  // Semestre 1 : [théorie au clavier, travail du chant ou du morceau].
  semaines: [
    ['Assise, poignet souple, noms des touches', 'Do et sol, une main puis l’autre'], ['Doigts 1 à 5, noires et croches', 'Do, fa, sol : 4 temps chacun'],
    ['Gamme de do, main droite', 'Progression I IV V I en do'], ['Accord de do, 3 positions', 'Premier chant, accords tenus'],
    ['Clé de sol, de do à sol', 'Premier chant, tempo lent sans arrêt'], ['Gamme de do, main gauche', 'Menuet en sol, mesures 1 à 4, main droite'],
    ['Accords de fa et sol, 3 positions', 'Chant 1 avec enchaînement doux'], ['Clé de fa, de do à sol', 'Menuet, mesures 1 à 4, deux mains'],
    ['Gamme de sol, le fa dièse', 'Deuxième chant, en sol'], ['Pentatonique de do', 'Réponse de 3 notes entre deux phrases'],
    ['Accord de ré, 3 positions', 'Menuet, mesures 5 à 8'], ['Rythme pointé et silences', 'Chants 1 et 2 à la suite'],
    ['Bilan : do et sol au cercle', 'Semaine de révision, rien de nouveau'], ['Gamme de fa, le si bémol', 'Troisième chant, en fa'],
    ['Accords mineurs : la, ré, mi', 'Progression I vi IV V en do'], ['Pentatonique de sol et de fa', 'Menuet, mesures 9 à 16'],
    ['Lire deux clés en même temps', 'Troisième chant, basse et accords'], ['Mesure à 3 temps et à 6/8', 'Quatrième chant, à 3 temps si possible'],
    ['Progression I V vi IV', 'Quatrième chant avec métronome'], ['Gamme de ré', 'Menuet, première partie entière'],
    ['Accord de la majeur, 3 positions', 'Cinquième chant'], ['Nuances : doux et fort', 'Menuet, seconde partie, début'],
    ['Pentatonique de ré', 'Cinquième chant, sans regarder les mains'], ['Révision des 5 tons', 'Menuet entier, lentement'],
    ['Examen blanc : théorie et oreille', 'Les 5 chants devant une personne'], ['Examen du semestre 1', 'Enregistre 3 chants et le menuet']
  ],
  blocs: [
    { id: 'theorie', t: 'Théorie au clavier', part: 10, vue: 'cercle' }, { id: 'chants', t: 'Chants du culte', part: 20, vue: 'chants' },
    { id: 'classique', t: 'Classique', part: 15, vue: 'chants' }, { id: 'style', t: 'Style du jour', part: 10, vue: 'cercle' }, { id: 'oreille', t: 'Oreille', part: 5, vue: 'cercle' }
  ]
};
if (typeof module !== 'undefined') module.exports = Programme;
