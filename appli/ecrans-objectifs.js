// Mes objectifs : objectif, missions, tâches, sous-tâches. Chacun peut avoir une date limite et des cours.
const EcransObjectifs = o => {
  const { D, E, h, $, jauge, dessiner, dire, ouvrirBoite, aller } = o;
  const NIVEAUX = ['Objectif', 'Mission', 'Tâche', 'Sous-tâche'], COULEURS = ['var(--citron)', '#DCC2FF', '#FFCB96', '#8FD3FF'], JOURS_AVANT = 7;
  const S = { plis: {}, brouillon: '' }; let F = null; // F : fiche en cours d'écriture dans la boîte.
  const DESSINS = { date: '<rect x="3" y="4.500" width="16" height="14" rx="3"/><path d="M3 9h16M7.500 2.500v4M14.500 2.500v4"/>', cours: '<path d="M11 6C9 4.500 6 4 3 4.500v12c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-12C16 4 13 4.500 11 6zM11 6v12"/>', plus: '<path d="M11 4v14M4 11h14"/>', crayon: '<path d="M4 18l1-4L15 4l3 3L8 17zM13 6l3 3"/>' };
  const icone = n => `<svg class="i" aria-hidden="true" viewBox="0 0 22 22">${DESSINS[n]}</svg>`, s = n => n > 1 ? 's' : '';
  const guillemets = t => `« ${h(t)} »`;

  /* Chercher et changer */
  const feuilles = n => n.e.length ? n.e.flatMap(feuilles) : [n];
  const mesure = n => { const l = feuilles(n), faits = l.filter(x => x.fait).length; return { sur: l.length, faits, pc: Math.floor(100 * faits / l.length) }; };
  const suite = (n, avant = []) => [[...avant, n], ...n.e.flatMap(x => suite(x, [...avant, n]))]; // Tous les éléments, chacun avec ses parents.
  const tous = () => D.mesObjectifs().flatMap(x => suite(x)), chemin = id => tous().find(c => c.at(-1).id === id);
  function changer(id, f) { const c = chemin(id); if (!c) return null; const racine = copier(c[0]), n = suite(racine).find(x => x.at(-1).id === id); f(n.at(-1), n.at(-2)); D.ecrire(racine.id, racine); return c[0]; }
  const copier = x => JSON.parse(JSON.stringify(x));
  const cocher = (n, oui) => { n.fait = oui; n.e.forEach(x => cocher(x, oui)); };

  /* Dates et cours */
  const dateLongue = d => D.dateDe(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(d.slice(0, 4) !== D.jour().slice(0, 4) && D.ecart(D.jour(), d) > 300 ? { year: 'numeric' } : {}) });
  function reste(d) { const n = D.ecart(D.jour(), d); return n < 0 ? `en retard de ${-n} jour${s(-n)}` : n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`; }
  const majuscule = t => t.replace(/^./, c => c.toUpperCase()), retard = n => n.date && !n.fait && n.date < D.jour();
  const etiquetteDate = n => n.date ? `<span class="ob-et${retard(n) ? ' tard' : ''}">${icone('date')}${dateLongue(n.date)}${n.fait ? '' : ', ' + reste(n.date)}</span>` : '';
  const lecons = () => D.cours().flatMap(l => l.lecons.map(x => ({ id: x.id, t: x.t, livre: l.t }))), lecon = id => lecons().find(x => x.id === id);
  const etiquettesCours = n => n.cours.map(id => { const x = lecon(id); return x ? `<button class="ob-et ob-cours" data-a="acours" data-v="${id}" aria-label="Ouvrir le cours ${h(x.t)}">${icone('cours')}${h(x.t)}</button>` : ''; }).join('');
  const etiquettes = n => { const x = etiquetteDate(n) + etiquettesCours(n); return x && `<div class="ob-ets">${x}</div>`; };

  /* Zone de Parcours */
  const ranger = l => [...l].sort((a, b) => a.fait - b.fait || (a.date || '9').localeCompare(b.date || '9') || a.cree.localeCompare(b.cree));
  function zone() {
    const l = ranger(D.mesObjectifs());
    return `<h2>Mes objectifs</h2>${l.length ? l.map((n, i) => { const m = mesure(n); return `<button class="ob" style="background:${n.fait ? '#fff' : COULEURS[i % 4]}" data-a="obouvrir" data-v="${n.id}"><b class="ob-t">${h(n.t)}</b><span class="ob-j">${jauge(m.pc, n.t)}<b>${m.pc} %</b></span><span class="petit">${n.fait ? 'Objectif atteint' : n.e.length ? `${n.e.length} mission${s(n.e.length)}, ${m.faits} pas fait${s(m.faits)} sur ${m.sur}` : 'Ajoute ta première mission'}</span>${n.date ? `<span class="ob-ets">${etiquetteDate(n)}</span>` : ''}</button>`; }).join('') : '<p>Écris ce que tu veux réussir, puis coupe-le en petits pas.</p>'}
    <button class="b v large" data-a="obnouveau" data-v="0">${icone('plus')} Nouvel objectif</button>`;
  }

  /* Un objectif ouvert */
  const caseFaite = n => `<label class="ob-k"><input type="checkbox" id="ob-${n.id}" data-c="obfait" data-v="${n.id}"${n.fait ? ' checked' : ''} aria-label="Fait : ${h(n.t)}"></label>`;
  const crayon = n => `<button class="ob-m" data-a="obmodifier" data-v="${n.id}" aria-label="Modifier ${h(n.t)}">${icone('crayon')}</button>`;
  const ajouter = (niv, id) => `<button class="ob-aj" data-a="obnouveau" data-v="${niv}@${id}">${icone('plus')} ${NIVEAUX[niv]}</button>`;
  const ligne = n => `<div class="ob-l${n.fait ? ' ok' : ''}">${caseFaite(n)}<div><p>${h(n.t)}</p>${etiquettes(n)}</div>${crayon(n)}</div>`;
  const tache = n => `<div class="ob-tache"><div class="fort">${ligne(n)}</div><div class="ob-sous">${n.e.map(ligne).join('')}${ajouter(3, n.id)}</div></div>`;
  function mission(n, i, ouverte) {
    const m = mesure(n);
    return `<section class="ob" style="background:${n.fait ? '#fff' : COULEURS[i % 4]}"><div class="ob-tete"><button data-a="obplier" data-v="${n.id}" aria-expanded="${ouverte}"><span class="petit">Mission ${i + 1}, ${ouverte ? 'fermer' : 'ouvrir'}</span><b class="ob-t">${h(n.t)}</b></button>${n.e.length ? '' : caseFaite(n)}${crayon(n)}</div><span class="ob-j">${jauge(m.pc, n.t)}<b>${m.pc} %</b></span>${etiquettes(n)}${ouverte ? n.e.map(tache).join('') + ajouter(2, n.id) : ''}</section>`;
  }
  const estOuverte = (n, l) => S.plis[n.id] ?? n === l.find(x => !x.fait);
  function vue() {
    const n = D.mesObjectifs().find(x => x.id === E.objectif); if (!n) { E.objectif = null; return null; } const m = mesure(n);
    return `<div class="l e"><button class="b c" data-a="obliste">Mes objectifs</button><button class="b c" data-a="obmodifier" data-v="${n.id}">Modifier</button></div><h1 style="font-size:33px;margin-top:18px;overflow-wrap:anywhere">${h(n.t)}</h1>
    ${n.e.length ? `<div class="gros-j"><p><b>${m.pc} %</b> ${m.faits} pas fait${s(m.faits)} sur ${m.sur}</p><div style="display:flex">${jauge(m.pc, n.t)}</div></div>` : ''}${etiquettes(n)}
    ${n.fait ? '<div class="carte" role="status" style="background:var(--citron);margin-top:14px"><h3>Objectif atteint. Bravo !</h3></div>' : ''}${n.e.map((x, i) => mission(x, i, estOuverte(x, n.e))).join('') || '<p style="margin-top:16px">Une mission est une grande étape. Exemple : connaître les accords du chant.</p>'}
    <button class="b v large" data-a="obnouveau" data-v="1@${n.id}">${icone('plus')} Nouvelle mission</button>${n.e.length ? '' : `<button class="b c large" data-a="obatteint" data-v="${n.id}">${n.fait ? 'Pas encore atteint' : 'Marquer comme atteint'}</button>`}`;
  }

  /* Accueil : en retard, puis les 7 jours qui viennent. */
  function bientot() {
    const fin = D.plus(D.jour(), JOURS_AVANT), l = tous().filter(c => { const n = c.at(-1); return n.date && n.r && !n.fait && n.date <= fin; }).sort((a, b) => a.at(-1).date.localeCompare(b.at(-1).date)); if (!l.length) return '';
    return `<h2>Bientôt à finir</h2>${l.slice(0, 3).map(c => { const n = c.at(-1), tard = retard(n); return `<div class="ob" style="background:${tard ? 'var(--rose)' : '#fff'}"><p class="petit">${NIVEAUX[c.length - 1]}${c.length > 1 ? ', ' + h(c[0].t) : ''}</p><b class="ob-t">${h(n.t)}</b>${etiquettes(n)}<div class="deux"><button class="b" data-a="obouvrir" data-v="${n.id}">${tard ? 'Je le fais' : 'Ouvrir'}</button><button class="b c" data-a="obdate" data-v="${n.id}">Changer la date</button></div></div>`; }).join('')}<button class="b c large" data-a="obliste">${l.length > 3 ? `Voir les ${l.length} et mes objectifs` : 'Voir tous mes objectifs'}</button>`;
  }

  /* Dans un cours : à quoi il sert */
  function pourCours(id) {
    const l = tous().filter(c => c.at(-1).cours.includes(id));
    return `${l.length ? `<h2>Ce cours sert à</h2>${l.map(c => { const n = c.at(-1); return `<div class="carte"><p class="petit doux">${NIVEAUX[c.length - 1]}${c.length > 1 ? ', ' + h(c[0].t) : ''}</p><h3 style="margin-top:3px;overflow-wrap:anywhere">${h(n.t)}</h3><div class="deux"><button class="b v" data-a="obatteint" data-v="${n.id}">${n.fait ? 'Pas encore fait' : 'Marquer fait'}</button><button class="b c" data-a="obouvrir" data-v="${n.id}">Voir l’objectif</button></div></div>`; }).join('')}` : ''}<button class="b large" data-a="obrelier" data-v="${id}">${icone('cours')} Connecter à un objectif</button>`;
  }
  // Depuis un cours : cocher les éléments déjà écrits, ou en créer un nouveau.
  function boiteRelier(id) {
    const x = lecon(id), l = tous(); if (!x) return; if (!l.length) return ouvrir({ niv: 0, cours: [id] });
    ouvrirBoite(`${tete('Connecter ce cours', guillemets(x.t))}${l.map(c => { const n = c.at(-1); return choix(n.cours.includes(id), 'obrelie', `${n.id}@${id}`, n.t, NIVEAUX[c.length - 1], 14 * (c.length - 1)); }).join('')}<button class="b large" data-a="obneufcours" data-v="${id}">${icone('plus')} Écrire une nouvelle tâche</button><button class="b v large" data-a="fermer">Terminé</button>`);
  }

  /* Boîte : écrire, choisir la date, connecter un cours */
  const tete = (t, d, retour) => `<div class="l e" style="align-items:flex-start;flex-wrap:nowrap"><h2 style="margin:6px 0 0;font-size:24px">${t}</h2><button class="b c" data-a="${retour ? 'obform' : 'fermer'}">${retour ? 'Retour' : 'Fermer'}</button></div>${d ? `<p class="petit doux" style="overflow-wrap:anywhere">${d}</p>` : ''}`;
  const choix = (oui, a, v, t, d, marge = 0) => `<button class="ob-c" role="checkbox" aria-checked="${oui}" data-a="${a}" data-v="${v}" style="margin-left:${marge}px"><i aria-hidden="true">${oui ? '✓' : ''}</i><span>${h(t)}<small>${h(d)}</small></span></button>`;
  const parents = () => F.niv ? tous().filter(c => c.length === F.niv) : [];
  function ouvrir(x) { F = { id: '', niv: 0, parent: '', t: x.id ? '' : S.brouillon, date: '', r: true, cours: [], ...x }; formulaire(); if (!F.id) $('#ob-t')?.focus(); }
  function formulaire() {
    const p = parents(), manque = F.niv && !p.length; if (F.niv && !p.some(c => c.at(-1).id === F.parent)) F.parent = (p.find(c => c.some(n => n.id === F.parent || n.id === E.objectif)) || p[0])?.at(-1).id || '';
    const c = F.id ? chemin(F.id) : p.find(x => x.at(-1).id === F.parent), limite = (F.id ? c.slice(0, -1) : c || []).filter(n => n.date).at(-1), freres = F.id && c.length > 1 ? c.at(-2).e : [], rang = freres.findIndex(n => n.id === F.id);
    ouvrirBoite(`<form id="fobjectif">${tete(F.id ? 'Modifier' : 'Ajouter', F.id ? NIVEAUX[F.niv] : '')}
    ${F.id ? '' : `<div class="ob-niv" role="group" aria-label="Que veux-tu ajouter ?">${NIVEAUX.map((t, i) => `<button type="button" data-a="obniveau" data-v="${i}" aria-pressed="${i === F.niv}">${t}</button>`).join('')}</div>`}
    ${manque ? `<p style="margin-top:14px;font-weight:650">Il faut d’abord écrire ${['', 'un objectif', 'une mission', 'une tâche'][F.niv]}.</p>` : `${F.id || !F.niv ? '' : `<label class="champ">Dans ${['', 'quel objectif', 'quelle mission', 'quelle tâche'][F.niv]} ?<select id="ob-parent">${p.map(x => `<option value="${x.at(-1).id}"${x.at(-1).id === F.parent ? ' selected' : ''}>${h(x.at(-1).t)}</option>`).join('')}</select></label>`}
    <label class="champ">${F.niv ? 'Que veux-tu faire ?' : 'Que veux-tu réussir ?'}<input id="ob-t" maxlength="160" autocomplete="off" value="${h(F.t)}"></label><p id="ob-err" role="alert" style="font-weight:700"></p>
    <button type="button" class="ob-r" data-a="obcalendrier">${icone('date')}<span>${F.date ? `À finir le ${D.dateDe(F.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}<small>${majuscule(reste(F.date))}</small>` : 'Date limite<small>Aucune</small>'}</span><u>${F.date ? 'Changer' : 'Choisir'}</u></button>
    ${limite && F.date > limite.date ? `<p class="petit" style="margin-top:6px;font-weight:650">Attention : c’est après la date de ${guillemets(limite.t)}, le ${dateLongue(limite.date)}.</p>` : ''}
    ${F.cours.map(id => { const x = lecon(id); return x ? `<div class="ob-r">${icone('cours')}<span>${h(x.t)}<small>${h(x.livre)}</small></span><button type="button" data-a="obretirer" data-v="${id}" aria-label="Retirer le cours ${h(x.t)}"><u>Retirer</u></button></div>` : ''; }).join('')}
    <button type="button" class="ob-aj" data-a="obcours">${icone('plus')} Connecter un ${F.cours.length ? 'autre ' : ''}cours</button><p class="petit doux">La date et le cours ne sont pas obligatoires.</p>
    <button class="b v large" type="submit">Enregistrer</button>`}
    ${F.id ? `<div class="deux">${freres.length > 1 ? `<button type="button" class="b c" data-a="obmonter" data-v="-1"${rang ? '' : ' disabled'}>Monter</button><button type="button" class="b c" data-a="obmonter" data-v="1"${rang < freres.length - 1 ? '' : ' disabled'}>Descendre</button>` : ''}</div><button type="button" class="b c large" data-a="oboter">Supprimer</button>` : ''}</form>`);
  }
  const moisDe = d => d.slice(0, 7), moisPlus = (m, n) => { const [a, b] = m.split('-').map(Number), d = new Date(a, b - 1 + n, 1, 12); return moisDe(D.jour(d)); };
  function dansUnMois() { const a = D.jour(), m = moisPlus(moisDe(a), 1), dernier = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(); return `${m}-${String(Math.min(dernier, +a.slice(8))).padStart(2, '0')}`; }
  const RAPIDES = { dimanche: ['Dimanche', () => D.plus(D.jour(), 7 - D.dateDe(D.jour()).getDay())], semaine: ['Dans 1 semaine', () => D.plus(D.jour(), 7)], mois: ['Dans 1 mois', dansUnMois], sans: ['Sans date', () => ''] };
  function calendrier() {
    const a = D.jour(), un = D.dateDe(F.mois + '-01'), debut = D.plus(F.mois + '-01', -((un.getDay() + 6) % 7)), n = Math.ceil(((un.getDay() + 6) % 7 + new Date(un.getFullYear(), un.getMonth() + 1, 0).getDate()) / 7) * 7;
    ouvrirBoite(`${tete('Date limite', h(F.t), !F.seul)}<div class="ob-niv">${Object.entries(RAPIDES).map(([k, [t, f]]) => `<button data-a="obrapide" data-v="${k}" aria-pressed="${F.date === f()}">${t}</button>`).join('')}</div>
    <div class="l e" style="margin-top:14px"><button class="b c r" data-a="obmois" data-v="-1" aria-label="Mois d’avant"${F.mois <= moisDe(a) ? ' disabled' : ''}>‹</button><h3 aria-live="polite">${majuscule(un.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</h3><button class="b c r" data-a="obmois" data-v="1" aria-label="Mois d’après">›</button></div>
    <div class="ob-cal">${['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map(x => `<i>${x}</i>`).join('')}${Array.from({ length: n }, (_, i) => D.plus(debut, i)).map(d => moisDe(d) !== F.mois ? '<span></span>' : `<button data-a="objour" data-v="${d}" aria-pressed="${d === F.date}" aria-label="${D.dateDe(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}"${d < a ? ' disabled' : ''}>${+d.slice(8)}</button>`).join('')}</div>
    <p role="status" style="margin-top:12px;font-weight:750">${F.date ? `${majuscule(D.dateDe(F.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))}, ${reste(F.date)}` : 'Sans date limite'}</p>
    ${F.date ? `<label class="choix"><input type="checkbox" id="ob-rappel"${F.r ? ' checked' : ''}><span>Me le rappeler sur l’Accueil, 1 semaine avant</span></label>` : ''}<button class="b v large" data-a="obdateok">${F.date ? 'Choisir cette date' : 'Continuer sans date'}</button>`);
  }
  const sansAccent = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function coursTrouves() {
    const q = sansAccent(F.q.trim()), l = lecons().filter(x => !q || sansAccent(x.t + ' ' + x.livre).includes(q));
    return l.length ? l.map(x => choix(F.cours.includes(x.id), 'obcoche', x.id, x.t, x.livre)).join('') : '<p style="margin-top:10px">Aucun cours trouvé. Essaie un mot plus court.</p>';
  }
  function boiteCours() {
    ouvrirBoite(lecons().length ? `${tete('Connecter un cours', F.t && guillemets(F.t), true)}<label class="champ">Chercher un cours<input id="ob-q" type="search" autocomplete="off" value="${h(F.q)}"></label><div id="ob-cours">${coursTrouves()}</div><div class="ob-bas"><button class="b v large" data-a="obform" id="ob-n">${texteCours()}</button></div>`
      : `${tete('Connecter un cours', '', true)}<p style="margin-top:12px">Tes cours ne sont pas encore sur cet appareil. Va dans Parcours, puis touche « Restaurer » et choisis le fichier Mes-donnees-privees.txt.</p>`);
  }
  const texteCours = () => F.cours.length ? `Garder ${F.cours.length} cours` : 'Continuer sans cours';

  function envoyer() {
    if (!F) return; const t = F.t.trim(); if (!t) { $('#ob-err').textContent = 'Écris quelques mots.'; $('#ob-t').focus(); return; } const n = { t, date: F.date, r: F.r, cours: F.cours };
    if (F.id) changer(F.id, x => Object.assign(x, n));
    else { S.brouillon = ''; if (!F.niv) { E.objectif = D.nouvelId('objectif-'); D.ecrire(E.objectif, { ...n, fait: false, e: [], cree: D.jour() }); } else { const id = D.nouvelId('n'); changer(F.parent, x => x.e.push({ ...n, id, fait: false, e: [] })); const c = chemin(id); if (!c) { $('#ob-err').textContent = 'La liste est pleine : 40 lignes au maximum.'; return; } S.plis[c[1].id] = true; } }
    const nouveau = !F.id && (!F.niv || E.vue !== 'parcours'); if (nouveau && F.niv) E.objectif = chemin(F.parent)[0].id; F = null; $('#boite').close(); if (nouveau) aller('parcours'); else dessiner(); dire('Enregistré : ' + t);
  }
  function ouvrirObjectif(id) { const c = chemin(id); if (!c) return; E.but = null; E.objectif = c[0].id; if (c[1]) S.plis[c[1].id] = true; aller('parcours'); if (c[1]) $('#ob-' + (c.at(-1).e.length && c.length === 2 ? c.at(-1).e[0].id : id))?.scrollIntoView({ block: 'center' }); }
  function basculer(id, oui) { const c = chemin(id), avant = c && !c[0].fait; changer(id, n => cocher(n, oui ?? !n.fait)); dessiner(); if (avant && chemin(id)[0].fait) dire('Objectif atteint. Bravo !'); }

  const actions = {
    obliste: () => { E.but = null; E.objectif = null; aller('parcours'); $('#mes-objectifs')?.scrollIntoView(); }, obouvrir: ouvrirObjectif, obplier: id => { S.plis[id] = !estOuverte(chemin(id).at(-1), chemin(id)[0].e); dessiner(); },
    obnouveau: v => { const [niv, parent = ''] = v.split('@'); ouvrir({ niv: +niv, parent }); }, obmodifier: id => { const c = chemin(id); if (c) { const n = c.at(-1); ouvrir({ id, niv: c.length - 1, t: n.t, date: n.date, r: n.r, cours: [...n.cours] }); } },
    obniveau: v => { F.niv = +v; formulaire(); }, obform: () => formulaire(), obcalendrier: () => { F.mois = moisDe(F.date >= D.jour() ? F.date : D.jour()); calendrier(); },
    obdate: id => { actions.obmodifier(id); F.seul = true; actions.obcalendrier(); }, obrapide: k => { F.date = RAPIDES[k][1](); if (F.date) F.mois = moisDe(F.date); calendrier(); }, obmois: v => { F.mois = moisPlus(F.mois, +v); calendrier(); }, objour: d => { F.date = d; calendrier(); }, obdateok: () => F.seul ? envoyer() : formulaire(),
    obcours: () => { F.q = ''; boiteCours(); }, obretirer: id => { F.cours = F.cours.filter(x => x !== id); formulaire(); }, obcoche: id => { F.cours = F.cours.includes(id) ? F.cours.filter(x => x !== id) : [...F.cours, id].slice(0, 10); $('#ob-cours').innerHTML = coursTrouves(); $('#ob-n').textContent = texteCours(); document.querySelector(`[data-a=obcoche][data-v="${id}"]`)?.focus({ preventScroll: true }); },
    obrelier: boiteRelier, obrelie: v => { const [id, cours] = v.split('@'); changer(id, n => { n.cours = n.cours.includes(cours) ? n.cours.filter(x => x !== cours) : [...n.cours, cours]; }); boiteRelier(cours); dessiner(); }, obneufcours: id => ouvrir({ niv: Math.min(2, Math.max(...tous().map(c => c.length))), cours: [id] }),
    obatteint: id => basculer(id), obmonter: v => { changer(F.id, (n, p) => { const i = p.e.indexOf(n); p.e.splice(i, 1); p.e.splice(i + +v, 0, n); }); formulaire(); dessiner(); },
    oboter: () => { const { id, niv, t } = F, c = chemin(id), avant = c[0]; if (niv) changer(id, (n, p) => { p.e.splice(p.e.indexOf(n), 1); if (!p.e.length) p.fait = false; }); else { D.supprimer(id); E.objectif = null; } F = null; $('#boite').close(); dessiner(); dire('Supprimé : ' + t, () => { D.ecrire(avant.id, avant); dessiner(); }); }
  };
  function saisie(t) { if (t.id === 'ob-t') { F.t = t.value; if (!F.id) S.brouillon = t.value; } else if (t.id === 'ob-q') { F.q = t.value; $('#ob-cours').innerHTML = coursTrouves(); } else return false; return true; }
  function change(t) { if (t.dataset.c === 'obfait') basculer(t.dataset.v, t.checked); else if (t.id === 'ob-rappel') F.r = t.checked; else if (t.id === 'ob-parent') { F.parent = t.value; formulaire(); } else return false; return true; }
  const chercher = va => tous().filter(c => va(c.at(-1).t)).map(c => ({ t: c.at(-1).t, d: NIVEAUX[c.length - 1], a: 'obouvrir', v: c.at(-1).id }));
  return { zone, vue, bientot, pourCours, actions, saisie, change, envoyer, chercher };
};
