// Ajoute des chants depuis des PDF. Le fichier est lu sur l'appareil ; feuille.js en fait des passages et des accords.
const EcransPdf = o => {
  const { D, h, $, options, dire, dessiner, ouvrirBoite, tons } = o, MAX = 25e6, PAGES = 20, Z = { file: [], i: 0, faits: [] };
  let moteur = null;
  // pdf.js pèse 1,8 Mo : il n'est chargé qu'au premier PDF, puis gardé hors ligne par sw.js.
  const charger = () => moteur ??= import('./pdf/pdf.js').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('pdf/pdf.worker.js', location.href).href; return m; }).catch(e => { moteur = null; throw e; });
  async function textes(fichier) {
    const pdf = await charger(), tache = pdf.getDocument({ data: new Uint8Array(await fichier.arrayBuffer()), isEvalSupported: false, verbosity: 0 }), pages = [];
    try {
      const doc = await tache.promise;
      for (let n = 1; n <= Math.min(PAGES, doc.numPages); n++) {
        const p = await doc.getPage(n), t = await p.getTextContent();
        pages.push({ l: p.view[2] - p.view[0], items: t.items.filter(x => x.str).map(x => ({ x: x.transform[4] - p.view[0], y: x.transform[5], w: x.width, h: Math.hypot(x.transform[2], x.transform[3]), t: x.str, f: x.fontName })) });
      }
    } finally { tache.destroy(); }
    return pages;
  }
  async function analyser(f) {
    const nom = f.name; if (f.size > MAX) return { nom, erreur: 'Ce fichier est trop lourd. Choisis un PDF de moins de 25 Mo.' };
    try { const r = Feuille.lire(await textes(f), nom); if (r.etat === 'image') return { nom, erreur: 'Ce PDF est une photo : il ne contient pas de texte. Cherche le même chant en version texte, ou écris les accords à la main.' }; if (r.etat === 'sans') return { nom, titre: r.titre, erreur: 'Je ne trouve pas d’accords dans ce PDF.' }; return { nom, ...r }; }
    catch (e) { return { nom, erreur: e?.name === 'PasswordException' ? 'Ce PDF est protégé par un mot de passe.' : e?.name === 'InvalidPDFException' ? 'Ce fichier n’est pas un PDF lisible.' : moteur ? 'La lecture de ce PDF a échoué.' : 'La lecture des PDF demande internet la première fois. Connecte-toi, puis réessaie.' }; }
  }
  async function choisir(fichiers) {
    if (!fichiers.length) return; Object.assign(Z, { file: [], i: 0, faits: [] }); const moi = Z.file;
    ouvrirBoite(`<h2 style="margin-top:0">Lecture du PDF</h2><p role="status">Je cherche les accords et les paroles…</p><div class="l" style="margin-top:14px"><button class="b c" data-a="fermer">Annuler</button></div>`);
    for (const f of [...fichiers].slice(0, 20)) { moi.push(await analyser(f)); if (Z.file !== moi || !$('#boite').open) return; } montrer();
  }
  const semblable = r => { const n = t => t.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase(); return D.chants().find(c => r.lien && c.lien === r.lien || n(c.titre) === n(r.titre)); };
  const inconnus = notes => [...new Set([...notes.matchAll(/\[([^\]]{1,14})\]/g)].map(m => m[1]).filter(s => !Idees.accord(s)))];
  const passages = (notes, ton, min) => { const l = Methode.decouper(notes); return `<p><b>${l.length} passage${l.length > 1 ? 's' : ''} à apprendre</b></p>${l.map(p => `<div class="lb" style="display:block"><b>${h(p.n)}</b>${p.x > 1 ? ` <span class="petit">${p.x} fois</span>` : ''}<div class="puces">${p.a.map(s => `<span>${h(Idees.propre(s))}${o.degre(s, ton, min)}</span>`).join('')}</div></div>`).join('')}`; };
  function montrer() {
    const r = Z.file[Z.i], n = Z.file.length, rang = n > 1 ? `<p class="petit">PDF ${Z.i + 1} sur ${n}</p>` : ''; if (!r) return finir();
    if (r.erreur) return ouvrirBoite(`<h2 style="margin-top:0">PDF non lu</h2>${rang}<p style="overflow-wrap:anywhere"><b>${h(r.nom)}</b></p><p role="alert" style="margin-top:8px">${h(r.erreur)}</p><div class="l" style="margin-top:16px">${Z.i + 1 < n ? '<button class="b" data-a="pdfpasser">PDF suivant</button>' : '<button class="b" data-a="pdfchoisir">Choisir un autre PDF</button>'}<button class="b c" data-a="nouveau">Écrire à la main</button></div>`);
    const deja = semblable(r), mal = inconnus(r.notes);
    ouvrirBoite(`<form id="fpdf"><h2 style="margin-top:0">Chant trouvé</h2>${rang}<p>Vérifie, puis enregistre. Tu pourras écouter les accords juste après.</p>
    <label class="champ">Titre<input id="p-titre" required maxlength="120" value="${h(r.titre)}"></label><label class="champ">Ton<select id="p-ton">${options(tons, r.ton)}</select></label><label class="choix" style="margin-top:8px"><input type="checkbox" id="p-mineur"${r.mineur ? ' checked' : ''}>Ton mineur</label>
    ${deja ? `<label class="champ">« ${h(deja.titre)} » est déjà dans ta liste<select id="p-deja">${options([[deja.id, 'Remplacer l’ancien'], ['', 'Garder les deux']], deja.id)}</select></label>` : ''}
    ${mal.length ? `<p class="retenir" role="alert">Accords à corriger : ${h(mal.join(', '))}. Change-les dans la feuille.</p>` : ''}
    <div id="p-vue" style="margin-top:14px">${passages(r.notes, r.ton, r.mineur)}</div>
    <details style="--c:var(--clair)"><summary>Corriger la feuille</summary><div><textarea id="p-notes" rows="12" maxlength="8000" aria-label="Paroles et accords">${h(r.notes)}</textarea><p class="aide">Les accords sont entre crochets, juste avant la syllabe.</p></div></details>
    <p id="p-err" role="alert" style="color:#B00020;font-weight:650"></p><button class="b v large" type="submit">Enregistrer le chant</button><div class="l" style="margin-top:10px"><button class="b c" type="button" data-a="${Z.i + 1 < n ? 'pdfpasser">Passer' : 'fermer">Annuler'}</button></div></form>`); $('#boite').scrollTop = 0;
  }
  // Les progrès d'un passage restent si ses accords n'ont pas changé.
  function garderProgres(ancien, notes) { const vus = Methode.decouper(ancien.notes); return Methode.decouper(notes).map(p => { const a = vus.find(v => v.a.join() === p.a.join()), v = a && ancien.parties.find(x => x.n === a.n); return v ? { ...p, d: v.d, e: v.e, v: v.v } : p; }); }
  function enregistrer() {
    const r = Z.file[Z.i], titre = $('#p-titre').value.trim(), notes = Methode.crochets($('#p-notes').value), a = $('#p-deja')?.value, ancien = a ? D.lire(a) : null, id = a || D.nouvelId('chant-');
    if (!titre) { $('#p-err').textContent = 'Écris un titre.'; return $('#p-titre').focus(); }
    const n = { titre, ton: $('#p-ton').value, mineur: $('#p-mineur').checked, notes, lien: ancien?.lien || r.lien, parties: ancien ? garderProgres(ancien, notes) : Methode.decouper(notes) };
    if (!D.ecrire(id, { type: 'Culte', statut: 'À apprendre', cree: D.jour(), ...(ancien || {}), ...n })) return $('#p-err').textContent = 'Le chant n’a pas pu être enregistré.';
    Z.faits.push(id); suivant();
  }
  const suivant = () => { Z.i++; montrer(); };
  function finir() { const l = Z.faits; Object.assign(Z, { file: [], i: 0, faits: [] }); $('#boite').close(); dessiner(); if (l.length === 1) o.ouvrir(l[0]); if (l.length) dire(l.length > 1 ? `${l.length} chants enregistrés` : 'Enregistré : ' + D.lire(l[0]).titre); }
  const choix = () => { const i = document.createElement('input'); i.type = 'file'; i.id = 'f-pdf'; i.accept = 'application/pdf,.pdf'; i.multiple = true; i.hidden = true; i.onchange = () => { i.remove(); choisir(i.files); }; $('#f-pdf')?.remove(); document.body.append(i); i.click(); };
  return { actions: { pdfchoisir: choix, pdfpasser: suivant }, enregistrer, change: t => { if (!['p-notes', 'p-ton', 'p-mineur'].includes(t.id)) return false; $('#p-vue').innerHTML = passages(Methode.crochets($('#p-notes').value), $('#p-ton').value, $('#p-mineur').checked); return true; } };
};
