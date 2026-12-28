// Minuteur : une petite horloge visible sur tous les écrans, et une alarme à la fin.
const Minuteur = o => {
  const { $, ouvrirBoite, silence } = o;
  const CLE = 'touche-minuteur', RAPIDES = [5, 10, 15, 20, 30, 45, 60, 90], MAX = 120, TOUR = 2 * Math.PI * 36, SONNE = 60000;
  const SONS = [['sonnerie', 'Sonnerie'], ['piano', 'Notes de piano'], ...(navigator.vibrate ? [['vibreur', 'Vibreur seul']] : [])];
  const HORLOGE = '<svg class="i" aria-hidden="true" viewBox="0 0 22 22"><circle cx="11" cy="12" r="7.500"/><path d="M11 8v4l2.500 2M8.500 2h5M11 2v2.500"/></svg>';
  // min : temps choisi. duree : temps lancé, en ms. fin : heure de fin. reste : temps gardé pendant la pause.
  const S = { min: 20, son: 'sonnerie', duree: 0, fin: 0, reste: 0, droite: false, bas: 0, pose: 0, ...lireCopie() }; let alarme = null, verrou = null;

  function lireCopie() { try { const j = JSON.parse(localStorage.getItem(CLE)) || {}, n = (x, max) => Number.isFinite(x) && x > 0 && x <= max ? x : 0; return { min: Math.round(n(j.min, MAX)) || 20, son: SONS.some(x => x[0] === j.son) ? j.son : 'sonnerie', duree: n(j.duree, MAX * 6e4), fin: n(j.fin, Date.now() + MAX * 6e4), reste: n(j.reste, MAX * 6e4), droite: !!j.droite, bas: n(j.bas, 3000) }; } catch { return {}; } }
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { /* mémoire pleine */ } };
  const enMarche = () => S.fin > 0, enPause = () => !S.fin && S.reste > 0, actif = () => enMarche() || enPause();
  const reste = () => enMarche() ? Math.max(0, S.fin - Date.now()) : S.reste;
  const ecrire = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const minutes = ms => { const n = Math.max(1, Math.round(ms / 6e4)); return `${n} minute${n > 1 ? 's' : ''}`; };

  // L'écran reste allumé pendant le minuteur : un téléphone verrouillé peut bloquer l'alarme.
  async function veiller() { const voulu = enMarche() && !document.hidden; try { if (voulu && (!verrou || verrou.released)) verrou = await navigator.wakeLock.request('screen'); else if (!voulu && verrou) { const v = verrou; verrou = null; await v.release(); } } catch { /* non accepté */ } }

  function lancer(ms) { Metro.audio(); Object.assign(S, { duree: ms, fin: Date.now() + ms, reste: 0 }); garder(); veiller(); suivre(); }
  function arreter() { Object.assign(S, { duree: 0, fin: 0, reste: 0 }); garder(); veiller(); suivre(); }

  /* Alarme : 1 minute de son au plus. Le message reste jusqu'à une réponse. */
  function son() {
    if (S.son !== 'vibreur') {
      const c = Metro.audio(), t = c.currentTime + .05, notes = S.son === 'piano' ? [[72, 0], [76, .2], [79, .4], [84, .6]] : [[88, 0], [93, .16], [88, .32], [93, .48]];
      for (const [m, d] of notes) { const f = 440 * 2 ** ((m - 69) / 12), g = c.createGain(), longueur = S.son === 'piano' ? 1.3 : .15; g.connect(c.destination); g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(S.son === 'piano' ? .3 : .4, t + d + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d + longueur); for (const [k, v] of [[1, 1], [2, .3]]) { const x = c.createOscillator(), y = c.createGain(); x.type = S.son === 'piano' ? 'sine' : 'triangle'; x.frequency.value = f * k; y.gain.value = v; x.connect(y).connect(g); x.start(t + d); x.stop(t + d + longueur + .05); } }
    }
    navigator.vibrate?.([300, 150, 300]);
  }
  function sonner() {
    const duree = S.duree; arreter(); silence(); const b = $('#alarme');
    b.innerHTML = `<svg class="i" aria-hidden="true" viewBox="0 0 22 22"><path d="M5.500 15.500V10a5.500 5.500 0 0111 0v5.500l1.500 2H4zM9 20h4M3 6l2-2.500M19 6l-2-2.500"/></svg><h2>Temps fini !</h2><p>${minutes(duree)} de travail</p><button class="b" data-a="mistop">Arrêter la sonnerie</button><button class="b c" data-a="miencore">Encore 5 minutes</button>`;
    if (!b.open) b.showModal(); clearInterval(alarme); const debut = Date.now(); son(); alarme = setInterval(() => { if (Date.now() - debut > SONNE) return clearInterval(alarme); son(); }, 1800);
  }
  function taire() { clearInterval(alarme); alarme = null; navigator.vibrate?.(0); if ($('#alarme').open) $('#alarme').close(); }

  /* Panneau */
  function panneau() {
    if (actif()) return ouvrirBoite(`<div id="mi-panneau"><div class="l e"><h2 style="margin:0;font-size:24px">Minuteur</h2><button class="b c" data-a="fermer">Fermer</button></div><p class="mi-grand" id="mi-reste" role="timer">${ecrire(reste())}</p><p id="mi-etat" style="text-align:center;font-weight:650">${enPause() ? 'En pause' : `sur ${minutes(S.duree)}`}</p><div class="deux"><button class="b" data-a="mipause">${enPause() ? 'Reprendre' : 'Pause'}</button><button class="b c" data-a="miplus">+ 5 minutes</button></div><button class="b c large" data-a="miarreter">Arrêter le minuteur</button></div>`);
    ouvrirBoite(`<div id="mi-panneau"><div class="l e"><h2 style="margin:0;font-size:24px">Minuteur</h2><button class="b c" data-a="fermer">Fermer</button></div><div class="mi-choix" role="group" aria-label="Temps">${RAPIDES.map(n => `<button data-a="mimin" data-v="${n}" aria-pressed="${n === S.min}">${n} min</button>`).join('')}</div>
    <div class="mi-regle"><button data-a="mimin" data-v="${S.min - 1}" aria-label="Une minute de moins"${S.min <= 1 ? ' disabled' : ''}>−</button><p role="status"><b>${S.min}</b>minute${S.min > 1 ? 's' : ''}</p><button data-a="mimin" data-v="${S.min + 1}" aria-label="Une minute de plus"${S.min >= MAX ? ' disabled' : ''}>+</button></div>
    <p style="font-weight:700;margin-top:12px">À la fin</p><div class="mi-choix trois-s" role="group" aria-label="Son de l’alarme">${SONS.map(([k, t]) => `<button data-a="mison" data-v="${k}" aria-pressed="${k === S.son}">${t}</button>`).join('')}</div><button class="b v large" data-a="milancer">Démarrer</button><p class="petit doux" style="margin-top:10px">Laisse l’appli ouverte : l’écran reste allumé jusqu’à l’alarme. L’horloge te gêne ? Fais-la glisser avec le doigt.</p></div>`);
  }

  /* Petite horloge : au-dessus de la barre de lecture quand il y en a une. */
  let vu = null;
  function suivre() {
    const b = $('#minuteur'), r = reste(), etat = actif() ? enPause() ? 'pause' : 'marche' : '';
    if (enMarche() && r <= 0) return sonner();
    if (vu !== etat) { vu = etat; b.className = etat; b.innerHTML = etat ? `<svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="36"/><circle class="t" cx="42" cy="42" r="36" stroke-dasharray="${TOUR}" transform="rotate(-90 42 42)"/></svg><b></b>` : HORLOGE; }
    b.setAttribute('aria-label', etat ? `Minuteur, ${etat === 'pause' ? 'en pause, ' : ''}reste ${minutes(r)}` : 'Régler un minuteur');
    if (etat) { const t = ecrire(r); b.querySelector('b').textContent = t; b.classList.toggle('long', t.length > 5); b.querySelector('.t').style.strokeDashoffset = TOUR * (1 - Math.min(1, r / S.duree)); if ($('#mi-reste')) $('#mi-reste').textContent = t; }
    placer();
  }
  // Place : à gauche en bas, ou là où l'élève l'a posée. Jamais sur une barre de lecture ni sur « Arrêter ».
  function placer() {
    const b = $('#minuteur'); if (glisse?.bouge) return; const hauts = ['#lecteur', '.x-lecteur', '#m-lecteur', ...(S.droite ? ['#mini', '.plier', '#mini-barre'] : [])].map($).filter(x => x && !x.hidden).map(x => x.getBoundingClientRect()).filter(r => r.height).map(r => innerHeight - r.top + 8);
    const bas = Math.max(0, ...hauts, Math.min(S.bas, innerHeight - b.offsetHeight - 10)); Object.assign(b.style, { top: '', left: S.droite ? 'auto' : '', right: S.droite ? '14px' : '', bottom: bas > 80 ? bas + 'px' : '' });
  }
  let glisse = null;
  function glisser() {
    const b = $('#minuteur');
    b.addEventListener('pointerdown', e => { const r = b.getBoundingClientRect(); glisse = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, bouge: false }; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', e => { if (!glisse || !glisse.bouge && Math.hypot(e.clientX - glisse.x, e.clientY - glisse.y) < 10) return; glisse.bouge = true; Object.assign(b.style, { left: e.clientX - glisse.dx + 'px', top: e.clientY - glisse.dy + 'px', right: 'auto', bottom: 'auto' }); });
    const fin = () => { if (!glisse) return; const { bouge } = glisse, r = b.getBoundingClientRect(); glisse = null; if (!bouge) return; S.droite = r.left + r.width / 2 > innerWidth / 2; S.bas = Math.max(0, Math.round(innerHeight - r.bottom)); S.pose = Date.now(); garder(); placer(); };
    b.addEventListener('pointerup', fin); b.addEventListener('pointercancel', fin);
  }

  const actions = {
    minuteur: () => { if (Date.now() - S.pose > 300) panneau(); }, mimin: v => { S.min = Math.min(MAX, Math.max(1, +v)); garder(); panneau(); }, mison: v => { S.son = v; garder(); panneau(); son(); },
    milancer: () => { lancer(S.min * 6e4); $('#boite').close(); }, mipause: () => { if (enPause()) { S.fin = Date.now() + S.reste; S.reste = 0; } else { S.reste = reste(); S.fin = 0; } Metro.audio(); garder(); veiller(); suivre(); panneau(); },
    miplus: () => { const r = Math.min(MAX * 6e4, reste() + 3e5); if (enPause()) S.reste = r; else S.fin = Date.now() + r; S.duree = Math.min(MAX * 6e4, Math.max(r, S.duree + 3e5)); garder(); suivre(); panneau(); }, miarreter: () => { arreter(); $('#boite').close(); },
    mistop: taire, miencore: () => { taire(); lancer(3e5); }
  };
  function demarrer() {
    if (S.fin && Date.now() - S.fin > 36e5) arreter(); // Fini depuis plus d'une heure : trop tard pour sonner.
    glisser(); addEventListener('resize', placer); $('#alarme').addEventListener('close', taire); setInterval(suivre, 500); document.addEventListener('visibilitychange', () => { veiller(); suivre(); }); veiller(); suivre();
  }
  return { actions, demarrer, placer };
};
