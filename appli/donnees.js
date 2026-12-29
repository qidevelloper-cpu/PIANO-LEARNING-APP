// Données de l'élève : copie locale immédiate, puis copie dans son compte si elle existe.
const Donnees = (() => {
  const CLE = 'touche-piano-v1', JOUR = 864e5;
  const TYPES = ['Culte', 'Classique', 'Jazz', 'Reggae', 'Exercice', 'Autre'], STATUTS = ['À apprendre', 'En cours', 'Su'];
  const INTERVALLES = [1, 3, 7, 14, 30, 60, 120];
  const ACTIVITES = ['Culte', 'Répétition', 'Cours', 'Gammes', 'Accords', 'Morceau', 'Écoute', 'Théorie', 'Autre'];
  let docs = {}, nuage = null, abonne = () => {}, etat = 'local', files = {};

  const texte = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
  const entier = (x, a, b, d) => Number.isFinite(x) ? Math.min(b, Math.max(a, Math.round(x))) : d;
  const estObjet = x => x && typeof x === 'object' && !Array.isArray(x);
  const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dateDe = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 12); };
  const plus = (s, n) => { const d = dateDe(s); d.setDate(d.getDate() + n); return jour(d); };
  const ecart = (a, b) => Math.round((dateDe(b) - dateDe(a)) / JOUR);
  const estJour = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);
  function lien(s) { try { const u = new URL(texte(s, 500).trim()); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''; } catch { return ''; } }

  // Contrôle chaque document lu : sauvegarde collée, compte ou stockage local.
  // Idées gardées pour un chant : accords de passage, arpège de chaque main, phrases de fin de passage.
  function ideesPropres(d) {
    const zone = x => typeof x.z === 'string' && x.z.length <= 30 ? { z: x.z } : {}; // Section du chant. Sans z, l'idée vaut partout où la ligne revient.
    const l = x => (Array.isArray(x) ? x : []).filter(y => estObjet(y) && typeof y.s === 'string' && y.s.length <= 400), arp = (x, ok) => ok.includes(x) ? x : ''; d = estObjet(d) ? d : {};
    return { te: l(d.te).filter(x => /^[a-z0-9]{2,20}$/.test(x.k)).slice(0, 40).map(x => ({ s: x.s, k: x.k })), pl: l(d.pl).filter(x => /^[a-z0-9]{2,20}$/.test(x.k)).slice(0, 400).map(x => ({ s: x.s, i: entier(x.i, 0, 60, 0), k: x.k, ...zone(x) })), pa: l(d.pa).filter(x => /^[^<>&"]{1,24}$/.test(x.a)).slice(0, 400).map(x => ({ s: x.s, i: entier(x.i, 0, 60, 0), a: x.a, ...zone(x) })), g: arp(d.g, ['calme', 'berceuse']), d: arp(d.d, ['monte', 'brise']), ph: l(d.ph).filter(x => ['monte', 'descend', 'question', 'tourne'].includes(x.f)).slice(0, 40).map(x => ({ s: x.s, f: x.f })) };
  }
  // Objectif, mission, tâche, sous-tâche : même forme à chaque étage. Un élément est fait quand tout ce qu'il contient est fait.
  function noeudPropre(d, etage) {
    const t = estObjet(d) ? texte(d.t, 160).trim() : ''; if (!t) return null; const e = etage < 3 ? (Array.isArray(d.e) ? d.e : []).slice(0, 40).map(x => noeudPropre(x, etage + 1)).filter(Boolean) : [];
    return { id: /^[a-z0-9]{1,40}$/.test(d.id) ? d.id : nouvelId('n'), t, date: estJour(d.date) ? d.date : '', r: d.r !== false, cours: [...new Set((Array.isArray(d.cours) ? d.cours : []).filter(x => /^[a-z0-9]{1,12}$/.test(x)))].slice(0, 10), fait: e.length ? e.every(x => x.fait) : !!d.fait, e };
  }
  function propre(id, d) {
    if (!estObjet(d) || !/^[a-z0-9-]{1,60}$/.test(id) || id === '__proto__') return null;
    const maj = entier(d.maj, 0, 9e15, 0);
    if (d.supprime) return { supprime: true, maj };
    if (id.startsWith('chant-')) {
      const titre = texte(d.titre, 120).trim(); if (!titre) return null;
      return { maj, titre, type: TYPES.includes(d.type) ? d.type : 'Culte', statut: STATUTS.includes(d.statut) ? d.statut : 'À apprendre', ton: texte(d.ton, 8), mineur: !!d.mineur,
        lien: lien(d.lien), notes: texte(d.notes, 8000), niveau: entier(d.niveau, 0, 6, 0), frequence: entier(d.frequence, 0, 365, 0),
        vu: estJour(d.vu) ? d.vu : '', revoir: estJour(d.revoir) ? d.revoir : '', fois: entier(d.fois, 0, 1e5, 0),
        tempo: d.tempo ? entier(d.tempo, 20, 300, 0) : 0, filage: estObjet(d.filage) && estJour(d.filage.d) ? { d: d.filage.d, a: entier(d.filage.a, 0, 3, 0) } : null,
        temps: [1, 2, 3, 4, 8].includes(d.temps) ? d.temps : 4, idees: ideesPropres(d.idees), ecoute: estObjet(d.ecoute) && estJour(d.ecoute.j) ? { j: d.ecoute.j, s: texte(d.ecoute.s, 60), ok: entier(d.ecoute.ok, 0, 200, 0), n: entier(d.ecoute.n, 1, 200, 1), t: texte(d.ecoute.t, 80) } : null,
        sa: !!d.sa || (estObjet(d.filage) && d.filage.a === 0),
        parties: (Array.isArray(d.parties) ? d.parties : []).filter(p => estObjet(p) && texte(p.n, 60).trim()).slice(0, 40).map(p => ({ n: texte(p.n, 60).trim(), x: entier(p.x, 1, 99, 1), d: !!p.d, e: entier(p.e, 0, 7, 0), v: estJour(p.v) ? p.v : '' })),
        cree: estJour(d.cree) ? d.cree : jour() };
    }
    if (id.startsWith('journal-')) {
      const jours = {};
      if (estObjet(d.jours)) for (const [k, v] of Object.entries(d.jours)) if (/^\d\d$/.test(k) && estObjet(v)) jours[k] = { fait: (Array.isArray(v.fait) ? v.fait : []).filter(x => typeof x === 'string').slice(0, 9), min: entier(v.min, 0, 1440, 0) };
      return { maj, jours };
    }
    if (id === 'reglages') return { maj, duree: [30, 60, 120].includes(d.duree) ? d.duree : 60, semestre: entier(d.semestre, 0, 5, 0), semaine: entier(d.semaine, 0, 25, 0), voix: !!d.voix, simple: !!d.simple, essai: !!d.essai, allure: [1, 1.5, 2].includes(d.allure) ? d.allure : 2, metro: estObjet(d.metro) ? d.metro : null,
      blocs: (Array.isArray(d.blocs) ? d.blocs : []).filter(b => estObjet(b) && /^[a-z0-9-]{1,20}$/.test(b.id) && texte(b.t, 40).trim()).slice(0, 9).map(b => ({ id: b.id, t: texte(b.t, 40).trim(), min: entier(b.min, 1, 240, 10), note: texte(b.note, 120) })) };
    if (id.startsWith('act-')) return estJour(d.date) ? { maj, date: d.date, type: ACTIVITES.includes(d.type) ? d.type : 'Autre', min: entier(d.min, 0, 600, 0), note: texte(d.note, 500), chant: /^chant-[a-z0-9]{1,40}$/.test(d.chant) ? d.chant : '' } : null;
    if (id === 'cours') {
      const ok = x => typeof x === 'string' && /^[a-z0-9]{1,12}$/.test(x);
      return { maj, livres: (Array.isArray(d.livres) ? d.livres : []).filter(l => estObjet(l) && ok(l.id)).slice(0, 20).map(l => ({ id: l.id, t: texte(l.t, 120), a: texte(l.a, 80),
        lecons: (Array.isArray(l.lecons) ? l.lecons : []).filter(x => estObjet(x) && ok(x.id) && texte(x.t, 100).trim()).slice(0, 80).map(x => ({ id: x.id, t: texte(x.t, 100).trim(), p: entier(x.p, 0, 2000, 0), ch: entier(x.ch, 0, 20, 0), x: texte(x.x, 8000) })) })) };
    }
    if (id === 'cahier' || id === 'dico') {
      const ex = {}, forme = id === 'dico' ? /^\d{1,2}-[a-zA-Z0-9]{1,6}-[0-4]$/ : /^\d{1,2}[a-z]{0,4}-\d{1,2}$/;
      if (estObjet(d.ex)) for (const [k, v] of Object.entries(d.ex)) if (forme.test(k) && estObjet(v) && estJour(v.r)) ex[k] = { n: entier(v.n, 0, 6, 0), r: v.r, f: entier(v.f, 1, 1e5, 1), j: entier(v.j, 0, 1e5, 0) };
      return { maj, ex };
    }
    if (id === 'accjour') { const ok = l => (Array.isArray(l) ? l : []).filter(x => typeof x === 'string' && /^\d{1,2}-[a-zA-Z0-9]{1,6}$/.test(x)).slice(0, 5); return { maj, date: estJour(d.date) ? d.date : '', l: ok(d.l), fait: ok(d.fait) }; }
    if (id === 'culte') return { maj, date: estJour(d.date) ? d.date : '', ids: (Array.isArray(d.ids) ? d.ids : []).filter(x => typeof x === 'string' && /^chant-[a-z0-9]{1,40}$/.test(x)).slice(0, 30) };
    if (id === 'gestes') { const ex = {}; if (estObjet(d.ex)) for (const [k, v] of Object.entries(d.ex)) if (/^[a-z]{1,12}-[dg]$/.test(k) && estObjet(v)) ex[k] = { b: entier(v.b, 0, 200, 0), v: estJour(v.v) ? v.v : '' }; return { maj, ex }; }
    if (id === 'doigts') { const ex = {}; if (estObjet(d.ex)) for (const [k, v] of Object.entries(d.ex)) if (/^\d{1,2}$/.test(k) && estObjet(v)) ex[k] = { e: entier(v.e, 0, 5, 0), v: [20, 30, 40, 50, 60, 72, 84, 96, 108].includes(v.v) ? v.v : 20, b: entier(v.b, 0, 2, 0), vu: estJour(v.vu) ? v.vu : '' }; return { maj, ex }; } // 0 : explication lue.
    if (id === 'techniques') { const ex = {}; if (estObjet(d.ex)) for (const [k, v] of Object.entries(d.ex)) if (/^[a-z0-9]{2,20}$/.test(k) && estObjet(v)) ex[k] = { n: entier(v.n, 0, 6, 0), fois: entier(v.fois, 0, 1e5, 0), revoir: estJour(v.revoir) ? v.revoir : '', c: /^chant-[a-z0-9]{1,40}$/.test(v.c) ? v.c : '', s: texte(v.s, 400) }; return { maj, ex }; }
    if (id === 'objectifs') { const ex = {}; if (estObjet(d.ex)) for (const [k, v] of Object.entries(d.ex)) if (/^[a-z0-9-]{1,30}$/.test(k) && estObjet(v)) ex[k] = { n: entier(v.n, 0, 1000, 0), ...(/^[01]{1,10}$/.test(v.d) ? { d: v.d } : {}) }; return { maj, ex }; }
    if (id === 'acquis') { const liste = {}; if (estObjet(d.liste)) for (const [k, v] of Object.entries(d.liste)) if (/^[a-z0-9-]{1,30}$/.test(k) && v) liste[k] = true; return { maj, liste }; }
    if (id.startsWith('objectif-')) { const n = noeudPropre(d, 0); return n && { maj, cree: estJour(d.cree) ? d.cree : jour(), ...n, id }; }
    if (id.startsWith('video-')) {
      const titre = texte(d.titre, 120).trim(), sec = x => Number.isFinite(x) ? Math.min(36000, Math.max(0, Math.round(x * 10) / 10)) : 0, durs = l => { const r = (Array.isArray(l) ? l : []).filter(x => estObjet(x) && sec(x.b) > sec(x.a)).slice(0, 12).map(x => ({ a: sec(x.a), b: sec(x.b), fois: entier(x.fois, 0, 1e5, 0) })); return r.length ? { dur: r } : {}; };
      const fiche = (Array.isArray(d.fiche) ? d.fiche : []).filter(estObjet).slice(0, 60).map(p => ({ n: texte(p.n, 60), p: texte(p.p, 1500), l: (Array.isArray(p.l) ? p.l : []).filter(x => estObjet(x) && /^[^<>&"[\]]{1,14}$/.test(x.s)).slice(0, 60).map(x => ({ s: x.s, d: !!x.d })) })); if (!titre) return null;
      return { maj, titre, yt: /^[\w-]{11}$/.test(d.yt) ? d.yt : '', duree: sec(d.duree), chant: /^chant-[a-z0-9]{1,40}$/.test(d.chant) ? d.chant : '', cree: estJour(d.cree) ? d.cree : jour(),
        parties: (Array.isArray(d.parties) ? d.parties : []).filter(p => estObjet(p) && sec(p.b) > sec(p.a)).slice(0, 60).map((p, i) => ({ n: texte(p.n, 60).trim() || `Partie ${i + 1}`, a: sec(p.a), b: sec(p.b), e: entier(p.e, 0, 4, 0), revoir: estJour(p.revoir) ? p.revoir : '', fois: entier(p.fois, 0, 1e5, 0), ...durs(p.dur), ...(t => t ? { touches: t } : {})(Touches.propre(p.touches)) })), ...(fiche.length ? { fiche } : {}) };
    }
    if (id.startsWith('rythme-')) return texte(d.nom, 40) && estObjet(d.metro) ? { maj, nom: texte(d.nom, 40), metro: d.metro } : null;
    return null;
  }

  function garder() { try { localStorage.setItem(CLE, JSON.stringify(docs)); } catch { if (!nuage) changer('erreur'); } }
  function changer(e) { if (e !== etat) { etat = e; abonne('etat'); } }
  function envoyer(id) {
    if (!nuage) return;
    // Une seule écriture à la fois par document : la dernière version gagne.
    if (files[id]) { files[id] = 'encore'; return; }
    files[id] = 'envoi';
    nuage.doc(id).set(JSON.parse(JSON.stringify(docs[id]))).then(() => changer('compte'), () => changer('attente')).finally(() => { const f = files[id]; delete files[id]; if (f === 'encore') envoyer(id); });
  }
  function ecrire(id, d) { docs[id] = propre(id, { ...d, maj: Math.max(Date.now(), (docs[id]?.maj || 0) + 1) }); if (!docs[id]) { delete docs[id]; return false; } garder(); envoyer(id); return true; }
  // Fusion : pour chaque document, la version la plus récente reste.
  function fusionner(id, brut) { const d = propre(id, brut); if (d && (!docs[id] || d.maj > docs[id].maj)) { docs[id] = d; return true; } return false; }

  function charger() { try { const j = JSON.parse(localStorage.getItem(CLE) || '{}'); for (const [k, v] of Object.entries(j)) fusionner(k, v); } catch { /* copie locale absente ou illisible */ } }
  async function relier() {
    try {
      if (!window.claude?.use) return;
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const moi = user && await user.id(); if (!db || !moi) return;
      const base = 'data/users/' + moi; let premier = true;
      db.collection(base).onSnapshot(s => {
        let neuf = false; const vus = {};
        for (const x of s.docs) { vus[x.id] = x.data()?.maj || 0; neuf = fusionner(x.id, x.data()) || neuf; }
        if (neuf) { garder(); abonne('donnees'); }
        if (premier && !s.metadata?.fromCache) { premier = false; nuage = { doc: id => db.doc(base + '/' + id) }; changer('compte'); for (const id in docs) if (docs[id].maj > (vus[id] || 0) || !(id in vus)) envoyer(id); }
      }, () => changer('attente'));
    } catch { changer('local'); }
  }

  const reglages = () => docs.reglages || propre('reglages', {});
  const chants = () => Object.entries(docs).filter(([k, v]) => k.startsWith('chant-') && !v.supprime).map(([id, v]) => ({ id, ...v })).sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
  const techniques = () => docs.techniques?.ex || {}, noterTechnique = (k, v) => ecrire('techniques', { ex: { ...techniques(), [k]: v } });
  const videos = () => Object.entries(docs).filter(([k, v]) => k.startsWith('video-') && !v.supprime).map(([id, v]) => ({ id, ...v })).sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
  const doigts = () => docs.doigts?.ex || {}, noterDoigt = (k, v) => ecrire('doigts', { ex: { ...doigts(), [k]: v } });
  const mesObjectifs = () => Object.entries(docs).filter(([k, v]) => k.startsWith('objectif-') && !v.supprime).map(([, v]) => v);
  const rythmes = () => Object.entries(docs).filter(([k, v]) => k.startsWith('rythme-') && !v.supprime).map(([id, v]) => ({ id, ...v }));
  const nouvelId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const acquis = () => docs.acquis?.liste || {};
  const cocher = (k, oui) => { const liste = { ...acquis() }; if (oui) liste[k] = true; else delete liste[k]; ecrire('acquis', { liste }); };

  // Révision : oublié = demain ; difficile = même délai ; bien = délai suivant. Une fréquence choisie remplace le calcul.
  function reviser(id, avis, auj = jour()) {
    const c = docs[id]; if (!c || c.supprime) return null;
    let niveau = avis === 'oublie' ? 0 : avis === 'bien' ? Math.min(6, c.fois ? c.niveau + 1 : 1) : c.niveau;
    const delai = avis === 'oublie' ? 1 : c.frequence || INTERVALLES[niveau];
    ecrire(id, { ...c, niveau, vu: auj, revoir: plus(auj, delai), fois: c.fois + 1, statut: avis === 'oublie' || c.statut === 'À apprendre' ? 'En cours' : c.statut });
    return docs[id];
  }
  const aRevoir = (auj = jour()) => chants().filter(c => c.revoir && c.revoir <= auj).sort((a, b) => a.revoir.localeCompare(b.revoir));

  // Exercices du cahier : juste = délai plus long ; faux = demain.
  const exos = (id = 'cahier') => docs[id]?.ex || {};
  function noterExo(cle, juste, auj = jour(), id = 'cahier') {
    const a = exos(id)[cle], n = juste ? Math.min(6, a ? a.n + 1 : 1) : 0;
    ecrire(id, { ex: { ...exos(id), [cle]: { n, r: plus(auj, INTERVALLES[n]), f: (a?.f || 0) + 1, j: (a?.j || 0) + (juste ? 1 : 0) } } });
  }

  // Passage d'un chant : change un seul passage, garde les autres.
  function noterPartie(id, i, n) { const c = docs[id]; if (!c?.parties?.[i]) return; ecrire(id, { ...c, statut: c.statut === 'À apprendre' ? 'En cours' : c.statut, parties: c.parties.map((p, k) => k === i ? { ...p, ...n } : p) }); }
  const culte = () => { const c = docs.culte; return { date: c?.date || '', ids: (c?.ids || []).filter(x => docs[x] && !docs[x].supprime) }; };
  const gestes = () => docs.gestes?.ex || {};
  const noterGeste = (cle, b) => ecrire('gestes', { ex: { ...gestes(), [cle]: { b: Math.max(b, gestes()[cle]?.b || 0), v: jour() } } });

  // Étapes cochées, notes lues, réponses à l'oreille.
  const essais = () => docs.objectifs?.ex || {};
  const noterEssai = (cle, v) => ecrire('objectifs', { ex: { ...essais(), [cle]: v } });

  const auJournal = (s = jour()) => docs['journal-' + s.slice(0, 7)]?.jours[s.slice(8)] || { fait: [], min: 0 };
  function noter(bloc, min, oui, s = jour()) {
    const id = 'journal-' + s.slice(0, 7), jours = { ...(docs[id]?.jours || {}) }, a = auJournal(s), deja = a.fait.includes(bloc);
    if (deja === oui) return;
    jours[s.slice(8)] = { fait: oui ? [...a.fait, bloc] : a.fait.filter(x => x !== bloc), min: Math.max(0, a.min + (oui ? min : -min)) };
    ecrire(id, { jours });
  }
  // Activités notées à la main : culte, répétition, cours… Elles comptent dans le temps joué.
  const activites = () => Object.entries(docs).filter(([k, v]) => k.startsWith('act-') && !v.supprime).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.date.localeCompare(a.date) || b.maj - a.maj);
  const minutesDu = s => auJournal(s).min + activites().filter(a => a.date === s).reduce((t, a) => t + a.min, 0);
  const totalMinutes = () => Object.entries(docs).filter(([k, v]) => k.startsWith('journal-') && !v.supprime).reduce((s, [, v]) => s + Object.values(v.jours).reduce((t, x) => t + x.min, 0), 0) + activites().reduce((t, a) => t + a.min, 0);
  const cours = () => docs.cours && !docs.cours.supprime ? docs.cours.livres : [];

  const exporter = () => JSON.stringify({ appli: CLE, date: jour(), docs });
  function importer(t) {
    let j; try { j = JSON.parse(t); } catch { return -1; }
    if (j?.appli !== CLE || !estObjet(j.docs)) return -1;
    let n = 0; for (const [k, v] of Object.entries(j.docs)) if (fusionner(k, v)) { n++; envoyer(k); }
    garder(); return n;
  }
  return { TYPES, STATUTS, INTERVALLES, ACTIVITES, activites, minutesDu, cours, jour, plus, ecart, dateDe, lien, propre, charger, relier, ecrire, reglages, chants, videos, techniques, noterTechnique, mesObjectifs, doigts, noterDoigt, rythmes, nouvelId, acquis, cocher, reviser, aRevoir, exos, noterExo, noterPartie, culte, gestes, noterGeste, essais, noterEssai, auJournal, noter, totalMinutes, exporter, importer,
    lire: id => docs[id], supprimer: id => ecrire(id, { supprime: true }), get etat() { return etat; }, suivre: f => { abonne = f; } };
})();
if (typeof module !== 'undefined') module.exports = Donnees;
