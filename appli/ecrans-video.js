// Écrans d'une vidéo : ajouter, découper, travailler une partie en boucle. La découpe est dans video.js, l'écoute automatique dans analyse.js.
const EcransVideo = o => {
  const { D, E, W, h, $, seg, jauge, options, dessiner, dire, aller, ouvrirBoite, silence, eveil } = o, V = Video, TOURS = 5, LOURD = 500e6, COULEURS = ['var(--citron)', '#8FD3FF', 'var(--orange)', 'var(--rose)', 'var(--violet)'];
  const S = { mode: 'parties', i: 0, vitesse: 1, tours: 0, choix: 'auto', pas: 20, saute: 2, pour: '', dur: -1, ecoute: null, comme: [], lecteur: null, joue: false, fini: false, erreur: '', ou: '', h: 0 };
  const film = () => { const v = D.lire(E.ouvert); return v && !v.supprime && E.ouvert.startsWith('video-') ? v : null; };
  const ecrire = n => D.ecrire(E.ouvert, { ...film(), ...n }), partie = () => film()?.parties[S.i], bornes = () => partie()?.dur?.[S.dur] || partie();
  const images = new Map(); // Son déjà analysé, gardé jusqu'à la fermeture.

  const Fiche = EcransFiche({ ...o, film, ecrire, maj: () => maj(), entendre: () => entendre(), avance: () => avance(), couleur: i => couleur(i), fermer: () => fermer() });

  const Notes = EcransTouches({ ...o, film, partie: () => partie(), ecrirePartie: x => ecrire({ parties: film().parties.map((p, i) => i === S.i ? { ...p, ...x } : p) }), maj: () => maj(), lecteur: () => S.lecteur, capter: (p, avancer) => capter(p, avancer), annulerCapture: () => { if (S.capte) S.capte.fin(null); }, extrait: (t, d) => { S.saut = performance.now() + 1e6; S.lecteur.aller(t); S.lecteur.jouer(); clearTimeout(S.court); S.court = setTimeout(() => { S.lecteur?.pause(); S.saut = 0; }, d * 1000 + 400); } });

  /* Vidéos du téléphone : le fichier reste sur l'appareil, dans la base du navigateur. */
  const base = (mode, f) => new Promise((ok, non) => { const r = indexedDB.open('piano-videos', 1); r.onupgradeneeded = () => r.result.createObjectStore('films'); r.onerror = () => non(r.error); r.onsuccess = () => { const t = r.result.transaction('films', mode), q = f(t.objectStore('films')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = t.onabort = () => { r.result.close(); non(t.error); }; }; });
  const seance = new Map(); // Fichiers trop gros pour être gardés : ils servent jusqu'à la fermeture.
  const fichierDe = async id => seance.get(id) || await base('readonly', s => s.get(id)).catch(() => null);
  async function garder(id, f) { try { if (f.size > LOURD) throw 0; await navigator.storage?.persist?.(); await base('readwrite', s => s.put(f, id)); return true; } catch { seance.set(id, f); return false; } }
  const oublier = id => { seance.delete(id); base('readwrite', s => s.delete(id)).catch(() => {}); };

  /* Lecteurs. Les deux offrent : temps, duree, joue, aller, jouer, pause, vitesse, fermer. */
  let api = null;
  const chargerApi = () => api ??= new Promise((ok, non) => {
    if (window.YT?.Player) return ok(window.YT); const s = document.createElement('script'), t = setTimeout(() => rate(), 15000), rate = () => { clearTimeout(t); api = null; s.remove(); non(new Error('reseau')); };
    window.onYouTubeIframeAPIReady = () => { clearTimeout(t); ok(window.YT); }; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = rate; document.head.append(s);
  });
  const REFUS = { 2: 'Ce lien YouTube n’est pas bon.', 100: 'Cette vidéo a été retirée ou elle est privée.', 101: 'Son auteur interdit de la lire hors de YouTube. Choisis une autre vidéo.', 150: 'Son auteur interdit de la lire hors de YouTube. Choisis une autre vidéo.', 153: 'YouTube refuse de s’ouvrir ici. Ouvre l’appli installée.' };
  async function youtube(zone, id, pret) {
    const YT = await chargerApi(), cible = document.createElement('div'); zone.replaceChildren(cible);
    const y = new YT.Player(cible, { videoId: id, width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0 }, events: { onReady: () => pret(L), onStateChange: e => etat(e.data === 1), onError: e => echec(REFUS[e.data] || 'YouTube ne peut pas lire cette vidéo.') } });
    const L = { temps: () => y.getCurrentTime?.() || 0, duree: () => y.getDuration?.() || 0, titre: () => y.getVideoData?.().title || '', aller: t => y.seekTo(t, true), jouer: () => y.playVideo(), pause: () => y.pauseVideo(), vitesse: v => y.setPlaybackRate(v), fermer: () => { try { y.destroy(); } catch { /* déjà retiré */ } } }; return L;
  }
  async function locale(zone, id, pret) {
    const f = await fichierDe(id); if (!f) { echec('Cette vidéo n’est plus sur ce téléphone. Choisis-la encore une fois : tes parties sont gardées.', true); return null; }
    const v = document.createElement('video'), url = URL.createObjectURL(f); Object.assign(v, { src: url, playsInline: true, controls: true, preload: 'metadata' }); v.onplay = () => etat(true); v.onpause = () => etat(false); v.onerror = () => echec('Ce téléphone ne sait pas lire cette vidéo. Essaie un fichier MP4.');
    const L = { temps: () => v.currentTime, duree: () => Number.isFinite(v.duration) ? v.duration : 0, titre: () => '', aller: t => { v.currentTime = t; }, jouer: () => v.play().catch(() => etat(false)), pause: () => v.pause(), vitesse: x => { v.playbackRate = x; }, fermer: () => { v.onerror = v.onpause = null; v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); } };
    v.onloadedmetadata = () => pret(L); zone.replaceChildren(v); return L;
  }
  function fermer() { Notes.quitter(); finirMicro(true); clearInterval(S.h); S.lecteur?.fermer(); Object.assign(S, { lecteur: null, joue: false, ou: '' }); S.jeton = {}; eveil(false); }
  async function monter() {
    const zone = $('#v-ecran'), v = film(); fermer(); if (!zone || !v) return; const moi = S.jeton; S.erreur = ''; S.perdue = false; S.ou = E.ouvert; zone.innerHTML = '<p role="status">La vidéo arrive…</p>';
    const pret = L => { if (S.jeton !== moi) return L.fermer(); S.lecteur = L; L.vitesse(S.vitesse); if (S.mode === 'travail') L.aller(bornes()?.a || 0); connaitre(); maj(); };
    S.h = setInterval(suivre, 100);
    try { const L = await (v.yt ? youtube(zone, v.yt, pret) : locale(zone, E.ouvert, pret)); if (L && S.jeton !== moi) L.fermer(); } catch { if (S.jeton === moi) echec('La vidéo demande internet. Vérifie ta connexion, puis réessaie.'); }
  }
  function echec(t, perdue = false) { clearInterval(S.h); S.erreur = t; S.perdue = perdue; const z = $('#v-ecran'); if (z) z.innerHTML = `<div role="alert"><p>${h(t)}</p><button class="b v" data-a="${perdue ? 'vretrouver' : 'vreessayer'}">${perdue ? 'Choisir la vidéo' : 'Réessayer'}</button></div>`; maj(); }
  function etat(j) { if (S.joue === j) return; if (j) { Notes.stop(); silence(); } S.joue = j; eveil(j); maj(); }
  // La durée et le titre ne sont connus qu'une fois la vidéo chargée.
  function connaitre() {
    const v = film(), d = Math.floor(S.lecteur.duree() * 10) / 10; if (!v || !d || Math.abs(d - v.duree) < 1 && v.parties.length) return false; const t = S.lecteur.titre();
    ecrire({ duree: d, titre: v.titre === 'Ma vidéo' && t ? t.slice(0, 120) : v.titre, parties: v.parties.length ? V.bornes(v.parties.map(p => p.a), d, v.parties, v.parties) : V.egales(d, S.pas) }); return true;
  }
  function suivre() {
    const L = S.lecteur; if (!L) return; if (S.capte) return S.capte.suivre(L); if (S.ecoute) return suivreMicro(L); if (connaitre()) return maj(); const t = L.temps(), x = $('#v-temps'); if (x) x.textContent = V.horloge(t); if (S.mode !== 'travail') return;
    const p = bornes(); if (!p) return; const b = $('#v-av'); if (b) b.style.width = Math.max(0, Math.min(100, 100 * (t - p.a) / (p.b - p.a))) + '%';
    if (!S.joue || S.saut > performance.now()) return;
    if (t >= p.b - .05) { S.saut = performance.now() + 700; if (++S.tours >= TOURS) { S.fini = true; L.pause(); if (S.dur >= 0) changerDur(S.dur, x => ({ ...x, fois: x.fois + TOURS })); } L.aller(p.a); maj(); } else if (t < p.a - 1) { S.saut = performance.now() + 700; L.aller(p.a); }
  }

  /* L'appli écoute la vidéo. Fichier : le son est lu directement. YouTube : la vidéo joue et le micro écoute. Rend les images du son, ou null. */
  const avance = () => S.ecoute ? `${Math.round(100 * S.ecoute.part)} % écouté` : '';
  const montrer = part => { if (S.ecoute) S.ecoute.part = part; const e = $('#v-avance'); if (e) e.textContent = avance(); };
  async function entendre() {
    const id = E.ouvert, v = film(); if (images.has(id)) return images.get(id); const l = await (v.yt ? parMicro() : parFichier(id, v)).catch(() => { S.ecoute = null; dire('Le son de cette vidéo ne se lit pas.'); return null; }); if (l) images.set(id, l); return l;
  }
  async function parFichier(id, v) {
    if (v.duree > 1200) { dire('Cette vidéo dure plus de 20 minutes. C’est trop long à écouter d’un coup.'); return null; } const f = await fichierDe(id); if (!f) { dire('Cette vidéo n’est plus sur ce téléphone.'); return null; }
    S.ecoute = { part: 0 }; montrer(0); let freq = Analyse.FREQ, c; try { c = new OfflineAudioContext(1, 1, freq); } catch { freq *= 2; c = new OfflineAudioContext(1, 1, freq); } const b = await c.decodeAudioData(await f.arrayBuffer()); let son = b.getChannelData(0); for (let k = 1; k < b.numberOfChannels; k++) { const y = b.getChannelData(k); for (let i = 0; i < son.length; i++) son[i] += y[i]; }
    if (freq > Analyse.FREQ) son = Float32Array.from({ length: son.length >> 1 }, (_, i) => (son[2 * i] + son[2 * i + 1]) / 2);
    const l = await Analyse.fichier(son, Analyse.FREQ, montrer, () => new Promise(ok => setTimeout(ok))); S.ecoute = null; return l;
  }
  const parMicro = async () => {
    const L = S.lecteur; if (!L || !film().duree) { dire('Attends que la vidéo soit prête.'); return null; } silence(); if (!await Ecoute.micro()) { dire(Ecoute.etat.erreur || 'Le micro ne marche pas.'); return null; }
    return new Promise(ok => { const l = []; S.ecoute = { part: 0, l, ok, micro: true, debut: performance.now() }; Ecoute.brancherBrut((db, pas) => { const t = L.temps(), i = Math.floor(t / Analyse.PAS); if (S.joue && !l[i]) l[i] = Analyse.image(Float32Array.from(db.subarray(0, Math.ceil(2100 / pas)), x => 10 ** (Math.max(-120, x) / 20)), pas); }); L.vitesse(1); L.aller(0); L.jouer(); maj(); });
  };
  function suivreMicro(L) { if (!S.ecoute.micro) return; const t = L.temps(), d = film()?.duree || 1; montrer(t / d); if (t >= d - 1 || !Ecoute.etat.actif) finirMicro(); }
  // Fin de l'écoute au micro. Les instants manqués reprennent l'instant d'avant.
  function finirMicro(annuler = false) { const e = S.ecoute; if (!e?.micro) return; S.ecoute = null; Ecoute.arreter(); S.lecteur?.pause(); S.lecteur?.vitesse(S.vitesse); const l = e.l; let x = l.find(Boolean); for (let i = 0; i < l.length; i++) x = l[i] ??= x; const assez = l.length * Analyse.PAS > 20; if (!annuler && !assez) dire('C’est trop court. Écoute au moins 20 secondes.'); e.ok(annuler || !assez ? null : Analyse.accorder(l)); }
  /* Le son d'une partie, pour chercher les touches. Rend { son, debut } ou null. avancer(part) rend false si l'élève arrête. */
  async function capter(p, avancer) {
    const v = film(), a = Math.max(0, p.a - .3), b = p.b + .3; if (!v.yt) { const f = await fichierDe(E.ouvert); if (!f) { dire('Cette vidéo n’est plus sur ce téléphone.'); return null; } const s = await enMono(await f.arrayBuffer()), de = Math.round(a * Touches.FREQ); return { son: s.slice(de, Math.round(b * Touches.FREQ)), debut: a }; }
    const L = S.lecteur; if (!L) { dire('Attends que la vidéo soit prête.'); return null; } silence(); if (!await Ecoute.micro()) { dire(Ecoute.etat.erreur || 'Le micro ne marche pas.'); return null; }
    if (avancer(0) === false) { Ecoute.arreter(); return null; } let arret = null, debut = 0; const mauvais = performance.now() + 20000; L.vitesse(1); L.aller(p.a); L.jouer();
    const oui = await new Promise(ok => { S.capte = { fin: ok, suivre: () => { const t = L.temps(); if (!arret) { if (S.joue && Math.abs(t - p.a) < 1.2) { arret = Ecoute.enregistrer(); debut = t; } else if (performance.now() > mauvais) ok(false); return; } if (!Ecoute.etat.actif) return ok(false); if (t >= p.b || t < debut - 1 || t >= film().duree - .15) return ok(true); if (avancer((t - debut) / (p.b - debut)) === false) ok(null); } }; });
    S.capte = null; L.pause(); L.vitesse(S.vitesse); const son = arret && await arret(); Ecoute.arreter(); if (oui === false) dire('La vidéo ou le micro s’est arrêté. Réessaie.'); return oui && son ? { son: await enMono(await son.arrayBuffer()), debut } : null;
  }
  async function enMono(donnees) { const b = await new OfflineAudioContext(1, 1, Touches.FREQ).decodeAudioData(donnees), s = b.getChannelData(0).slice(), n = b.numberOfChannels; for (let k = 1; k < n; k++) { const y = b.getChannelData(k); for (let i = 0; i < s.length; i++) s[i] += y[i]; } let m = 0; for (const x of s) m = Math.max(m, Math.abs(x)); if (m > .001) for (let i = 0; i < s.length; i++) s[i] *= .7 / m; return s; }
  async function couperAuto() {
    const id = E.ouvert; S.occupe = true; maj(); const l = await entendre(); S.occupe = false; if (E.ouvert !== id || W.sous !== 'video') return; if (!l) return maj(); const p = Analyse.parties(l, film().duree); if (p.length < 2) { maj(); return dire('Je n’entends pas de changement net. Essaie « Moi-même ».'); }
    changerParties(V.bornes(p.map(x => x.a), film().duree, [], film().parties)); S.comme = p.map(x => x.comme); maj();
  }

  /* Vues */
  // Chaque partie garde sa couleur : dans la barre, dans la liste et sur l'écran de travail.
  const couleur = i => COULEURS[i % COULEURS.length];
  const barre = (l, k = -1, tout = l.reduce((s, p) => s + p.b - p.a, 0)) => `<div class="v-barre${k >= 0 ? ' une' : ''}" aria-hidden="true">${l.map((p, i) => `<i${i === k ? ' class="ici"' : ''} style="flex:${p.b - p.a};background:${couleur(i)}">${(p.b - p.a) / tout > .06 ? i + 1 : ''}</i>`).join('')}</div>`;
  const teindre = () => document.body.style.setProperty('--fond', couleur(S.i));
  const quandRevoir = p => p.revoir ? o.quand(p.revoir) : 'pas commencée';
  function liste() {
    const l = D.videos(); return l.length ? `<h2>Mes vidéos</h2>${l.map(v => { const n = v.parties.filter(p => p.revoir && p.revoir <= D.jour()).length; return `<button class="act" data-a="vouvrir" data-v="${v.id}"><span><b style="overflow-wrap:anywhere">${h(v.titre)}</b></span><span class="petit">${v.parties.length ? `${v.parties.length} partie${v.parties.length > 1 ? 's' : ''}, ${V.part(v.parties)} % maîtrisé${n ? `, ${n} à revoir` : ''}` : 'À découper'}</span></button>`; }).join('')}` : '';
  }
  function vue() {
    const v = film(); if (!v) { W.sous = 'liste'; return o.liste(); } if (S.mode !== 'couper' && !v.parties.length) S.mode = 'couper'; if (S.dur >= (v.parties[S.i]?.dur?.length || 0)) S.dur = -1; S.i = Math.min(S.i, Math.max(0, v.parties.length - 1));
    return `<div class="l e">${S.mode === 'parties' ? '<button class="b c" data-a="vliste">Ma liste</button>' : '<button class="b c" data-a="vparties">Toutes les parties</button>'}</div><div id="v-haut">${haut(v)}</div>${S.mode === 'parties' ? '' : '<div id="v-ecran"></div>'}<div id="v-zone">${zone(v)}</div>`;
  }
  const haut = v => `<h1 style="font-size:29px;margin-top:16px;overflow-wrap:anywhere">${h(S.mode === 'couper' ? 'Découper la vidéo' : S.mode === 'fiche' ? 'Fiche d’accords' : S.mode === 'travail' ? v.parties[S.i].n : v.titre)}</h1>${S.mode === 'travail' ? `<p>Partie ${S.i + 1} sur ${v.parties.length}</p>` : ''}`;
  const zone = v => ({ parties: vueParties, couper: vueCouper, fiche: Fiche.vue, travail: vueTravailPartie })[S.mode](v);
  // Une partie : toute la carte ouvre le travail.
  const rangs = (v, film = '') => v.parties.map((p, i) => `<button class="v-carte" style="background:${couleur(i)}" data-a="vtravail" data-v="${i}${film}"><b class="v-num">${i + 1}</b><span><b>${h(p.n)}</b><small>${V.horloge(p.a)} à ${V.horloge(p.b)}, ${quandRevoir(p)}${p.dur ? `, ${p.dur.length} passage${p.dur.length > 1 ? 's' : ''} difficile${p.dur.length > 1 ? 's' : ''}` : ''}</small><i class="v-prog" role="img" aria-label="${p.e} étape${p.e > 1 ? 's' : ''} sur ${V.ETAPES}"><i style="width:${p.e * 100 / V.ETAPES}%"></i></i></span><span class="v-joue" aria-hidden="true">▶</span></button>`).join('');
  /* Les vidéos d'un chant, ouvertes depuis ce chant */
  function vueDuChant() {
    const c = D.lire(E.ouvert); if (!c || c.supprime) { W.sous = 'liste'; return o.liste(); }
    const l = D.videos().filter(v => v.chant === E.ouvert), autres = D.videos().filter(v => !v.chant), yt = V.idYoutube(c.lien || ''), neuve = yt && !D.videos().some(v => v.yt === yt && v.chant === E.ouvert);
    return `${o.tete(c)}${l.map(v => { const k = V.prochaine(v.parties, D.jour()); return `<div class="carte" style="margin-top:14px"><h2 style="margin:0;font-size:22px;overflow-wrap:anywhere">${h(v.titre)}</h2>${v.parties.length ? `<p>${v.parties.length} partie${v.parties.length > 1 ? 's' : ''}, ${V.part(v.parties)} % maîtrisé</p>${barre(v.parties)}${k >= 0 ? `<button class="b large" data-a="vtravail" data-v="${k}@${v.id}">Continuer : ${h(v.parties[k].n)}</button>` : ''}` : '<p>Pas encore découpée.</p>'}<button class="b c" style="margin-top:8px" data-a="vouvrir" data-v="${v.id}">Régler cette vidéo</button></div>${rangs(v, '@' + v.id)}`; }).join('')}
    ${neuve ? `<button class="b large" style="background:var(--rose);color:var(--noir)" data-a="vduchant" data-v="${E.ouvert}">Découper la vidéo de ce chant</button>` : ''}
    <div class="carte" style="margin-top:14px"><h3>${l.length ? 'Une autre vidéo pour ce chant ?' : 'Ajoute une vidéo à ce chant'}</h3><p>Tu l’apprends par petites parties, ici même.</p><button class="b v large" data-a="vajout" data-v="${E.ouvert}">Ajouter une vidéo</button>${autres.length ? `<label class="champ">Ou prends une vidéo déjà ajoutée<select id="v-lier">${options([['', 'Choisir'], ...autres.map(v => [v.id, v.titre])], '')}</select></label>` : ''}</div>`;
  }
  function vueParties(v) {
    const k = V.prochaine(v.parties, D.jour()), chants = D.chants();
    return `<p><b>${V.part(v.parties)} %</b> de la vidéo est maîtrisé.</p>${barre(v.parties)}${k >= 0 ? `<button class="b large" data-a="vtravail" data-v="${k}">${v.parties.some(p => p.fois) ? 'Continuer' : 'Commencer'} : ${h(v.parties[k].n)}</button>` : '<p class="retenir">Rien à revoir aujourd’hui. Reviens demain.</p>'}
    ${rangs(v)}
    <div class="carte" style="background:var(--rose);margin-top:14px"><h3>${v.chant && chants.some(c => c.id === v.chant) ? 'Fiche d’accords et PDF' : 'Mettre cette vidéo dans mes chants'}</h3>${v.chant && chants.some(c => c.id === v.chant) ? '' : '<button class="b large" data-a="versmeschants">Ajouter à mes chants</button>'}<button class="b large" style="background:#fff;color:var(--noir)" data-a="vfiche">${v.fiche ? 'Voir la fiche d’accords' : 'Écrire les accords entendus'}</button></div>
    <div class="carte"><label class="champ" style="margin-top:0">Titre<input id="v-titre" maxlength="120" value="${h(v.titre)}"></label>${chants.length ? `<label class="champ">Chant de cette vidéo<select id="v-chant">${options([['', 'Aucun'], ...chants.map(c => [c.id, c.titre])], v.chant)}</select></label><p class="aide">Choisis un chant avec ses accords : l’appli pourra t’écouter jouer.</p>` : ''}</div>
    ${v.chant && chants.some(c => c.id === v.chant) ? `<button class="b v large" data-a="vchant" data-v="${v.chant}">Ouvrir le chant</button>` : ''}<div class="l" style="margin-top:14px"><button class="b" data-a="vcouper">Modifier le découpage</button><button class="b c" data-a="vsupprimer">Supprimer</button></div>`;
  }
  function vueCouper(v) {
    const l = v.parties, pret = !!S.lecteur && v.duree > 0; if (!pret && !l.length) return S.erreur ? '' : '<p style="margin-top:12px">Si la vidéo attend, lance-la une seconde : l’appli lira sa durée.</p>';
    const corps = { auto: () => `<p style="margin-top:12px">${v.yt ? 'YouTube ne donne pas le son à l’appli. Elle joue la vidéo à voix haute et l’écoute par le micro. Mets le volume fort, sans écouteurs. Tu peux arrêter avant la fin.' : 'L’appli écoute la musique et propose les parties. Tu corriges ensuite si besoin.'}</p>${S.ecoute?.micro ? '<button class="b v large" data-a="vautostop">Arrêter et proposer</button>' : `<button class="b v large" data-a="vauto"${S.occupe || !pret ? ' disabled' : ''}>${S.occupe ? 'J’écoute…' : v.yt ? 'Écouter avec le micro' : 'Écouter et proposer'}</button>`}<p id="v-avance" role="status" style="font-weight:700;margin-top:8px">${avance()}</p>`,
      egal: () => `<label class="champ">Durée d’une partie<select id="v-pas">${options([10, 15, 20, 30, 45, 60].map(x => [x, x + ' secondes']), S.pas)}</select></label><button class="b large" data-a="vegal">Couper en parties égales</button>`,
      main: () => `<p style="margin-top:12px">Regarde la vidéo. Touche le bouton au début de chaque nouveau morceau.</p><button class="b v large" data-a="vici"${pret ? '' : ' disabled'}><span>Couper ici, à <span id="v-temps">${V.horloge(S.lecteur?.temps() || 0)}</span></span></button>`,
      chapitres: () => `<label class="champ">Chapitres de la vidéo<textarea id="v-chap" rows="5" placeholder="0:00 Intro&#10;0:32 Couplet&#10;1:14 Refrain"></textarea></label><p class="aide">Sur YouTube, ouvre la description de la vidéo et copie les lignes avec les minutes.</p><button class="b large" data-a="vchap">Couper aux chapitres</button>`,
      silence: () => `<p style="margin-top:12px">L’appli écoute le son et coupe aux silences. Cela marche mieux quand le professeur fait des pauses.</p><button class="b large" data-a="vsilence"${S.cherche ? ' disabled' : ''}>${S.cherche ? 'Je cherche les silences…' : 'Couper aux silences'}</button>` };
    if (S.choix === 'silence' && v.yt) S.choix = 'auto'; const comme = S.comme.length === l.length ? S.comme : [];
    return `<p style="margin-top:14px;font-weight:700">Comment couper ?</p><div class="v-choix">${seg('vchoix', [['auto', 'Auto'], ['egal', 'Égal'], ['main', 'Moi-même'], ['chapitres', 'Chapitres'], ...(v.yt ? [] : [['silence', 'Silences']])], S.choix, 'Comment couper')}</div>${corps[S.choix]()}
    ${barre(l)}<div class="carte" style="margin-top:12px"><h2 style="margin:0;font-size:22px">${l.length} partie${l.length > 1 ? 's' : ''}</h2>${l.map((p, i) => `<div class="v-part" style="border-left:12px solid ${couleur(i)};padding-left:12px"><label class="champ" style="margin:0">Partie ${i + 1}, ${V.horloge(p.a)} à ${V.horloge(p.b)}${comme[i] >= 0 ? `. Mêmes accords que la partie ${comme[i] + 1}` : ''}<input data-c="vnom" data-v="${i}" id="v-n${i}" maxlength="60" value="${h(p.n)}"></label><div class="l"><button class="b c" data-a="vvoir" data-v="${i}">Voir</button>${i ? `<button class="b c" data-a="vmoins" data-v="${i}" aria-label="Commencer 1 seconde plus tôt : ${h(p.n)}">− 1 s</button><button class="b c" data-a="vplus" data-v="${i}" aria-label="Commencer 1 seconde plus tard : ${h(p.n)}">+ 1 s</button><button class="b c" data-a="vjoindre" data-v="${i}">Joindre à la ${i}</button>` : ''}</div></div>`).join('')}</div><button class="b v large" data-a="vparties">C’est bon, apprendre</button>`;
  }
  function vueTravailPartie(v) {
    const q = v.parties[S.i], n = v.parties.length, p = bornes(), durs = q.dur || [];
    const cote = (k, nom) => `<div class="v-regle"><p>${nom}<br><b>${V.horloge(q[k])}</b></p><button data-a="vregler" data-v="${k}-" aria-label="${nom} ${S.saute} s plus tôt">−</button><button data-a="vregler" data-v="${k}+" aria-label="${nom} ${S.saute} s plus tard">+</button></div>`;
    if (Notes.ouvert()) return `${barre(v.parties, S.i)}<div style="margin-top:12px">${Notes.onglets()}</div>${Notes.vue()}`;
    return `${barre(v.parties, S.i)}<div style="margin-top:12px">${Notes.onglets()}</div><div class="l e" style="margin-top:12px;gap:8px;flex-wrap:nowrap"><b>${V.horloge(p.a)}</b><div class="jg" style="--j:var(--noir)"><i id="v-av" style="width:0;transition:none"></i></div><b>${V.horloge(p.b)}</b></div>
    <button class="b large" data-a="vjouer"${S.lecteur ? '' : ' disabled'}>${S.joue ? 'Pause' : S.fini ? 'Encore 5 fois' : S.dur >= 0 ? 'Jouer le passage difficile' : 'Jouer en boucle'}</button>${S.dur >= 0 ? '<button class="b c large" data-a="vdur" data-v="-1">Revenir à toute la partie</button>' : ''}<p role="status" style="font-weight:700;margin-top:10px">${S.fini ? 'Vu 5 fois. À toi, au piano.' : `La partie recommence toute seule : ${Math.min(TOURS, S.tours + 1)} fois sur ${TOURS}`}</p>
    <button class="b large" style="background:var(--rose);color:var(--noir);border:3px solid var(--noir)" data-a="vdurici"${S.lecteur ? '' : ' disabled'}><span>★ C’est difficile ici, à <span id="v-temps">${V.horloge(S.lecteur?.temps() ?? p.a)}</span></span></button>
    ${durs.length ? `<p style="font-weight:800;margin-top:14px">Mes passages difficiles ici</p>${durs.map((x, k) => `<div class="v-dur${k === S.dur ? ' on' : ''}"><button data-a="vdur" data-v="${k}" aria-pressed="${k === S.dur}"><b aria-hidden="true">★</b><span><b>Passage difficile ${k + 1}</b><small>${V.horloge(x.a)} à ${V.horloge(x.b)}, ${x.fois ? `joué ${x.fois} fois` : 'nouveau'}</small></span><span class="v-joue" aria-hidden="true">▶</span></button>${k === S.dur ? [['a', 'Début'], ['b', 'Fin']].map(([c, nom]) => `<div class="v-regle"><p>${nom}<br><b>${x[c].toFixed(0) >= 60 ? V.horloge(x[c]) : x[c].toFixed(1).replace('.', ',') + ' s'}</b></p><button data-a="vdurregler" data-v="${c}-" aria-label="${nom} 1 s plus tôt">−</button><button data-a="vdurregler" data-v="${c}+" aria-label="${nom} 1 s plus tard">+</button></div>`).join('') + '<button class="b c" style="margin-top:8px" data-a="vduroter">C’est appris, retirer</button>' : ''}</div>`).join('')}` : ''}
    <div class="carte" style="margin-top:12px"><h3>Mal découpé ? Corrige ici</h3>${cote('a', 'Début')}${cote('b', 'Fin')}${seg('vsaute', [[1, '1 s'], [2, '2 s'], [5, '5 s']], S.saute, 'Secondes à chaque touche')}<p class="petit" style="margin-top:8px">${n > 1 ? 'Les parties voisines suivent toutes seules.' : 'Tu peux aussi raccourcir la vidéo.'}</p></div>
    <p style="font-weight:700;margin-top:14px">Vitesse de la vidéo</p>${seg('vvit', [[.5, '0,5×'], [.75, '0,75×'], [1, '1×']], S.vitesse, 'Vitesse de la vidéo')}
    <p style="font-weight:700;margin-top:16px">Tu l’as jouée au piano ?</p><div class="seg"><button data-a="vavis" data-v="oublie" style="background:var(--rose)">Pas encore</button><button data-a="vavis" data-v="difficile" style="background:var(--orange)">Difficile</button><button data-a="vavis" data-v="bien" style="background:var(--citron)">Bien</button></div><p class="aide doux">4 fois « Bien », à des jours différents, et la partie est solide.</p>
    ${v.chant && /\[[^\]]+\]/.test(D.lire(v.chant)?.notes || '') ? `<button class="b v large" data-a="vecoute" data-v="${v.chant}">M’écouter jouer ce chant</button>` : ''}
    <div class="deux">${S.i ? `<button class="b c" data-a="vtravail" data-v="${S.i - 1}">Partie d’avant</button>` : ''}${S.i + 1 < n ? `<button class="b c" data-a="vtravail" data-v="${S.i + 1}">Partie suivante</button>` : ''}</div>`;
  }
  // Redessine tout sauf la vidéo, qui continue de jouer.
  function maj() { const v = film(), z = $('#v-zone'); if (!v || !z || W.sous !== 'video') return; if (S.mode === 'travail') teindre(); const f = document.activeElement, c = f?.id ? '#' + CSS.escape(f.id) : f?.dataset?.a ? `[data-a="${f.dataset.a}"][data-v="${CSS.escape(f.dataset.v || '')}"]` : '', saisie = $('#v-chap')?.value; $('#v-haut').innerHTML = haut(v); z.innerHTML = zone(v); if (saisie && $('#v-chap')) $('#v-chap').value = saisie; if (c && f !== document.activeElement) z.querySelector(c)?.focus({ preventScroll: true }); }
  function apres() { if (E.vue === 'chants' && W.sous === 'video' && S.mode === 'travail') teindre(); else document.body.style.removeProperty('--fond'); if (E.vue !== 'chants' || W.sous !== 'video' || S.mode === 'parties') { if (S.ou) fermer(); return; } if (!$('#v-ecran')?.firstChild) monter(); }

  /* Ajout */
  function boiteAjout(chant) {
    S.pour = chant || '';
    ouvrirBoite(`<form id="fvideo"><h2 style="margin-top:0">Ajouter une vidéo</h2><p>L’appli la découpe en petites parties. Tu les apprends une par une.</p><div class="carte" style="background:var(--rose);margin-top:14px"><h3>Un lien YouTube</h3><label class="champ">Colle le lien<input id="v-lien" inputmode="url" autocomplete="off" placeholder="https://youtu.be/…" maxlength="500"></label><p id="v-err" role="alert" style="font-weight:700"></p><button class="b large" type="submit">Ouvrir la vidéo</button><p class="petit" style="margin-top:8px">Il faut internet pour la regarder.</p></div>
    <div class="carte" style="background:#8FD3FF"><h3>Une vidéo du téléphone</h3><p>Elle reste sur ton téléphone et marche sans internet.</p><button class="b large" type="button" data-a="vfichier">Choisir une vidéo</button></div><button class="b c" type="button" style="margin-top:12px" data-a="fermer">Annuler</button></form>`);
  }
  function creer(n) { const id = D.nouvelId('video-'); D.ecrire(id, { cree: D.jour(), ...n }); return id; }
  function ouvrir(id, mode) { const v = D.lire(id); fermer(); E.ouvert = id; Object.assign(S, { mode: mode || (v.parties.length ? 'parties' : 'couper'), i: 0 }); W.sous = 'video'; $('#boite').close(); aller('chants'); }
  function parLien(lien, chant = null) { const yt = V.idYoutube(lien); if (!yt) return false; const deja = D.videos().find(v => v.yt === yt); if (deja && chant && !deja.chant) D.ecrire(deja.id, { ...deja, chant: chant.id }); ouvrir(deja ? deja.id : creer({ titre: chant ? chant.titre : 'Ma vidéo', yt, chant: chant?.id || '' })); return true; }
  const choisirFichier = suite => { $('#f-video')?.remove(); const i = document.createElement('input'); Object.assign(i, { type: 'file', id: 'f-video', accept: 'video/*,audio/*', hidden: true }); i.onchange = () => { i.remove(); if (i.files[0]) suite(i.files[0]); }; document.body.append(i); i.click(); };
  const enregistrer = async (id, f) => { if (!await garder(id, f)) dire('Vidéo trop lourde pour être gardée. Choisis-la encore à la prochaine ouverture.'); };
  async function couperSilences() {
    const id = E.ouvert, f = await fichierDe(id), v = film(); if (!f || !v) return; if (v.duree > 1200) return dire('Cette vidéo est trop longue pour chercher les silences. Coupe-la en parties égales.'); S.cherche = true; maj();
    try { const c = new OfflineAudioContext(1, 1, 8000), a = await c.decodeAudioData(await f.arrayBuffer()), t = V.silences(a.getChannelData(0), a.sampleRate); S.cherche = false; if (E.ouvert !== id) return; if (t.length) changerParties(V.bornes(t, v.duree, [], v.parties)); else dire('Aucun silence trouvé. Essaie « Moi-même ».'); }
    catch { S.cherche = false; dire('Le son de cette vidéo ne se lit pas. Essaie « Moi-même ».'); } maj();
  }
  function changerParties(l) { const avant = film().parties, id = E.ouvert; S.comme = []; ecrire({ parties: V.ranger(l, avant.flatMap(p => p.dur || [])) }); maj(); dire(`${l.length} partie${l.length > 1 ? 's' : ''}`, () => { D.ecrire(id, { ...D.lire(id), parties: avant }); maj(); }); }
  const changerDur = (k, f) => ecrire({ parties: film().parties.map((p, i) => { if (i !== S.i) return p; const { dur, ...q } = p, l = dur.map((x, j) => j === k ? f(x) : x).filter(Boolean); return l.length ? { ...q, dur: l } : q; }) });
  const mode = (m, i = S.i) => { S.dur = -1; Notes.quitter(); const garde = S.lecteur && S.mode !== 'parties' && m === S.mode; Object.assign(S, { mode: m, i, tours: 0, fini: false }); if (garde) { S.lecteur.pause(); S.lecteur.aller(bornes()?.a || 0); maj(); scrollTo(0, 0); } else { fermer(); dessiner(true); } };
  const actions = {
    ...Fiche.actions, ...Notes.actions,
    vajout: boiteAjout, vfichier: () => choisirFichier(async f => { const id = creer({ titre: f.name.replace(/\.\w{2,4}$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 120) || 'Ma vidéo', yt: '', chant: S.pour }); await enregistrer(id, f); ouvrir(id); }), vretrouver: () => choisirFichier(async f => { await enregistrer(E.ouvert, f); monter(); }), vreessayer: () => monter(),
    vouvrir: v => ouvrir(v), vduchant: v => parLien(D.lire(v).lien, { id: v, ...D.lire(v) }), vliste: () => { W.sous = 'liste'; dessiner(true); }, vparties: () => { if (!film().parties.length) { W.sous = 'liste'; return dessiner(true); } mode('parties'); }, vcouper: () => mode('couper'), // v : numéro de la partie, suivi de « @ » et de la vidéo quand on vient d'un chant.
    vtravail: v => { const [i, id] = v.split('@'); if (id) { fermer(); E.ouvert = id; W.sous = 'video'; S.mode = 'parties'; } mode('travail', +i); }, vchant: v => { fermer(); E.ouvert = v; W.sous = 'films'; dessiner(true); },
    vsaute: v => { S.saute = +v; maj(); },
    // Après une correction, on entend tout de suite le bord changé.
    vregler: v => { const f = film(), k = v[0], l = V.regler(f.parties, S.i, k, (v[1] === '+' ? 1 : -1) * S.saute, f.duree), p = l[S.i]; if (p[k] === f.parties[S.i][k]) return dire('Impossible d’aller plus loin : une partie garde au moins 2 secondes.'); ecrire({ parties: l }); if (S.lecteur) { S.saut = performance.now() + 700; S.lecteur.aller(k === 'a' ? p.a : Math.max(p.a, p.b - 3)); } maj(); },
    vsupprimer: () => { const id = E.ouvert, v = film(); D.supprimer(id); W.sous = 'liste'; dessiner(true); const t = setTimeout(() => oublier(id), 15000); dire('Supprimé : ' + v.titre, () => { clearTimeout(t); D.ecrire(id, v); dessiner(); }); },
    vchoix: v => { finirMicro(true); S.choix = v; maj(); }, vauto: couperAuto, vautostop: () => finirMicro(), vfiche: () => mode('fiche'),
    // Passages difficiles : créer à l'instant entendu, choisir (-1 : toute la partie), régler, retirer.
    vdurici: () => { const f = film(), p = partie(), l = p.dur || []; if (l.length >= 12) return dire('12 passages au maximum. Retire celui que tu sais.'); const x = V.difficile(S.lecteur.temps(), f.duree); ecrire({ parties: f.parties.map((q, i) => i === S.i ? { ...q, dur: [...l, x] } : q) }); actions.vdur(l.length); },
    vdur: v => { Object.assign(S, { dur: +v, tours: 0, fini: false, saut: performance.now() + 700 }); S.lecteur?.aller(bornes().a); if (+v >= 0) S.lecteur?.jouer(); maj(); }, vdurregler: v => { changerDur(S.dur, x => V.reglerDifficile(x, v[0], v[1] === '+' ? 1 : -1, film().duree)); S.saut = performance.now() + 700; const x = bornes(); S.lecteur?.aller(v[0] === 'a' ? x.a : Math.max(x.a, x.b - 2)); maj(); }, vduroter: () => { changerDur(S.dur, () => null); S.dur = -1; S.lecteur?.pause(); maj(); dire('Passage retiré. Bravo.'); },
    vdifficile: v => { const [ik, id] = v.split('@'), [i, k] = ik.split('.').map(Number); fermer(); E.ouvert = id; W.sous = 'video'; S.mode = 'travail'; S.i = i; S.dur = k; S.tours = 0; S.fini = false; aller('chants'); }, vegal: () => changerParties(V.egales(film().duree, S.pas)), vsilence: couperSilences,
    vchap: () => { const v = film(), l = V.chapitres($('#v-chap').value).filter(x => x.a < v.duree - 2); if (!l.length) return dire('Aucune ligne avec des minutes, comme « 0:32 Couplet ».'); changerParties(V.bornes(l.map(x => x.a), v.duree, l.filter(x => x.n), v.parties)); },
    vici: () => { const l = V.couper(film().parties, S.lecteur.temps()); if (!l) return dire('Trop près d’une autre coupe.'); changerParties(l); }, vvoir: v => { const p = film().parties[v]; S.lecteur?.aller(p.a); S.lecteur?.jouer(); $('#v-ecran').scrollIntoView({ block: 'center' }); },
    vmoins: v => { ecrire({ parties: V.decaler(film().parties, +v, -1) }); maj(); }, vplus: v => { ecrire({ parties: V.decaler(film().parties, +v, 1) }); maj(); }, vjoindre: v => changerParties(V.joindre(film().parties, +v)),
    vjouer: () => { const L = S.lecteur, p = bornes(); if (S.joue) return L.pause(); if (S.fini) Object.assign(S, { tours: 0, fini: false }); const t = L.temps(); if (t < p.a - .5 || t >= p.b - .2) { S.saut = performance.now() + 700; L.aller(p.a); } L.jouer(); }, vvit: v => { S.vitesse = +v; S.lecteur?.vitesse(+v); maj(); },
    vavis: v => { const f = film(), i = S.i; S.lecteur?.pause(); ecrire({ parties: f.parties.map((p, k) => k === i ? V.noter(p, v, D.jour(), D.plus) : p) }); const p = film().parties[i], k = V.prochaine(film().parties, D.jour()); if (v !== 'bien') { S.vitesse = v === 'oublie' ? .5 : .75; S.lecteur?.vitesse(S.vitesse); Object.assign(S, { tours: 0, fini: false }); maj(); return dire('Reprends plus lentement, une main à la fois.'); } dire(`${p.n} : ${o.quand(p.revoir)}`); if (k >= 0) mode('travail', k); else mode('parties'); },
    vecoute: v => { fermer(); E.ouvert = v; o.ecouter(); }
  };
  function change(t) {
    if (Fiche.change(t) || Notes.change(t)) return true; if (t.id === 'v-lier') { if (t.value) D.ecrire(t.value, { ...D.lire(t.value), chant: E.ouvert }); dessiner(); } else if (t.id === 'v-titre') { if (t.value.trim()) ecrire({ titre: t.value.trim() }); maj(); } else if (t.id === 'v-chant') { ecrire({ chant: t.value }); maj(); } else if (t.id === 'v-pas') S.pas = +t.value; else if (t.dataset.c === 'vnom') { const i = +t.dataset.v; if (t.value.trim()) ecrire({ parties: film().parties.map((p, k) => k === i ? { ...p, n: t.value.trim() } : p) }); } else return false; return true;
  }
  // Suite de l'adresse : le bouton Retour du téléphone revient aux parties.
  const suite = () => S.mode === 'parties' ? '' : ['couper', 'fiche'].includes(S.mode) ? '/' + S.mode : '/' + (S.i + 1);
  function lireSuite(x) { S.dur = -1; S.mode = ['couper', 'fiche'].includes(x) ? x : /^\d{1,2}$/.test(x || '') ? 'travail' : 'parties'; if (S.mode === 'travail') S.i = Math.max(0, +x - 1); Object.assign(S, { tours: 0, fini: false }); }
  return { vue, vueDuChant, envoyerFiche: Fiche.envoyer, partieOuverte: () => S.mode === 'travail' ? partie()?.n || '' : '',
    difficiles: () => D.videos().flatMap(v => v.parties.flatMap((p, i) => (p.dur || []).map((x, k) => ({ t: p.n, d: `${v.titre}, ${V.horloge(x.a)} à ${V.horloge(x.b)}`, a: 'vdifficile', v: `${i}.${k}@${v.id}` })))), du: id => D.videos().filter(v => v.chant === id), liste, actions, change, apres, suite, lireSuite, parLien, estVideo: s => !!V.idYoutube(s || ''), envoyer: () => { const c = S.pour && D.lire(S.pour); if (!parLien($('#v-lien').value, c && !c.supprime ? { id: S.pour, titre: 'Ma vidéo' } : null)) { $('#v-err').textContent = 'Ce n’est pas un lien de vidéo YouTube.'; $('#v-lien').focus(); } }, cacher: () => { if (S.joue) S.lecteur?.pause(); Notes.stop(); } };
};
