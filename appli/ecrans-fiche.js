// D'une vidéo à une fiche : accords entendus, à corriger, puis chant de la liste ou PDF. L'analyse est dans analyse.js.
const EcransFiche = o => {
  const { D, M, E, W, h, $, options, dessiner, dire, ouvrirBoite, film, ecrire, maj, entendre } = o, S = { calcul: false };
  const nom = (pc, m, bem) => M.transposer('Do', pc, bem) + (m ? 'm' : ''), tonDe = f => M.expliquerTon(f.flatMap(p => p.l.map(x => x.s))), symboles = f => f.flatMap(p => p.l);
  // Range les accords entendus dans les parties de la vidéo.
  function ranger(ac, parties) {
    const t = M.expliquerTon(ac.map(x => nom(x.pc, x.m, false))), bem = t ? M.enBemols(t.ton.pc) : false;
    return parties.map(p => ({ n: p.n, p: '', l: ac.filter(x => { const c = Math.min(x.b, p.b) - Math.max(x.a, p.a); return c > .8 && (c > (x.b - x.a) / 2 || c > 2.5); }).slice(0, 60).map(x => ({ s: nom(x.pc, x.m, bem), d: !x.sur })) }));
  }
  async function ecouter() {
    const id = E.ouvert; S.calcul = true; maj(); const l = await entendre(); S.calcul = false; if (E.ouvert !== id) return; if (!l) return maj();
    const f = ranger(Analyse.accords(l), film().parties); if (!symboles(f).length) { maj(); return dire('Aucun accord entendu. Le son est peut-être trop faible.'); } ecrire({ fiche: f }); maj();
  }
  const section = l => l.length < 30 && Methode.SECTION.test(l), titreDe = (n, i) => section(n) ? n : `Partie ${i + 1} ${n.replace(/^Partie \d+$/, '')}`.trim().slice(0, 29);
  // La fiche écrite comme un chant : un nom de partie, les accords par quatre, puis les paroles.
  const notesDe = f => f.map((p, i) => { const r = [titreDe(p.n, i)]; for (let k = 0; k < p.l.length; k += 4) r.push(p.l.slice(k, k + 4).map(x => `[${x.s}]`).join(' ')); if (p.p.trim()) r.push(p.p.trim()); return r.join('\n'); }).join('\n\n').slice(0, 8000);
  function vue(v) {
    const f = v.fiche || [], n = symboles(f).length, doute = symboles(f).filter(x => x.d).length, t = n && tonDe(f), c = v.chant && D.lire(v.chant), libre = c && !c.supprime && !c.notes.trim();
    const lancer = `<button class="b large" data-a="ficheecouter"${S.calcul ? ' disabled' : ''}>${S.calcul ? 'J’écoute la vidéo…' : n ? 'Écouter encore' : v.yt ? 'Écouter avec le micro' : 'Écouter la vidéo'}</button>`;
    if (!n) return `<div class="carte" style="background:var(--citron);margin-top:12px"><h3>L’appli écoute la vidéo et écrit les accords</h3><p style="margin-top:4px">${v.yt ? 'YouTube ne donne pas le son à l’appli. Elle joue donc la vidéo à voix haute et l’écoute par le micro, du début à la fin. Mets le volume fort, sans écouteurs.' : 'Le son reste sur ton téléphone.'}</p>${lancer}</div><p id="v-avance" role="status" style="font-weight:700;margin-top:10px">${o.avance()}</p><p class="aide">Les accords simples sont les mieux reconnus. La voix et la batterie peuvent la tromper. Elle n’écrit pas les paroles.</p>`;
    return `<p style="margin-top:10px">${t ? `Ton probable : <b>${h(t.mineur ? t.relatif + ' mineur' : t.ton.nom)}</b>. ` : ''}${doute ? `<b>${doute} accord${doute > 1 ? 's' : ''} en orange</b> : l’appli n’est pas sûre.` : 'L’appli est assez sûre de tous les accords.'} Touche un accord pour le corriger.</p>
    ${f.map((p, i) => `<div class="carte" style="margin-top:10px;border-left:12px solid ${o.couleur(i)}"><h3 style="overflow-wrap:anywhere">${h(titreDe(p.n, i))}</h3><div class="f-ac">${p.l.map((x, k) => `<button data-a="fichecorriger" data-v="${i}.${k}" class="${x.d ? 'doute' : ''}" aria-label="${h(x.s)}${x.d ? ', pas sûr' : ''}, corriger">${h(x.s)}${x.d ? ' ?' : ''}</button>`).join('')}<button data-a="fichecorriger" data-v="${i}.${p.l.length}" aria-label="Ajouter un accord">+</button></div><label class="champ">Paroles<textarea rows="2" maxlength="1500" data-c="ficheparoles" data-v="${i}" id="f-p${i}" placeholder="Colle les paroles ici">${h(p.p)}</textarea></label></div>`).join('')}
    <button class="b v large" data-a="fichechant">${libre ? `Mettre dans « ${h(c.titre)} »` : 'Créer un chant avec cette fiche'}</button><button class="b large" data-a="fichepdf">Créer le PDF</button>${lancer}<p id="v-avance" role="status" style="font-weight:700;margin-top:10px">${o.avance()}</p>`;
  }
  const BASES = () => M.TONS.map(t => t.nom).sort((a, b) => M.hauteur(a).pc - M.hauteur(b).pc), SUITES = [['', 'majeur'], ['m', 'mineur'], ['7', '7'], ['m7', 'm7'], ['maj7', 'maj7'], ['sus4', 'sus4'], ['dim', 'diminué']];
  function corriger(ou) {
    const [i, k] = ou.split('.').map(Number), x = film().fiche[i].l[k], t = x && M.hauteur(x.s), l = BASES(), base = t ? l.find(b => M.hauteur(b).pc === t.pc) : 'Do';
    ouvrirBoite(`<form id="ffiche" data-v="${ou}"><h2 style="margin-top:0">${x ? `Corriger ${h(x.s)}` : 'Ajouter un accord'}</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="champ">Note<select id="k-base">${options(l.map(b => [b, b]), base)}</select></label><label class="champ">Genre<select id="k-suite">${options(SUITES, t ? t.reste : '')}</select></label></div><button class="b v large" type="submit">C’est bon</button>${x ? `<button class="b c large" type="button" data-a="ficheoter" data-v="${ou}">Retirer cet accord</button>` : ''}<button class="b c" style="margin-top:10px" type="button" data-a="fermer">Annuler</button></form>`);
  }
  const changer = (i, f) => ecrire({ fiche: film().fiche.map((p, j) => j === i ? f(p) : p) });
  function envoyer(ou) { const [i, k] = ou.split('.').map(Number), s = $('#k-base').value + $('#k-suite').value; changer(i, p => ({ ...p, l: [...p.l.slice(0, k), { s, d: false }, ...p.l.slice(k + 1)] })); $('#boite').close(); maj(); }
  const infos = f => { const t = tonDe(f); return t ? { ton: t.mineur ? t.relatif : t.ton.nom, mineur: !!t.mineur } : {}; };
  // La vidéo entre dans la liste des chants, avec ou sans fiche.
  function versChants(fiche) {
    const v = film(), c = v.chant && D.lire(v.chant), plus = fiche ? { notes: notesDe(v.fiche), ...infos(v.fiche) } : {}; let id = v.chant;
    if (c && !c.supprime && (!fiche || !c.notes.trim())) D.ecrire(id, { ...c, ...plus, ton: c.ton || plus.ton || '', mineur: c.ton ? c.mineur : !!plus.mineur, parties: fiche ? Methode.decouper(plus.notes) : c.parties }); else { id = D.nouvelId('chant-'); D.ecrire(id, { titre: v.titre, type: 'Culte', lien: v.yt ? `https://youtu.be/${v.yt}` : '', cree: D.jour(), parties: fiche ? Methode.decouper(plus.notes) : [], ...plus }); if (!c || c.supprime) ecrire({ chant: id }); }
    o.fermer(); E.ouvert = id; W.sous = fiche ? 'atelier' : 'films'; dessiner(true); dire('C’est dans tes chants');
  }
  function pdf(c) {
    if (window.claude) return dire('Ouvre l’appli installée pour garder un PDF.'); const d = s => c.ton ? M.degreDe(Idees.propre(s), c.ton, c.mineur)?.r || '' : '';
    const oct = FairePdf.chant({ titre: c.titre, notes: c.notes }, { sous: [c.ton && `Ton de ${c.ton}${c.mineur ? ' mineur' : ''}`, c.tempo && `${c.tempo} par minute`].filter(Boolean).join(', '), degre: d, section }), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([oct], { type: 'application/pdf' })); a.download = `${c.titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'chant'}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); dire('PDF créé. Regarde dans tes téléchargements.');
  }
  const actions = { ficheecouter: ecouter, fichecorriger: corriger, ficheoter: ou => { const [i, k] = ou.split('.').map(Number); changer(i, p => ({ ...p, l: p.l.filter((_, j) => j !== k) })); $('#boite').close(); maj(); }, fichechant: () => versChants(true), versmeschants: () => versChants(false), fichepdf: () => { const v = film(); pdf({ titre: v.titre, notes: notesDe(v.fiche), ...infos(v.fiche) }); }, pdfchant: id => pdf(D.lire(id)) };
  const change = t => { if (t.dataset.c !== 'ficheparoles') return false; changer(+t.dataset.v, p => ({ ...p, p: t.value })); return true; };
  return { vue, actions, change, envoyer };
};
